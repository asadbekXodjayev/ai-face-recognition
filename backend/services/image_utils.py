"""Shared image-decoding helpers: base64 string -> numpy RGB/BGR arrays."""
from __future__ import annotations

import base64
import binascii
import io
from typing import Tuple

import numpy as np
from PIL import Image


class ImageDecodeError(ValueError):
    """Raised when an incoming base64 image cannot be decoded."""


def strip_data_url_prefix(b64: str) -> str:
    """Remove a leading 'data:image/jpeg;base64,' style prefix if present."""
    if "," in b64 and b64.strip().lower().startswith("data:"):
        return b64.split(",", 1)[1]
    return b64


def decode_base64_image(b64: str) -> np.ndarray:
    """Decode a base64 image string into an RGB numpy array (H, W, 3), uint8."""
    raw = strip_data_url_prefix(b64).strip()
    if not raw:
        raise ImageDecodeError("Empty image payload.")
    try:
        data = base64.b64decode(raw, validate=False)
    except (binascii.Error, ValueError) as exc:  # pragma: no cover - defensive
        raise ImageDecodeError(f"Invalid base64 data: {exc}") from exc

    try:
        image = Image.open(io.BytesIO(data)).convert("RGB")
    except Exception as exc:  # pragma: no cover - defensive
        raise ImageDecodeError(f"Could not open image: {exc}") from exc

    return np.asarray(image, dtype=np.uint8)


def rgb_to_bgr(rgb: np.ndarray) -> np.ndarray:
    """DeepFace/OpenCV expect BGR ordering."""
    return rgb[:, :, ::-1].copy()


def crop_box(rgb: np.ndarray, x: int, y: int, w: int, h: int) -> np.ndarray:
    """Safely crop a box from an RGB image, clamping to image bounds."""
    height, width = rgb.shape[:2]
    x0 = max(0, x)
    y0 = max(0, y)
    x1 = min(width, x + w)
    y1 = min(height, y + h)
    if x1 <= x0 or y1 <= y0:
        return rgb
    return rgb[y0:y1, x0:x1]


def encode_thumbnail_base64(rgb_crop: np.ndarray, size: Tuple[int, int] = (96, 96)) -> str:
    """Resize a crop and return a 'data:image/jpeg;base64,...' thumbnail string."""
    img = Image.fromarray(rgb_crop).convert("RGB")
    img.thumbnail(size)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=80)
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{encoded}"
