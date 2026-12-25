"""
Prediction API Endpoints: Emotion inference, probability distributions, and local XAI.
"""

from typing import Dict, Any, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services.ml_service import MLService
from backend.database import insert_prediction

router = APIRouter(prefix="/api/predict", tags=["Prediction"])
ml_service = MLService()


class EmotionPredictRequest(BaseModel):
    features: Dict[str, Any]
    model_name: Optional[str] = None
    log_prediction: bool = True


@router.post("/emotion")
def predict_emotion(payload: EmotionPredictRequest):
    """
    Infers emotion from physiological, behavioral, acoustic, or contextual feature inputs.
    Returns predicted emotion, confidence, probability distribution, and XAI feature attributions.
    """
    try:
        prediction_result = ml_service.predict_emotion(
            features=payload.features,
            model_name=payload.model_name
        )

        pred_id = None
        if payload.log_prediction:
            xai = prediction_result.get("xai_explanation", {})
            pred_id = insert_prediction(
                model_name=prediction_result["model_used"],
                predicted_emotion=prediction_result["predicted_emotion"],
                confidence=prediction_result["confidence"],
                probabilities=prediction_result["probabilities"],
                input_features=payload.features,
                xai_narrative=xai.get("explanation_narrative", ""),
                top_factors=xai.get("top_contributing_features", [])
            )

        prediction_result["prediction_id"] = pred_id
        return {"status": "success", "data": prediction_result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
