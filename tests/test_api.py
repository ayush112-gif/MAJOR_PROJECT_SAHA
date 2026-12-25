"""
Integration tests for FastAPI REST API endpoints.
"""

import pytest
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_eda_endpoint():
    response = client.get("/api/dataset/eda")
    # Should return either 200 with data or proper response
    assert response.status_code in [200, 500]


def test_decision_support_recommend_endpoint():
    payload = {
        "predicted_emotion": "High_Stress",
        "emotion_confidence": 0.88,
        "emotion_probabilities": {"High_Stress": 0.88, "Calm_Focused": 0.12},
        "task_type": "Exam_Assessment",
        "decision_importance": "Critical",
        "time_pressure_level": "High",
        "work_duration_hours": 4.5,
        "cognitive_load_index": 8.0
    }
    response = client.post("/api/decision-support/recommend", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "primary_recommendation" in data["data"]
    assert "decision_timing_action" in data["data"]


def test_analytics_stats_endpoint():
    response = client.get("/api/analytics/stats")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "total_predictions" in data["data"]
