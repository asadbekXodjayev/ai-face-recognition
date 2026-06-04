"""POST /analyze and POST /warmup."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from models.schemas import AnalyzeRequest, AnalyzeResponse, WarmupResponse
from services import analyzer
from services.image_utils import ImageDecodeError, decode_base64_image

router = APIRouter(tags=["analysis"])


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest) -> AnalyzeResponse:
    try:
        rgb = decode_base64_image(req.image_base64)
    except ImageDecodeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    result = analyzer.analyze_image(rgb)
    return AnalyzeResponse(**result)


@router.post("/warmup", response_model=WarmupResponse)
def warmup() -> WarmupResponse:
    warmed_ms = analyzer.warmup()
    return WarmupResponse(status="ready", warmed_ms=warmed_ms)
