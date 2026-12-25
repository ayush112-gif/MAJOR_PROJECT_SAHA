"""
Analytics API Router: Aggregate metrics, history logs, and system statistics.
"""

from fastapi import APIRouter, HTTPException
from backend.database import get_recent_predictions, get_recent_decisions, get_system_stats

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/stats")
def get_stats():
    """Retrieves high-level summary stats for the dashboard."""
    try:
        stats = get_system_stats()
        return {"status": "success", "data": stats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/predictions")
def get_prediction_logs(limit: int = 50):
    """Retrieves recent emotion predictions."""
    try:
        preds = get_recent_predictions(limit=limit)
        return {"status": "success", "data": preds}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/decisions")
def get_decision_logs(limit: int = 50):
    """Retrieves recent decision support logs."""
    try:
        decisions = get_recent_decisions(limit=limit)
        return {"status": "success", "data": decisions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
