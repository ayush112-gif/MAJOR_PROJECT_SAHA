"""
FastAPI Server Entry Point for Emotion Recognition for Decision Support.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from backend.api.dataset_router import router as dataset_router
from backend.api.model_router import router as model_router
from backend.api.predict_router import router as predict_router
from backend.api.decision_router import router as decision_router
from backend.api.analytics_router import router as analytics_router
from backend.api.conversation_router import router as conversation_router
from backend.api.voice_router import router as voice_router
from backend.database import init_db

# Initialize database
init_db()

app = FastAPI(
    title="Emotion Recognition for Decision Support API",
    description="Intelligent system fusing multimodal emotion recognition with context-aware decision support recommendations.",
    version="1.0.0"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(conversation_router)
app.include_router(voice_router)
app.include_router(dataset_router)
app.include_router(model_router)
app.include_router(predict_router)
app.include_router(decision_router)
app.include_router(analytics_router)


@app.get("/")
def root():
    return {
        "project": "Emotion Recognition for Decision Support",
        "status": "online",
        "docs_url": "/docs",
        "version": "1.0.0"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
