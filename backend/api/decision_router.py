"""
Decision Support Router: Context fusion, recommendation generation, and action plans.
"""

from typing import Dict, Any, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services.decision_service import DecisionService

router = APIRouter(prefix="/api/decision-support", tags=["Decision Support"])
decision_service = DecisionService()


class DecisionSupportRequest(BaseModel):
    predicted_emotion: str
    emotion_confidence: float
    emotion_probabilities: Optional[Dict[str, float]] = None
    task_type: str = "Strategic_Planning"
    decision_importance: str = "High"
    time_pressure_level: str = "Medium"
    work_duration_hours: float = 3.0
    cognitive_load_index: float = 5.0
    user_goal: Optional[str] = "Make optimal decision with minimum emotional bias"
    prediction_id: Optional[int] = None


@router.post("/recommend")
def get_decision_recommendation(payload: DecisionSupportRequest):
    """
    Fuses emotion state + contextual variables -> returns recommendations,
    timing action, cognitive risk assessment, and 'Why this recommendation?' breakdown.
    """
    try:
        probs = payload.emotion_probabilities or {payload.predicted_emotion: payload.emotion_confidence}
        result = decision_service.process_decision_request(
            predicted_emotion=payload.predicted_emotion,
            emotion_confidence=payload.emotion_confidence,
            emotion_probabilities=probs,
            task_type=payload.task_type,
            decision_importance=payload.decision_importance,
            time_pressure_level=payload.time_pressure_level,
            work_duration_hours=payload.work_duration_hours,
            cognitive_load_index=payload.cognitive_load_index,
            user_goal=payload.user_goal,
            prediction_id=payload.prediction_id
        )
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
def get_decision_history(limit: int = 50):
    """Retrieves logged decision support sessions."""
    try:
        history = decision_service.get_decision_history(limit=limit)
        return {"status": "success", "data": history}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
