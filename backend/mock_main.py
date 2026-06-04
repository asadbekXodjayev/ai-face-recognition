"""MOCK FaceScan backend — same API contract as the real one, but with
simulated analysis data. Use this when the heavy ML stack (TensorFlow/dlib)
can't be installed (e.g. Python 3.14).

It implements /health, /warmup, /analyze, and full /faces CRUD so the entire
frontend works end-to-end. NO real face analysis happens — boxes, emotions,
age, gender, and recognition are generated procedurally.

Run:
    uvicorn mock_main:app --reload --port 8000

Requires only: fastapi, uvicorn, pydantic, python-multipart  (all install on 3.14).
"""
from __future__ import annotations

import json
import math
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    RegisteredFacePublic,
    RegisterFaceRequest,
    RegisterFaceResponse,
    WarmupResponse,
)

# Frames are sent at 640x360 (see frontend useAnalysis); place boxes in that space.
SRC_W, SRC_H = 640, 360

DATA_DIR = Path(__file__).resolve().parent / "data"
REGISTRY_PATH = DATA_DIR / "registered_faces.json"

EMOTIONS = ["angry", "disgust", "fear", "happy", "sad", "surprise", "neutral"]

app = FastAPI(title="FaceScan API (MOCK)", version="1.0.0-mock")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---- registry helpers -----------------------------------------------------

def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _load() -> List[dict]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not REGISTRY_PATH.exists():
        REGISTRY_PATH.write_text("[]", encoding="utf-8")
        return []
    try:
        data = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (json.JSONDecodeError, OSError):
        return []


def _save(entries: List[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    REGISTRY_PATH.write_text(json.dumps(entries, indent=2), encoding="utf-8")


# ---- procedural "analysis" ------------------------------------------------

def _wave(period: float, phase: float = 0.0) -> float:
    """0..1 oscillation driven by wall-clock time, for lively-looking output."""
    return 0.5 + 0.5 * math.sin(2 * math.pi * (time.time() / period) + phase)


def _fake_emotions() -> tuple[str, dict]:
    # Slowly rotate the dominant emotion every ~6s.
    idx = int(time.time() // 6) % len(EMOTIONS)
    dominant = EMOTIONS[idx]
    scores = {}
    remaining = 100.0
    for e in EMOTIONS:
        if e == dominant:
            continue
        v = round((remaining / (len(EMOTIONS))) * _wave(3.7, hash(e) % 7), 2)
        scores[e] = v
    used = sum(scores.values())
    scores[dominant] = round(max(40.0, 100.0 - used), 2)
    # normalise to ~100
    total = sum(scores.values()) or 1.0
    scores = {k: round(v * 100.0 / total, 2) for k, v in scores.items()}
    return dominant, scores


def _fake_box() -> dict:
    w = 190
    h = 210
    cx = SRC_W / 2 + (_wave(9.0) - 0.5) * 90
    cy = SRC_H / 2 + (_wave(11.0, 1.3) - 0.5) * 50
    return {"x": int(cx - w / 2), "y": int(cy - h / 2), "w": w, "h": h}


def _fake_landmarks(box: dict) -> list[list[int]]:
    x, y, w, h = box["x"], box["y"], box["w"], box["h"]
    pts = [
        (x + 0.34 * w, y + 0.40 * h),  # left eye
        (x + 0.66 * w, y + 0.40 * h),  # right eye
        (x + 0.50 * w, y + 0.58 * h),  # nose
        (x + 0.36 * w, y + 0.74 * h),  # mouth L
        (x + 0.64 * w, y + 0.74 * h),  # mouth R
        (x + 0.30 * w, y + 0.32 * h),  # brow L
        (x + 0.70 * w, y + 0.32 * h),  # brow R
    ]
    return [[int(px), int(py)] for px, py in pts]


def _fake_head_pose() -> dict:
    yaw = round((_wave(7.0) - 0.5) * 0.8, 3)
    pitch = round(0.7 + (_wave(8.0, 2.1) - 0.5) * 0.6, 3)
    horizontal = "left" if yaw > 0.2 else "right" if yaw < -0.2 else "center"
    vertical = "down" if pitch > 0.95 else "up" if pitch < 0.55 else "center"
    return {"horizontal": horizontal, "vertical": vertical, "yaw": yaw, "pitch": pitch}


def _maybe_recognize() -> dict | None:
    entries = _load()
    if not entries:
        return None
    # ~65% of the time, "recognize" someone; stable for a few seconds.
    if _wave(5.0) < 0.35:
        return None
    pick = entries[int(time.time() // 4) % len(entries)]
    distance = round(0.30 + 0.15 * _wave(4.0), 3)
    return {"id": pick["id"], "name": pick["name"], "distance": distance}


# ---- endpoints ------------------------------------------------------------

@app.get("/")
def root() -> dict:
    return {"name": "FaceScan API (MOCK)", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "recognition_available": True,  # mock supports enroll/recognize
        "recognition_error": None,
    }


@app.post("/warmup", response_model=WarmupResponse)
def warmup() -> WarmupResponse:
    return WarmupResponse(status="ready", warmed_ms=12)


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest) -> AnalyzeResponse:
    if not req.image_base64:
        return AnalyzeResponse(faces=[], processing_ms=3)

    box = _fake_box()
    dominant, scores = _fake_emotions()
    gender_label = "Man" if _wave(13.0) > 0.5 else "Woman"
    age = int(22 + 12 * _wave(15.0))

    face = {
        "box": box,
        "age": age,
        "gender": {"label": gender_label, "confidence": round(80 + 18 * _wave(6.0), 2)},
        "emotion": {"dominant": dominant, "scores": scores},
        "head_pose": _fake_head_pose(),
        "landmarks": _fake_landmarks(box),
        "recognized_as": _maybe_recognize(),
    }
    return AnalyzeResponse(faces=[face], processing_ms=int(18 + 30 * _wave(2.0)))


@app.get("/faces", response_model=List[RegisteredFacePublic])
def list_faces() -> List[RegisteredFacePublic]:
    return [
        RegisteredFacePublic(
            id=e["id"],
            name=e["name"],
            created_at=e.get("created_at", ""),
            thumbnail_base64=e.get("thumbnail_base64"),
        )
        for e in _load()
    ]


@app.post("/faces/register", response_model=RegisterFaceResponse, status_code=201)
def register_face(req: RegisterFaceRequest) -> RegisterFaceResponse:
    name = req.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Name is required.")
    # Re-wrap the incoming (prefix-stripped) base64 as a JPEG data URL thumbnail.
    raw = req.image_base64.split(",", 1)[-1] if req.image_base64 else ""
    thumb = f"data:image/jpeg;base64,{raw}" if raw else None

    entry = {
        "id": str(uuid.uuid4()),
        "name": name,
        "created_at": _now_iso(),
        "thumbnail_base64": thumb,
    }
    entries = _load()
    entries.append(entry)
    _save(entries)
    return RegisterFaceResponse(id=entry["id"], name=entry["name"], created_at=entry["created_at"])


@app.delete("/faces/{face_id}", status_code=204)
def delete_face(face_id: str) -> None:
    entries = _load()
    remaining = [e for e in entries if e["id"] != face_id]
    if len(remaining) == len(entries):
        raise HTTPException(status_code=404, detail="Face not found.")
    _save(remaining)
