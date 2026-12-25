"""
SQLite Database Layer for Emotion Predictions, Decision Support Logs, and Analytics.
"""

import sqlite3
import json
import os
from typing import Dict, Any, List, Optional
from datetime import datetime

DB_PATH = "data/emotion_decision_system.db"


def get_db_connection() -> sqlite3.Connection:
    """Returns a connection to the SQLite database with dictionary cursor."""
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Initializes database tables if they do not exist."""
    conn = get_db_connection()
    cursor = conn.cursor()

    # Predictions Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        model_name TEXT NOT NULL,
        predicted_emotion TEXT NOT NULL,
        confidence REAL NOT NULL,
        probabilities_json TEXT NOT NULL,
        input_features_json TEXT NOT NULL,
        xai_narrative TEXT,
        top_factors_json TEXT
    );
    """)

    # Decision Support Logs Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS decision_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        prediction_id INTEGER,
        detected_emotion TEXT NOT NULL,
        task_type TEXT NOT NULL,
        decision_importance TEXT NOT NULL,
        time_pressure_level TEXT NOT NULL,
        work_duration_hours REAL,
        cognitive_load_index REAL,
        cognitive_risk_level TEXT NOT NULL,
        cognitive_risk_score REAL NOT NULL,
        decision_timing_action TEXT NOT NULL,
        primary_recommendation TEXT NOT NULL,
        action_checklist_json TEXT,
        reasoning_json TEXT,
        user_feedback TEXT,
        FOREIGN KEY(prediction_id) REFERENCES predictions(id)
    );
    """)

    # Custom Datasets Registry
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dataset_registry (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        dataset_name TEXT NOT NULL,
        filepath TEXT NOT NULL,
        sample_count INTEGER NOT NULL,
        feature_count INTEGER NOT NULL,
        target_column TEXT NOT NULL,
        profile_json TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
    """)

    # Conversations Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        messages_json TEXT NOT NULL,
        detected_emotion TEXT,
        confidence REAL,
        extracted_context_json TEXT,
        recommendation_json TEXT
    );
    """)

    conn.commit()
    conn.close()


def insert_prediction(
    model_name: str,
    predicted_emotion: str,
    confidence: float,
    probabilities: Dict[str, float],
    input_features: Dict[str, Any],
    xai_narrative: str,
    top_factors: List[Dict[str, Any]]
) -> int:
    """Inserts an emotion prediction record and returns its ID."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO predictions (
            timestamp, model_name, predicted_emotion, confidence,
            probabilities_json, input_features_json, xai_narrative, top_factors_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        datetime.utcnow().isoformat(),
        model_name,
        predicted_emotion,
        confidence,
        json.dumps(probabilities),
        json.dumps(input_features),
        xai_narrative,
        json.dumps(top_factors)
    ))
    pred_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return pred_id


def insert_decision_log(
    prediction_id: Optional[int],
    detected_emotion: str,
    task_type: str,
    decision_importance: str,
    time_pressure_level: str,
    work_duration_hours: float,
    cognitive_load_index: float,
    cognitive_risk_level: str,
    cognitive_risk_score: float,
    decision_timing_action: str,
    primary_recommendation: str,
    action_checklist: List[str],
    reasoning: List[Dict[str, str]]
) -> int:
    """Inserts a decision support recommendation record."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO decision_logs (
            timestamp, prediction_id, detected_emotion, task_type,
            decision_importance, time_pressure_level, work_duration_hours,
            cognitive_load_index, cognitive_risk_level, cognitive_risk_score,
            decision_timing_action, primary_recommendation, action_checklist_json,
            reasoning_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        datetime.utcnow().isoformat(),
        prediction_id,
        detected_emotion,
        task_type,
        decision_importance,
        time_pressure_level,
        work_duration_hours,
        cognitive_load_index,
        cognitive_risk_level,
        cognitive_risk_score,
        decision_timing_action,
        primary_recommendation,
        json.dumps(action_checklist),
        json.dumps(reasoning)
    ))
    log_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return log_id


def get_recent_predictions(limit: int = 50) -> List[Dict[str, Any]]:
    """Retrieves recent predictions with decoded JSON payloads."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM predictions ORDER BY id DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    results = []
    for r in rows:
        results.append({
            "id": r["id"],
            "timestamp": r["timestamp"],
            "model_name": r["model_name"],
            "predicted_emotion": r["predicted_emotion"],
            "confidence": r["confidence"],
            "probabilities": json.loads(r["probabilities_json"]),
            "input_features": json.loads(r["input_features_json"]),
            "xai_narrative": r["xai_narrative"],
            "top_factors": json.loads(r["top_factors_json"]) if r["top_factors_json"] else []
        })
    conn.close()
    return results


