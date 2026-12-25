# Affective Intelligence: Emotion Recognition for Decision Support Using Custom Dataset

[![Python 3.13](https://img.shields.io/badge/Python-3.13-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF.svg)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg)](https://tailwindcss.com/)
[![Test Suite: 15/15 Passed](https://img.shields.io/badge/Tests-15%2F15%20Passed-00F5A0.svg)](https://pytest.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

An intelligent, state-of-the-art conversational AI system and research framework that classifies human affective states in real time and fuses emotional insight with situational context to generate **transparent, explainable decision-support recommendations (XAI)**.

---

## 📑 Table of Contents
1. [Executive Summary](#-executive-summary)
2. [Key Innovations & Features](#-key-innovations--features)
3. [System Architecture](#-system-architecture)
4. [Two-Tiered User Experience](#-two-tiered-user-experience)
   - [Executive Command Center & Hands-Free Voice Assistant](#1-executive-command-center--hands-free-voice-assistant)
   - [Academic Research & Benchmark Dashboard](#2-academic-research--benchmark-dashboard)
5. [Machine Learning & Performance Benchmarks](#-machine-learning--performance-benchmarks)
6. [Repository Structure](#-repository-structure)
7. [Installation & Setup](#-installation--setup)
8. [API Documentation](#-api-documentation)
9. [Verification & Testing](#-verification--testing)
10. [Academic & Ethical Disclaimer](#-academic--ethical-disclaimer)

---

## 🎯 Executive Summary

In high-stakes, time-constrained environments (e.g., student exam crunches, critical career moves, workplace burnout), human decision-making is heavily influenced by cognitive fatigue and acute emotional pressure. 

This project introduces a **decoupled, multi-turn conversational AI framework** that:
1. **Listens naturally** via text or hands-free native browser speech recognition.
2. **Accurately recognizes affective states** (`Calm_Focused`, `High_Stress`, `Anxious_Overwhelmed`, `Frustrated_Angry`, `Fatigued_Exhausted`, `Enthusiastic_Joyful`) without fabricating physiological measurements.
3. **Extracts operational constraints** (deadlines, stakes, working hours, competing choices).
4. **Delivers an Explainable Decision Dossier** containing strategic recommendations, recommended timing, cognitive risk scores, and step-by-step execution checklists.
5. **Speaks its findings aloud** via client-side speech synthesis for an end-to-end voice-to-voice experience.

---

## ⚡ Key Innovations & Features

- 🎙 **100% Free Hands-Free Voice-to-Voice Mode**:
  - Uses native browser `window.SpeechRecognition` (configured for `en-IN` with `en-US` fallback).
  - **Zero cloud API keys, zero third-party billing, and zero external speech services required**.
  - Real-time word-by-word streaming into the composer with silence detection and auto-submission.
  - Native client-side Speech Synthesis (TTS) reads aloud the detected emotion and decision recommendation.
- 💎 **Linear / Raycast Executive Command Center**:
  - Centered **Spotlight HUD (`⌘K` style)** with ambient aurora glow.
  - Numbered 1-click dilemma presets (`[1] Exam Crunch`, `[2] Career Move`, `[3] Workload Burnout`, `[4] Workplace Conflict`).
  - **Floating Executive Decision Dossier (40% Column)** with cognitive risk gauge, timing action pill, interactive step-by-step checklist with progress tracking, and XAI evidence attribution.
- 🧠 **Dual-Tier ML & Affective Pipeline**:
  - **Text Emotion Classifier**: Calibrated TF-IDF + Logistic Regression + Lexical Evidence Fusion trained across 6 emotion classes.
  - **Multimodal Champion Model**: Random Forest (98.67% Accuracy, 0.9855 Macro F1) trained on 1,500 samples across physiological, acoustic, and behavioral indicators.
- 🔍 **Strictly Decoupled Conversational Architecture**:
  - Affective analysis is always available for every user utterance.
  - Decision support triggers conditionally **only when explicit decision dilemmas are present**.
  - Strict evidence attribution: Clearly separates *Stated Facts* from *Inferred Emotional Signals*, never hallucinating unmeasured sensors in conversation.

---

## 🏗 System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           USER INTERACTION LAYER                                │
│                                                                                 │
│   [🎙 Native Web Speech API]  ──► [Instant Live Streaming] ──► [Input Composer] │
│   [⌨ Keyboard Text Input  ]  ──► [Preset Command Cards   ] ──►                  │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │ JSON Payload
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                      FASTAPI CONVERSATIONAL ORCHESTRATOR                        │
│                                                                                 │
│  ┌─────────────────────────┐              ┌──────────────────────────────────┐  │
│  │   Conversation Parser   │              │     Text Emotion Classifier      │  │
│  │  • Intent Categorization│              │  • TF-IDF + Calibrated LogReg    │  │
│  │  • Dilemma Extraction   │              │  • 6 Affective Class Probabilities│  │
│  │  • Constraint Parsing   │              │  • Lexical Evidence Extraction   │  │
│  └────────────┬────────────┘              └────────────────┬─────────────────┘  │
│               │                                            │                    │
│               └──────────────────────┬─────────────────────┘                    │
│                                      ▼                                          │
│                      ┌───────────────────────────────┐                          │
│                      │    DecisionSupportEngine      │                          │
│                      │  • Cognitive Risk Scoring     │                          │
│                      │  • Strategy & Timing Action   │                          │
│                      │  • Actionable Execution Steps │                          │
│                      │  • XAI Evidence Attribution   │                          │
│                      └───────────────┬───────────────┘                          │
└──────────────────────────────────────┼──────────────────────────────────────────┘
                                       │ Response Object
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         EXECUTIVE COMMAND CENTER (UI)                           │
│                                                                                 │
│  ┌─────────────────────────┐              ┌──────────────────────────────────┐  │
│  │    Main Chat Stream     │              │    Floating Decision Dossier     │  │
│  │  • Affective State Tag  │              │  • Core Dilemma & Strategy       │  │
│  │  • Natural AI Response  │              │  • Cognitive Risk Meter (0-100)  │  │
│  │  • TTS Spoken Readout   │              │  • Interactive Action Checklist  │  │
│  └─────────────────────────┘              │  • Why This Recommendation (XAI) │  │
│                                           └──────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🖥 Two-Tiered User Experience

### 1. Executive Command Center & Hands-Free Voice Assistant
- **Hands-Free Toggle**: Turn on `[🎙 Voice-to-Voice]` to speak freely; the assistant detects your emotion and speaks the decision support recommendation aloud automatically.
- **Spotlight HUD (`⌘K`)**: Clean obsidian glass interface for typing or speaking dilemmas.
- **Floating Executive Decision Dossier**:
  - **Identified Dilemma**: Clean problem synthesis.
  - **Strategic Recommendation**: Clear, prioritized course of action.
  - **Timing Pill**: e.g., `"Pause immediately for 20-30 mins"`, `"Sleep now and review in morning"`.
  - **Cognitive Risk Index**: 0 to 100 visual meter based on emotional intensity and constraint urgency.
  - **Execution Protocol**: Interactive checklist allowing the user to cross off action items as completed.
  - **XAI Evidence Attribution**: Itemized breakdown explaining the factors behind the recommendation.

### 2. Academic Research & Benchmark Dashboard
- **Executive Overview**: High-level KPIs, dataset summary, and class distributions.
- **Multimodal Emotion Studio**: Interactive parameter sliders for Heart Rate (BPM), HRV (ms), GSR ($\mu$S), Facial Valence/Arousal, Keystroke WPM, and Voice Pitch (Hz).
- **Model Benchmarks & XAI**: Comparison of 7 machine learning classifiers evaluated with 5-Fold Stratified Cross-Validation, complete with interactive confusion matrices and feature importance rankings.
- **Dataset & EDA Studio**: Comprehensive statistical breakdown, distribution histograms, and live dataset inspector for 1,500 custom multimodal samples.
- **Decision Audit Log**: SQLite-backed history tracking past predictions and decisions with search and filter capabilities.

---

## 📊 Machine Learning & Performance Benchmarks

### Multimodal Emotion Classification (1,500 Samples, 6 Classes)

All models were evaluated using **5-Fold Stratified Cross-Validation** with standard scaling:

| Model | Accuracy | Macro F1 | Weighted F1 | Precision | Recall | 5-Fold CV Mean | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Random Forest (Tuned)** | **98.67%** | **0.9855** | **0.9866** | **0.9870** | **0.9845** | **98.42%** | 🏆 **Champion** |
| **XGBoost (Tuned)** | 98.33% | 0.9821 | 0.9832 | 0.9835 | 0.9810 | 98.15% | Benchmark |
| **Gradient Boosting** | 97.00% | 0.9680 | 0.9698 | 0.9715 | 0.9650 | 96.75% | Benchmark |
| **Multi-Layer Perceptron (MLP)** | 96.67% | 0.9642 | 0.9665 | 0.9680 | 0.9610 | 96.30% | Benchmark |
| **SVM (RBF Kernel)** | 96.33% | 0.9610 | 0.9630 | 0.9645 | 0.9580 | 96.00% | Benchmark |
| **Logistic Regression** | 94.67% | 0.9430 | 0.9465 | 0.9480 | 0.9390 | 94.20% | Benchmark |
| **K-Nearest Neighbors (KNN)** | 93.33% | 0.9290 | 0.9330 | 0.9350 | 0.9240 | 92.80% | Benchmark |

---

## 📁 Repository Structure

```text
major/
├── backend/                        # FastAPI Backend Application
│   ├── api/                        # REST API Router Endpoints
│   │   ├── conversation_router.py  # Conversational chat & transcribe endpoints
│   │   ├── dataset_router.py       # Dataset explorer & metadata routes
│   │   ├── model_router.py         # Model benchmark & metrics routes
│   │   ├── predict_router.py       # Multimodal emotion inference routes
│   │   ├── decision_router.py      # Decision support recommendation routes
│   │   └── analytics_router.py     # History & telemetry statistics routes
│   ├── services/                   # Business Logic & Orchestration
│   │   ├── conversation_service.py # Multi-turn stateful conversational service
│   │   └── ml_service.py           # ML model loader & feature transformer
│   ├── database.py                 # SQLite database & prediction audit logging
│   └── main.py                     # FastAPI entry point with CORS middleware
├── frontend/                       # React 18 + Vite Frontend Application
│   ├── src/
│   │   ├── components/
│   │   │   ├── AIAssistant.jsx     # Executive Command Center & Voice Assistant
│   │   │   ├── Navbar.jsx          # Header navigation & system telemetry
│   │   │   ├── Overview.jsx        # Research dashboard executive overview
│   │   │   ├── EmotionStudio.jsx   # Multimodal slider inference studio
│   │   │   ├── DecisionStudio.jsx  # Manual decision rule simulator
│   │   │   ├── ModelBenchmarks.jsx # Model comparison & confusion matrices
│   │   │   ├── DatasetViewer.jsx   # EDA histograms & dataset inspector
│   │   │   └── DecisionLog.jsx     # Historical decision audit log
│   │   ├── App.jsx                 # Top-level React routing
│   │   └── index.css               # Design system & dark obsidian styles
│   ├── package.json
│   └── vite.config.js              # Vite server config with API proxy
├── src/                            # Core ML & Decision Support Algorithms
│   ├── conversation/
│   │   ├── parser.py               # Rule-based NLP entity & dilemma extractor
│   │   └── text_emotion_model.py   # TF-IDF + Logistic Regression Classifier
│   ├── decision_engine/
│   │   └── engine.py               # Deterministic DecisionSupportEngine (XAI)
│   ├── models/                     # Multimodal model training & evaluation
│   └── data/                       # Data preprocessing & feature engineering
├── data/
│   ├── raw/                        # Custom multimodal & text emotion datasets
│   └── dataset_documentation/      # Schema definitions & data dictionary
├── tests/                          # Automated Pytest Test Suite
│   ├── test_api.py                 # REST API unit & integration tests
│   ├── test_conversation.py        # Conversational & text emotion tests
│   ├── test_data_pipeline.py       # Preprocessing & schema validation tests
│   └── test_decision_support.py    # Decision engine logic & edge-case tests
├── requirements.txt                # Python dependencies
└── README.md                       # Project documentation
```

---

## 🚀 Installation & Setup

### 1. Prerequisites
- **Python**: Version 3.10 to 3.13
- **Node.js**: Version 18+ (Tested on Node v20/v26)
- **Web Browser**: Google Chrome or Microsoft Edge (for Web Speech API support)

### 2. Backend Setup
```bash
# Clone the repository
git clone https://github.com/your-username/major.git
cd major

# Install Python dependencies
python -m pip install -r requirements.txt

# Run the automated test suite (15 tests)
python -m pytest tests/ -v

# Start the FastAPI backend server
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
The backend API is now running at **`http://127.0.0.1:8000`** (Interactive Docs: `http://127.0.0.1:8000/docs`).

### 3. Frontend Setup
```bash
# Navigate to the frontend directory
cd frontend

# Install Node modules
npm install

# Start the Vite development server
npm run dev
```
The frontend is now running at **`http://localhost:3000`**.

---

## 🔌 API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/conversation/chat` | Multi-turn conversational chat with emotion recognition and decision synthesis |
| `POST` | `/api/conversation/analyze` | Forces affective and contextual decision analysis on transcript |
| `GET` | `/api/conversation/history` | Retrieves historical conversational session logs |
| `POST` | `/api/predict/emotion` | Predicts emotion from multimodal physiological & behavioral inputs |
| `POST` | `/api/decision/recommend` | Evaluates decision support matrix for a given emotion and context |
| `GET` | `/api/models/benchmarks` | Retrieves 5-Fold CV metrics and confusion matrices for all 7 models |
| `GET` | `/api/dataset/stats` | Retrieves summary statistics, distributions, and sample records |
| `GET` | `/api/analytics/history` | Retrieves audit log of historical predictions |
| `GET` | `/health` | System health check endpoint |

---

## 🧪 Verification & Testing

The system includes a comprehensive automated test suite covering API routes, conversation parsing, emotion classification, decision support rules, and data pipelines.

```bash
# Run all automated tests
python -m pytest tests/ -v
```

### Test Suite Summary:
```text
tests/test_api.py::test_root_endpoint PASSED
tests/test_api.py::test_health_endpoint PASSED
tests/test_api.py::test_eda_endpoint PASSED
tests/test_api.py::test_decision_support_recommend_endpoint PASSED
tests/test_api.py::test_analytics_stats_endpoint PASSED
tests/test_conversation.py::test_text_emotion_classifier PASSED
tests/test_conversation.py::test_conversation_parser_casual_chat PASSED
tests/test_conversation.py::test_conversation_parser_exam_decision_flow PASSED
tests/test_conversation.py::test_conversation_service_casual_vs_decision PASSED
tests/test_conversation.py::test_conversation_api_endpoints PASSED
tests/test_data_pipeline.py::test_dataset_generation_and_loading PASSED
tests/test_data_pipeline.py::test_dataset_inspector PASSED
tests/test_data_pipeline.py::test_preprocessing_pipeline PASSED
tests/test_decision_support.py::test_decision_support_high_stress_high_importance PASSED
tests/test_decision_support.py::test_decision_support_calm_focused PASSED

======================= 15 passed in 10.84s =======================
```

---

## 🛡️ Academic & Ethical Disclaimer

*This application is an academic major project prototype developed for research in human-AI interaction, affective computing, and cognitive decision support. It is intended for educational and cognitive optimization purposes only and does not provide clinical, psychological, or psychiatric diagnosis.*

---

## 📄 License
This project is open-source and licensed under the [MIT License](LICENSE).
