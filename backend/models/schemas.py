"""Pydantic request/response models shared across routes."""
from __future__ import annotations

from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    image_base64: str = Field(..., description="JPEG/PNG image as a base64 string. "
                                              "The 'data:image/...;base64,' prefix is optional.")


class Box(BaseModel):
    x: int
    y: int
    w: int
    h: int


class GenderResult(BaseModel):
    label: str
    confidence: float


class EmotionResult(BaseModel):
    dominant: str
    scores: Dict[str, float]


class RecognizedIdentity(BaseModel):
    id: str
    name: str
    distance: float


class HeadPose(BaseModel):
    horizontal: str  # "left" | "right" | "center"
    vertical: str    # "up" | "down" | "center"
    yaw: float
    pitch: float


class FaceResult(BaseModel):
    box: Box
    age: int
    gender: GenderResult
    emotion: EmotionResult
    head_pose: Optional[HeadPose] = None
    landmarks: Optional[List[List[int]]] = None
    recognized_as: Optional[RecognizedIdentity] = None


class AnalyzeResponse(BaseModel):
    faces: List[FaceResult]
    processing_ms: int


class RegisterFaceRequest(BaseModel):
    image_base64: str
    name: str = Field(..., min_length=1, max_length=64)


class RegisteredFacePublic(BaseModel):
    id: str
    name: str
    created_at: str
    thumbnail_base64: Optional[str] = None


class RegisterFaceResponse(BaseModel):
    id: str
    name: str
    created_at: str


class WarmupResponse(BaseModel):
    status: str
    warmed_ms: int