def get_recent_decisions(limit: int = 50) -> List[Dict[str, Any]]:
    """Retrieves recent decision support logs."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM decision_logs ORDER BY id DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    results = []
    for r in rows:
        results.append({
            "id": r["id"],
            "timestamp": r["timestamp"],
            "prediction_id": r["prediction_id"],
            "detected_emotion": r["detected_emotion"],
            "task_type": r["task_type"],
            "decision_importance": r["decision_importance"],
            "time_pressure_level": r["time_pressure_level"],
            "work_duration_hours": r["work_duration_hours"],
            "cognitive_load_index": r["cognitive_load_index"],
            "cognitive_risk_level": r["cognitive_risk_level"],
            "cognitive_risk_score": r["cognitive_risk_score"],
            "decision_timing_action": r["decision_timing_action"],
            "primary_recommendation": r["primary_recommendation"],
            "action_checklist": json.loads(r["action_checklist_json"]) if r["action_checklist_json"] else [],
            "reasoning": json.loads(r["reasoning_json"]) if r["reasoning_json"] else [],
            "user_feedback": r["user_feedback"]
        })
    conn.close()
    return results


def get_system_stats() -> Dict[str, Any]:
    """Computes aggregate analytics over stored records."""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) as total FROM predictions")
    total_preds = cursor.fetchone()["total"]

    cursor.execute("SELECT COUNT(*) as total FROM decision_logs")
    total_decisions = cursor.fetchone()["total"]

    cursor.execute("SELECT predicted_emotion, COUNT(*) as count FROM predictions GROUP BY predicted_emotion")
    emotion_dist = {r["predicted_emotion"]: r["count"] for r in cursor.fetchall()}

    cursor.execute("SELECT cognitive_risk_level, COUNT(*) as count FROM decision_logs GROUP BY cognitive_risk_level")
    risk_dist = {r["cognitive_risk_level"]: r["count"] for r in cursor.fetchall()}

    cursor.execute("SELECT AVG(cognitive_risk_score) as avg_risk FROM decision_logs")
    avg_risk_row = cursor.fetchone()
    avg_risk = round(avg_risk_row["avg_risk"], 1) if avg_risk_row and avg_risk_row["avg_risk"] is not None else 0.0

    conn.close()
    return {
        "total_predictions": total_preds,
        "total_decisions": total_decisions,
        "emotion_distribution": emotion_dist,
        "risk_level_distribution": risk_dist,
        "average_risk_score": avg_risk
    }


def insert_conversation(
    session_id: str,
    messages: List[Dict[str, str]],
    detected_emotion: Optional[str] = None,
    confidence: Optional[float] = None,
    extracted_context: Optional[Dict[str, Any]] = None,
    recommendation: Optional[Dict[str, Any]] = None
) -> int:
    """Inserts or updates a conversational session record."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO conversations (
            session_id, timestamp, messages_json, detected_emotion,
            confidence, extracted_context_json, recommendation_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        session_id,
        datetime.utcnow().isoformat(),
        json.dumps(messages),
        detected_emotion,
        confidence,
        json.dumps(extracted_context) if extracted_context else None,
        json.dumps(recommendation) if recommendation else None
    ))
    conv_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return conv_id


def get_recent_conversations(limit: int = 20) -> List[Dict[str, Any]]:
    """Retrieves recent conversation records."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM conversations ORDER BY id DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    results = []
    for r in rows:
        results.append({
            "id": r["id"],
            "session_id": r["session_id"],
            "timestamp": r["timestamp"],
            "messages": json.loads(r["messages_json"]) if r["messages_json"] else [],
            "detected_emotion": r["detected_emotion"],
            "confidence": r["confidence"],
            "extracted_context": json.loads(r["extracted_context_json"]) if r["extracted_context_json"] else None,
            "recommendation": json.loads(r["recommendation_json"]) if r["recommendation_json"] else None
        })
    conn.close()
    return results


# Auto-initialize database on module import
init_db()
