# Custom Dataset Data Dictionary

## Academic Project: Emotion Recognition for Decision Support

This dataset captures physiological, behavioral, acoustic, and contextual metrics gathered during decision-making sessions across multiple participants and scenarios.

### 1. Target Label
- **`target_emotion`**: The ground-truth classified emotional state:
  1. `Calm_Focused`: High cognitive clarity, physiological balance, optimal for analytical decision making.
  2. `High_Stress`: Acute sympathetic arousal, cognitive tunnel vision risk, high vigilance.
  3. `Fatigued_Burnout`: Reduced cognitive endurance, slower reaction, high typing error rates, vigilance decrement.
  4. `Frustrated_Angry`: High emotional arousal, negative valence, impulsive decision bias risk.
  5. `Anxious_Uncertain`: Elevated arousal, low HRV, decision hesitation / analysis paralysis risk.
  6. `Enthusiastic_Joyful`: High energy, positive valence, high creativity, potential risk underestimation.

---

### 2. Feature Definitions & Units

| Column Name | Modality / Category | Data Type | Physical Unit | Expected Range | Description & Biological Relevance |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `participant_id` | Metadata | String | N/A | `P_001` - `P_150` | Anonymized participant identifier. |
| `session_id` | Metadata | String | N/A | `SES_...` | Unique experiment recording session ID. |
| `heart_rate_bpm` | Physiological | Float | BPM | 50.0 – 135.0 | Heart rate via PPG/ECG sensor. |
| `hrv_sdnn_ms` | Physiological | Float | ms | 10.0 – 100.0 | Heart Rate Variability (SDNN) indicating parasympathetic tone. |
| `skin_conductance_microsiemens` | Physiological | Float | µS | 0.8 – 20.0 | Galvanic skin response (electrodermal activity/GSR). |
| `facial_valence_score` | Facial AU | Float | Index | -1.0 to +1.0 | Net positive vs negative facial muscle configuration score. |
| `facial_arousal_score` | Facial AU | Float | Index | 0.0 to 1.0 | Intensity of facial dynamic activation. |
| `typing_speed_wpm` | Behavioral | Float | WPM | 15.0 – 110.0 | Keystroke typing speed. |
| `typing_error_rate` | Behavioral | Float | Ratio | 0.005 – 0.35 | Proportion of backspace, delete, and correction keystrokes. |
| `speech_pitch_hz` | Acoustic | Float | Hz | 75.0 – 350.0 | Fundamental vocal pitch frequency (F0). |
| `speech_energy_db` | Acoustic | Float | dB | 30.0 – 95.0 | Acoustic sound pressure level / vocal intensity. |
| `work_duration_hours` | Contextual | Float | Hours | 0.5 – 14.0 | Continuous working session duration before decision. |
| `sleep_hours_last_night` | Contextual | Float | Hours | 2.5 – 10.0 | Prior sleep duration. |
| `caffeine_intake_mg` | Contextual | Integer | mg | 0 – 450 | Caffeine consumption in the past 8 hours. |
| `cognitive_load_index` | Contextual | Float | Scale 1–10 | 1.0 – 10.0 | NASA-TLX task difficulty and mental workload index. |
| `task_type` | Contextual | Categorical | N/A | 6 classes | Operational domain (e.g. Coding, Strategy, Negotiation). |
| `decision_importance` | Contextual | Categorical | N/A | Low/Med/High/Crit | Long-term consequence level of the pending decision. |
| `time_pressure_level` | Contextual | Categorical | N/A | Low/Med/High/Imm | Urgency and deadline constraint level. |
