"""Registered-face CRUD: register / list / delete."""
from __future__ import annotations

from typing import List

from fastapi import APIRouter, HTTPException

from models.schemas import (
    RegisteredFacePublic,
    RegisterFaceRequest,
    RegisterFaceResponse,
)
from services import recognizer
from services.image_utils import (
    ImageDecodeError,
    crop_box,
    decode_base64_image,
    encode_thumbnail_base64,
)

router = APIRouter(prefix="/faces", tags=["faces"])


@router.get("", response_model=List[RegisteredFacePublic])
def list_faces() -> List[RegisteredFacePublic]:
    return [RegisteredFacePublic(**f) for f in recognizer.list_faces()]


@router.post("/register", response_model=RegisterFaceResponse, status_code=201)
def register_face(req: RegisterFaceRequest) -> RegisterFaceResponse:
    if not recognizer.FACE_RECOGNITION_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail="Face recognition is unavailable (dlib/face_recognition not installed).",
        )

    try:
        rgb = decode_base64_image(req.image_base64)
    except ImageDecodeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    try:
        encoding, location = recognizer.compute_primary_encoding(rgb)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    top, right, bottom, left = location
    thumb = encode_thumbnail_base64(crop_box(rgb, left, top, right - left, bottom - top))

    entry = recognizer.register_face(req.name, encoding, thumb)
    return RegisterFaceResponse(
        id=entry["id"], name=entry["name"], created_at=entry["created_at"]
    )


@router.delete("/{face_id}", status_code=204)
def delete_face(face_id: str) -> None:
    if not recognizer.delete_face(face_id):
        raise HTTPException(status_code=404, detail="Face not found.")
