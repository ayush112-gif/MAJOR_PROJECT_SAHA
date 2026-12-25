"""
Unit tests for Contextual Decision-Support Engine and rule mechanisms.
"""

import pytest
from src.decision_support.engine import DecisionSupportEngine


def test_decision_support_high_stress_high_importance():
    engine = DecisionSupportEngine()
    result = engine.evaluate_decision(
        predicted_emotion="High_Stress",
        emotion_confidence=0.92,
        emotion_probabilities={"High_Stress": 0.92, "Calm_Focused": 0.08},
        task_type="Strategic_Planning",
        decision_importance="Critical",
        time_pressure_level="Immediate",
        work_duration_hours=6.5,
        cognitive_load_index=9.0
    )

    assert result["cognitive_risk_level"] == "High"
    assert result["cognitive_risk_score"] > 60.0
    assert "Checklist" in result["decision_timing_action"] or "Pause" in result["decision_timing_action"]
    assert len(result["action_checklist"]) >= 3
    assert len(result["why_this_recommendation"]) >= 4


def test_decision_support_calm_focused():
    engine = DecisionSupportEngine()
    result = engine.evaluate_decision(
        predicted_emotion="Calm_Focused",
        emotion_confidence=0.95,
        emotion_probabilities={"Calm_Focused": 0.95, "High_Stress": 0.05},
        task_type="Coding_Debugging",
        decision_importance="Medium",
        time_pressure_level="Low",
        work_duration_hours=2.0,
        cognitive_load_index=4.0
    )

    assert result["cognitive_risk_level"] == "Low"
    assert "Proceed" in result["decision_timing_action"]
    assert len(result["action_checklist"]) >= 2
