"""
Custom Academic Dataset Generator for Emotion Recognition & Decision Support.
Produces realistic multimodal, physiological, behavioral, and contextual observations
with grounded psychological and autonomic nervous system correlations.
"""

import os
import numpy as np
import pandas as pd


def generate_custom_academic_dataset(
    n_samples: int = 1500,
    random_seed: int = 42,
    save_path: str = "data/raw/custom_emotion_decision_dataset.csv"
) -> pd.DataFrame:
    """
    Generates a realistic custom academic dataset with 6 ground-truth emotion classes:
    - Calm_Focused
    - High_Stress
    - Fatigued_Burnout
    - Frustrated_Angry
    - Anxious_Uncertain
    - Enthusiastic_Joyful
    """
    np.random.seed(random_seed)

    emotions = [
        "Calm_Focused",
        "High_Stress",
        "Fatigued_Burnout",
        "Frustrated_Angry",
        "Anxious_Uncertain",
        "Enthusiastic_Joyful"
    ]
    
    # Class proportions (realistic distribution in workplace / academic decision settings)
    emotion_probs = [0.24, 0.20, 0.18, 0.12, 0.14, 0.12]
    assigned_emotions = np.random.choice(emotions, size=n_samples, p=emotion_probs)

    task_types = [
        "Strategic_Planning",
        "Exam_Assessment",
        "Coding_Debugging",
        "Client_Negotiation",
        "Financial_Analysis",
        "Routine_Administration"
    ]

    importance_levels = ["Low", "Medium", "High", "Critical"]
    urgency_levels = ["Low", "Medium", "High", "Immediate"]

    records = []

    for i in range(n_samples):
        emotion = assigned_emotions[i]
        participant_num = np.random.randint(1, 151)
        participant_id = f"P_{participant_num:03d}"
        session_id = f"SES_{participant_num:03d}_{np.random.randint(101, 999)}"

        # Contextual variables
        task = np.random.choice(task_types)
        importance = np.random.choice(importance_levels, p=[0.20, 0.35, 0.30, 0.15])
        urgency = np.random.choice(urgency_levels, p=[0.25, 0.35, 0.25, 0.15])

        # Base physiological & behavioral generation tuned by emotion state
        if emotion == "Calm_Focused":
            hr = np.random.normal(68, 5)
            hrv = np.random.normal(68, 10)
            gsr = np.random.normal(3.8, 0.8)
            val = np.random.normal(0.45, 0.15)
            aro = np.random.normal(0.35, 0.10)
            typing_wpm = np.random.normal(65, 8)
            typing_err = np.random.normal(0.04, 0.015)
            pitch = np.random.normal(135, 15)
            energy = np.random.normal(52, 5)
            work_hours = np.random.uniform(1.0, 5.0)
            sleep_hours = np.random.normal(7.8, 0.8)
            caffeine = np.random.choice([0, 50, 100, 150])
            cog_load = np.random.normal(4.2, 1.0)

        elif emotion == "High_Stress":
            hr = np.random.normal(96, 9)
            hrv = np.random.normal(26, 6)
            gsr = np.random.normal(11.5, 2.2)
            val = np.random.normal(-0.45, 0.18)
            aro = np.random.normal(0.82, 0.08)
            typing_wpm = np.random.normal(78, 12)
            typing_err = np.random.normal(0.14, 0.03)
            pitch = np.random.normal(215, 25)
            energy = np.random.normal(68, 7)
            work_hours = np.random.uniform(4.5, 10.0)
            sleep_hours = np.random.normal(5.2, 1.1)
            caffeine = np.random.choice([150, 200, 300, 400])
            cog_load = np.random.normal(8.5, 0.9)

        elif emotion == "Fatigued_Burnout":
            hr = np.random.normal(62, 6)
            hrv = np.random.normal(34, 8)
            gsr = np.random.normal(2.5, 0.7)
            val = np.random.normal(-0.55, 0.15)
            aro = np.random.normal(0.18, 0.07)
            typing_wpm = np.random.normal(38, 7)
            typing_err = np.random.normal(0.18, 0.04)
            pitch = np.random.normal(110, 12)
            energy = np.random.normal(42, 4)
            work_hours = np.random.uniform(6.5, 11.5)
            sleep_hours = np.random.normal(4.3, 0.9)
            caffeine = np.random.choice([100, 200, 350, 450])
            cog_load = np.random.normal(7.8, 1.2)

        elif emotion == "Frustrated_Angry":
            hr = np.random.normal(104, 10)
            hrv = np.random.normal(22, 5)
            gsr = np.random.normal(13.8, 2.5)
            val = np.random.normal(-0.75, 0.12)
            aro = np.random.normal(0.88, 0.06)
            typing_wpm = np.random.normal(82, 14)
            typing_err = np.random.normal(0.20, 0.05)
            pitch = np.random.normal(245, 30)
            energy = np.random.normal(76, 6)
            work_hours = np.random.uniform(3.0, 8.5)
            sleep_hours = np.random.normal(5.5, 1.2)
            caffeine = np.random.choice([100, 200, 300])
            cog_load = np.random.normal(8.9, 0.8)

        elif emotion == "Anxious_Uncertain":
            hr = np.random.normal(88, 8)
            hrv = np.random.normal(29, 7)
            gsr = np.random.normal(9.2, 1.8)
            val = np.random.normal(-0.35, 0.20)
            aro = np.random.normal(0.68, 0.10)
            typing_wpm = np.random.normal(48, 10)
            typing_err = np.random.normal(0.12, 0.035)
            pitch = np.random.normal(190, 22)
            energy = np.random.normal(56, 6)
            work_hours = np.random.uniform(2.0, 7.0)
            sleep_hours = np.random.normal(5.8, 1.0)
            caffeine = np.random.choice([50, 150, 250])
            cog_load = np.random.normal(7.4, 1.1)

        else:  # Enthusiastic_Joyful
            hr = np.random.normal(82, 7)
            hrv = np.random.normal(58, 9)
            gsr = np.random.normal(6.5, 1.4)
            val = np.random.normal(0.82, 0.10)
            aro = np.random.normal(0.74, 0.08)
            typing_wpm = np.random.normal(72, 9)
            typing_err = np.random.normal(0.05, 0.02)
            pitch = np.random.normal(180, 20)
            energy = np.random.normal(65, 5)
            work_hours = np.random.uniform(1.5, 5.5)
            sleep_hours = np.random.normal(7.5, 0.8)
            caffeine = np.random.choice([50, 100, 150, 200])
            cog_load = np.random.normal(5.0, 1.2)

        # Boundary clamping to physically valid ranges
        hr = float(np.clip(hr, 50.0, 135.0))
        hrv = float(np.clip(hrv, 10.0, 100.0))
        gsr = float(np.clip(gsr, 0.8, 20.0))
        val = float(np.clip(val, -1.0, 1.0))
        aro = float(np.clip(aro, 0.0, 1.0))
        typing_wpm = float(np.clip(typing_wpm, 15.0, 110.0))
        typing_err = float(np.clip(typing_err, 0.005, 0.35))
        pitch = float(np.clip(pitch, 75.0, 350.0))
        energy = float(np.clip(energy, 30.0, 95.0))
        work_hours = float(np.clip(work_hours, 0.5, 14.0))
        sleep_hours = float(np.clip(sleep_hours, 2.5, 10.0))
        cog_load = float(np.clip(cog_load, 1.0, 10.0))

        records.append({
            "participant_id": participant_id,
            "session_id": session_id,
            "heart_rate_bpm": round(hr, 1),
            "hrv_sdnn_ms": round(hrv, 1),
            "skin_conductance_microsiemens": round(gsr, 2),
            "facial_valence_score": round(val, 3),
            "facial_arousal_score": round(aro, 3),
            "typing_speed_wpm": round(typing_wpm, 1),
            "typing_error_rate": round(typing_err, 4),
            "speech_pitch_hz": round(pitch, 1),
            "speech_energy_db": round(energy, 1),
            "work_duration_hours": round(work_hours, 1),
            "sleep_hours_last_night": round(sleep_hours, 1),
            "caffeine_intake_mg": int(caffeine),
            "cognitive_load_index": round(cog_load, 1),
            "task_type": task,
            "decision_importance": importance,
            "time_pressure_level": urgency,
            "target_emotion": emotion
        })

    df = pd.DataFrame(records)

    # Save to file
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    df.to_csv(save_path, index=False)
    print(f"Generated custom academic dataset with {len(df)} samples saved to {save_path}")
    return df


if __name__ == "__main__":
    generate_custom_academic_dataset()
