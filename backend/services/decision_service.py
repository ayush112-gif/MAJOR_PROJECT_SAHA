"""
Decision Support Service handling scenario fusion, utility calculation, and logging.
"""

from typing import Dict, Any, List, Optional
from src.decision_support.engine import DecisionSupportEngine
from backend.database import insert_decision_log, get_recent_decisions


class DecisionService:
    """
    Coordinates contextual input fusion with emotion states,
    delegates to DecisionSupportEngine, and persists decision logs.
    """

    def __init__(self):
        self.engine = DecisionSupportEngine()

    def process_decision_request(
        self,
        predicted_emotion: str,
        emotion_confidence: float,
        emotion_probabilities: Dict[str, float],
        task_type: str = "Strategic_Planning",
        decision_importance: str = "High",
        time_pressure_level: str = "Medium",
        work_duration_hours: float = 3.0,
        cognitive_load_index: float = 5.0,
        user_goal: Optional[str] = "Make optimal choice without bias",
        prediction_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Executes decision support evaluation and logs to database.
        """
        eval_result = self.engine.evaluate_decision(
            predicted_emotion=predicted_emotion,
            emotion_confidence=emotion_confidence,
            emotion_probabilities=emotion_probabilities,
            task_type=task_type,
            decision_importance=decision_importance,
            time_pressure_level=time_pressure_level,
            work_duration_hours=work_duration_hours,
            cognitive_load_index=cognitive_load_index,
            user_goal=user_goal
        )

        # Log into SQLite
        try:
            log_id = insert_decision_log(
                prediction_id=prediction_id,
                detected_emotion=predicted_emotion,
                task_type=task_type,
                decision_importance=decision_importance,
                time_pressure_level=time_pressure_level,
                work_duration_hours=work_duration_hours,
                cognitive_load_index=cognitive_load_index,
                cognitive_risk_level=eval_result["cognitive_risk_level"],
                cognitive_risk_score=eval_result["cognitive_risk_score"],
                decision_timing_action=eval_result["decision_timing_action"],
                primary_recommendation=eval_result["primary_recommendation"],
                action_checklist=eval_result["action_checklist"],
                reasoning=eval_result["why_this_recommendation"]
            )
            eval_result["decision_log_id"] = log_id
        except Exception as e:
            print(f"Failed to log decision to database: {e}")
            eval_result["decision_log_id"] = None

        return eval_result

    def get_decision_history(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Retrieves logged decisions."""
        return get_recent_decisions(limit=limit)
