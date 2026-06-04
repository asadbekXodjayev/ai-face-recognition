"""Face attribute analysis powered by DeepFace, plus optional head-pose /
landmark extraction and identity matching via the recognizer service.

DeepFace is imported lazily inside `_get_deepface()` so the server can boot
instantly; the (slow) model download happens on the first /analyze or /warmup.
"""
from __future__ import annotations

import time
from typing import List, Optional

import numpy as np

from services import recognizer
from services.image_utils import crop_box, rgb_to_bgr

_deepface = None


def _get_deepface():
    """Import DeepFace on first use (model weights download here)."""
    global _deepface
    if _deepface is None:
        from deepface import DeepFace  # noqa: WPS433 (deferred import on purpose)

        _deepface = DeepFace
    return _deepface


# ---- head pose helpers ----------------------------------------------------

def _centroid(points) -> Optional[np.ndarray]:
    if not points:
        return None
    return np.mean(np.array(points, dtype=float), axis=0)


def _estimate_head_pose(rgb: np.ndarray, box: dict) -> Optional[dict]:
    """Rough yaw/pitch estimate from eye + nose landmark geometry.

    Returns None when face_recognition (dlib) isn't available — DeepFace alone
    does not expose 68-point landmarks.
    """
    if not recognizer.FACE_RECOGNITION_AVAILABLE:
        return None
    import face_recognition  # type: ignore

    top = max(0, box["y"])
    right = box["x"] + box["w"]
    bottom = box["y"] + box["h"]
    left = max(0, box["x"])
    landmark_sets = face_recognition.face_landmarks(
        rgb, face_locations=[(top, right, bottom, left)]
    )
    if not landmark_sets:
        return None
    lm = landmark_sets[0]

    left_eye = _centroid(lm.get("left_eye"))
    right_eye = _centroid(lm.get("right_eye"))
    nose = _centroid(lm.get("nose_tip") or lm.get("nose_bridge"))
    if left_eye is None or right_eye is None or nose is None:
        return None

    eye_center = (left_eye + right_eye) / 2.0
    eye_dist = float(np.linalg.norm(right_eye - left_eye)) or 1.0

    # Horizontal: nose offset from the midpoint between the eyes.
    yaw = float((nose[0] - eye_center[0]) / eye_dist)
    # Vertical: nose drop below the eye line, normalised by eye distance.
    pitch = float((nose[1] - eye_center[1]) / eye_dist)

    horizontal = "center"
    if yaw > 0.18:
        horizontal = "left"   # nose shifted toward image-right => head turned left
    elif yaw < -0.18:
        horizontal = "right"

    vertical = "center"
    if pitch > 0.95:
        vertical = "down"
    elif pitch < 0.55:
        vertical = "up"

    # collect a sparse set of landmark points for the canvas overlay
    points: List[List[int]] = []
    for feature in ("left_eye", "right_eye", "nose_tip", "top_lip", "bottom_lip",
                    "left_eyebrow", "right_eyebrow", "chin"):
        for (px, py) in lm.get(feature, []):
            points.append([int(px), int(py)])

    return {
        "head_pose": {
            "horizontal": horizontal,
            "vertical": vertical,
            "yaw": round(yaw, 3),
            "pitch": round(pitch, 3),
        },
        "landmarks": points,
    }


# ---- recognition association ---------------------------------------------

def _iou(a: dict, b_loc) -> float:
    """IoU between a DeepFace box dict and a (top,right,bottom,left) tuple."""
    top, right, bottom, left = b_loc
    ax0, ay0, ax1, ay1 = a["x"], a["y"], a["x"] + a["w"], a["y"] + a["h"]
    bx0, by0, bx1, by1 = left, top, right, bottom
    ix0, iy0 = max(ax0, bx0), max(ay0, by0)
    ix1, iy1 = min(ax1, bx1), min(ay1, by1)
    iw, ih = max(0, ix1 - ix0), max(0, iy1 - iy0)
    inter = iw * ih
    union = (ax1 - ax0) * (ay1 - ay0) + (bx1 - bx0) * (by1 - by0) - inter
    return inter / union if union > 0 else 0.0


# ---- main entrypoint ------------------------------------------------------

def analyze_image(rgb: np.ndarray) -> dict:
    """Run attribute analysis + recognition on an RGB image array."""
    start = time.perf_counter()
    DeepFace = _get_deepface()

    try:
        results = DeepFace.analyze(
            img_path=rgb_to_bgr(rgb),
            actions=["age", "gender", "emotion"],
            enforce_detection=False,
            detector_backend="opencv",
            silent=True,
        )
    except Exception:
        # Never raise on a frame; just report no faces.
        return {"faces": [], "processing_ms": int((time.perf_counter() - start) * 1000)}

    if isinstance(results, dict):
        results = [results]

    # Pre-compute recognition encodings once for the whole frame.
    rec_locations, rec_encodings = [], []
    if recognizer.FACE_RECOGNITION_AVAILABLE:
        try:
            rec_locations, rec_encodings = recognizer.compute_encodings(rgb)
        except Exception:
            rec_locations, rec_encodings = [], []

    faces: List[dict] = []
    for res in results:
        region = res.get("region", {}) or {}
        w = int(region.get("w", 0))
        h = int(region.get("h", 0))
        # DeepFace returns the full-frame region when no face is found.
        if w <= 0 or h <= 0 or (w >= rgb.shape[1] and h >= rgb.shape[0]):
            continue

        box = {
            "x": int(region.get("x", 0)),
            "y": int(region.get("y", 0)),
            "w": w,
            "h": h,
        }

        gender_scores = res.get("gender", {}) or {}
        dominant_gender = res.get("dominant_gender") or (
            max(gender_scores, key=gender_scores.get) if gender_scores else "Unknown"
        )
        gender_conf = float(gender_scores.get(dominant_gender, 0.0)) if gender_scores else 0.0

        emotion_scores = {k: round(float(v), 2) for k, v in (res.get("emotion", {}) or {}).items()}

        face: dict = {
            "box": box,
            "age": int(res.get("age", 0)),
            "gender": {"label": str(dominant_gender), "confidence": round(gender_conf, 2)},
            "emotion": {
                "dominant": str(res.get("dominant_emotion", "neutral")),
                "scores": emotion_scores,
            },
            "head_pose": None,
            "landmarks": None,
            "recognized_as": None,
        }

        # Head pose + landmarks (optional)
        pose = _estimate_head_pose(rgb, box)
        if pose:
            face["head_pose"] = pose["head_pose"]
            face["landmarks"] = pose["landmarks"]

        # Identity: pick the recognition encoding whose box best overlaps.
        if rec_encodings:
            best_iou, best_idx = 0.0, -1
            for i, loc in enumerate(rec_locations):
                score = _iou(box, loc)
                if score > best_iou:
                    best_iou, best_idx = score, i
            if best_idx >= 0 and best_iou > 0.1:
                match = recognizer.match_encoding(rec_encodings[best_idx])
                if match:
                    face["recognized_as"] = match

        faces.append(face)

    return {"faces": faces, "processing_ms": int((time.perf_counter() - start) * 1000)}


def warmup() -> int:
    """Force model weights to load by analysing a tiny blank frame."""
    start = time.perf_counter()
    DeepFace = _get_deepface()
    dummy = np.zeros((224, 224, 3), dtype=np.uint8)
    try:
        DeepFace.analyze(
            img_path=dummy,
            actions=["age", "gender", "emotion"],
            enforce_detection=False,
            detector_backend="opencv",
            silent=True,
        )
    except Exception:
        pass
    return int((time.perf_counter() - start) * 1000)
