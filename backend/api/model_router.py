"""
Model API Endpoints: Evaluation, comparative leaderboards, retraining, and feature importance.
"""

from typing import Dict, Any, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services.ml_service import MLService

router = APIRouter(prefix="/api/models", tags=["Models"])
ml_service = MLService()


class TrainRequest(BaseModel):
    data_filepath: Optional[str] = None
    perform_tuning: bool = True


@router.get("/comparison")
def get_model_comparison():
    """Retrieves comparative benchmark metrics for all trained models."""
    try:
        comparison = ml_service.get_model_comparison()
        return {"status": "success", "data": comparison}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/importance")
def get_global_feature_importance():
    """Retrieves model-wide global feature importance scores."""
    try:
        importance = ml_service.get_global_importance()
        return {"status": "success", "data": importance}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/train")
def train_models(payload: TrainRequest = TrainRequest()):
    """Triggers the full multi-model training and hyperparameter optimization pipeline."""
    try:
        results = ml_service.retrain_models(
            data_path=payload.data_filepath,
            perform_tuning=payload.perform_tuning
        )
        return {"status": "success", "message": "Training completed successfully", "data": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
