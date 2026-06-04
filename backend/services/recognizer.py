"""Face registry + identity matching backed by `face_recognition` (dlib).

The registry is persisted to data/registered_faces.json. Each entry:
    { id, name, created_at, encoding: [128 floats], thumbnail_base64 }

`face_recognition` depends on dlib, which needs a C++ toolchain + cmake to
install. To keep the rest of the API usable even when dlib is unavailable, the
import is guarded — registration endpoints then return a clear 503 and
recognition is simply skipped during /analyze.
"""
from __future__ import annotations

import json
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np

try:  # dlib-backed library; optional at runtime
    import face_recognition  # type: ignore

    FACE_RECOGNITION_AVAILABLE = True
    FACE_RECOGNITION_IMPORT_ERROR = ""
except Exception as exc:  # pragma: no cover - depends on host install
    face_recognition = None  # type: ignore
    FACE_RECOGNITION_AVAILABLE = False
    FACE_RECOGNITION_IMPORT_ERROR = str(exc)


DATA_DIR = Path(__file__).resolve().parent.parent / "data"
REGISTRY_PATH = DATA_DIR / "registered_faces.json"
MATCH_TOLERANCE = 0.5  # lower = stricter; per spec

_lock = threading.Lock()


class RecognizerUnavailable(RuntimeError):
    """Raised when face_recognition/dlib is not installed."""


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _ensure_registry() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not REGISTRY_PATH.exists():
        REGISTRY_PATH.write_text("[]", encoding="utf-8")


def _load_registry() -> List[dict]:
    _ensure_registry()
    try:
        data = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (json.JSONDecodeError, OSError):
        return []


def _save_registry(entries: List[dict]) -> None:
    _ensure_registry()
    REGISTRY_PATH.write_text(json.dumps(entries, indent=2), encoding="utf-8")


def require_available() -> None:
    if not FACE_RECOGNITION_AVAILABLE:
        raise RecognizerUnavailable(
            "face_recognition (dlib) is not installed. "
            f"Import error: {FACE_RECOGNITION_IMPORT_ERROR}"
        )


def compute_encodings(rgb: np.ndarray):
    """Return (locations, encodings) for every face found in an RGB image."""
    require_available()
    locations = face_recognition.face_locations(rgb)  # list of (top, right, bottom, left)
    encodings = face_recognition.face_encodings(rgb, known_face_locations=locations)
    return locations, encodings


def compute_primary_encoding(rgb: np.ndarray) -> Tuple[np.ndarray, tuple]:
    """Encode the single largest face. Raises if none is found."""
    locations, encodings = compute_encodings(rgb)
    if not encodings:
        raise ValueError("No face detected in the provided image.")
    # pick the largest face by area
    areas = [(b - t) * (r - l) for (t, r, b, l) in locations]
    idx = int(np.argmax(areas))
    return encodings[idx], locations[idx]


def list_faces() -> List[dict]:
    """Public registry view (no raw encodings)."""
    entries = _load_registry()
    return [
        {
            "id": e["id"],
            "name": e["name"],
            "created_at": e.get("created_at", ""),
            "thumbnail_base64": e.get("thumbnail_base64"),
        }
        for e in entries
    ]


def register_face(name: str, encoding: np.ndarray, thumbnail_base64: Optional[str]) -> dict:
    entry = {
        "id": str(uuid.uuid4()),
        "name": name.strip(),
        "created_at": _now_iso(),
        "encoding": np.asarray(encoding, dtype=float).tolist(),
        "thumbnail_base64": thumbnail_base64,
    }
    with _lock:
        entries = _load_registry()
        entries.append(entry)
        _save_registry(entries)
    return entry


def delete_face(face_id: str) -> bool:
    with _lock:
        entries = _load_registry()
        remaining = [e for e in entries if e["id"] != face_id]
        if len(remaining) == len(entries):
            return False
        _save_registry(remaining)
    return True


def _known_matrix() -> Tuple[np.ndarray, List[dict]]:
    entries = _load_registry()
    if not entries:
        return np.empty((0, 128)), []
    matrix = np.array([e["encoding"] for e in entries], dtype=float)
    return matrix, entries


def match_encoding(encoding: np.ndarray, tolerance: float = MATCH_TOLERANCE) -> Optional[dict]:
    """Return {id, name, distance} for the closest registered face within tolerance."""
    if not FACE_RECOGNITION_AVAILABLE:
        return None
    matrix, entries = _known_matrix()
    if matrix.shape[0] == 0:
        return None
    distances = face_recognition.face_distance(matrix, encoding)
    best_idx = int(np.argmin(distances))
    best_distance = float(distances[best_idx])
    if best_distance <= tolerance:
        match = entries[best_idx]
        return {"id": match["id"], "name": match["name"], "distance": round(best_distance, 4)}
    return None


# Pre-create the registry file on import so the first request is fast.
_ensure_registry()
