"""FastAPI entrypoint for the FaceScan backend.

Run with:
    uvicorn main:app --reload --port 8000
"""
from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes import analyze, faces
from services import recognizer

app = FastAPI(
    title="FaceScan API",
    version="1.0.0",
    description="Real-time face attribute analysis (age/gender/emotion) + identity recognition.",
)

# CORS — Vite dev server runs on 5173.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router)
app.include_router(faces.router)


@app.get("/health", tags=["meta"])
def health() -> dict:
    return {
        "status": "ok",
        "recognition_available": recognizer.FACE_RECOGNITION_AVAILABLE,
        "recognition_error": recognizer.FACE_RECOGNITION_IMPORT_ERROR or None,
    }


@app.get("/", tags=["meta"])
def root() -> dict:
    return {"name": "FaceScan API", "docs": "/docs", "health": "/health"}
