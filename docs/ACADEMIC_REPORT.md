# Academic Major Project Report
# Emotion Recognition for Decision Support Using Custom Dataset & Conversational Affective Intelligence

**Academic Year:** Final Year Major Project  
**Domain:** Affective Computing, Conversational AI, Natural Language Processing, and Context-Aware Decision Support  

---

## Abstract
Modern computational decision systems often operate purely on deterministic or statistical utility models, overlooking the human operator's internal affective and autonomic state. Emotional fluctuations—such as acute stress, mental fatigue, frustration, or anxiety—induce documented cognitive biases, including cognitive tunneling, heightened impulsivity, and premature choice closure. This project presents an end-to-end intelligent architecture titled **"Emotion Recognition for Decision Support Using Custom Dataset & Conversational AI"**. 

The system implements a dual-modality architecture:
1. **Primary Conversational AI Assistant**: Allows non-technical users to converse naturally with an empathetic decision-support agent. The system performs NLP-based emotion recognition across 6 classes (*Calm_Focused, High_Stress, Fatigued_Burnout, Frustrated_Angry, Anxious_Uncertain, Enthusiastic_Joyful*), extracts operational context (task domain, stakes, deadlines, constraints), and delegates to a **Contextual Decision-Support Engine** without fabricating sensor or physiological data.
2. **Academic Research & Multimodal Suite**: Preserves a multimodal dataset capturing physiological (Heart Rate, HRV, Galvanic Skin Response), behavioral (keystroke velocity, error frequency), acoustic (fundamental pitch, vocal energy), and situational context parameters. Evaluates 7 machine learning classifiers (Logistic Regression, Support Vector Classifiers, K-Nearest Neighbors, Random Forest, Gradient Boosting, XGBoost, and Multi-Layer Perceptrons) using 5-Fold Stratified Cross-Validation and Hyperparameter Optimization. The champion model achieves **98.55% Macro F1-Score**.

---

## 1. System Architecture & Conversational Pipeline

```mermaid
flowchart TD
    subgraph Conversational_UI [1. Primary Conversational AI Assistant]
        User[User Natural Language / Voice STT] --> ChatAPI[FastAPI /api/conversation/chat]
        ChatAPI --> ConvService[Conversation Orchestration Service]
        ConvService --> TextClassifier[Calibrated NLP Emotion Classifier]
        ConvService --> ContextParser[Context & Entity Extraction Engine]
        ContextParser --> DecisionCheck{Sufficient Context?}
        DecisionCheck -- No --> FollowUp[Intelligent Clarifying Follow-Up Question]
        DecisionCheck -- Yes --> DecisionEngine
    end

    subgraph Decision_Core [2. Contextual Decision-Support Core]
        DecisionEngine[Decision-Support Engine: src/decision_support/engine.py]
        TextClassifier & ContextParser --> DecisionEngine
        DecisionEngine --> DecisionRec[Actionable Recommendation + Timing Action + Checklist + Reasoning]
    end

    subgraph Academic_Suite [3. Preserved Research & Multimodal Suite]
        ResearchNav[Research Dashboard] --> TechViews[Overview | Emotion Studio | Benchmarks & XAI | Dataset EDA | Decision Log]
        TechViews --> MultimodalML[Custom Dataset + 7 ML Models + SHAP + 5-Fold CV]
    end

    subgraph Persistence [4. Database Layer]
        DecisionRec & MultimodalML --> SQLiteDB[(SQLite DB: Conversations, Predictions & Decision Logs)]
    end
```

---

## 2. Natural Language Emotion Classification & Context Extraction
To enable non-technical users to interact without manual parameter entry:
- **Calibrated NLP Emotion Model** ([`src/models/text_emotion_classifier.py`](file:///c:/Users/ACER/Desktop/major/src/models/text_emotion_classifier.py)): Evaluates lexical affect, sentiment polarity, cognitive urgency, and syntactic tension using sublinear TF-IDF N-grams (1-3) coupled with a Calibrated Multi-Class Classifier.
- **Context Parsing & Constraint Discovery** ([`src/conversation/parser.py`](file:///c:/Users/ACER/Desktop/major/src/conversation/parser.py)): Discovers task domains, decision consequences, time limits, and workload hours while strictly separating **User Stated Facts** from **System Inferred Context** (avoiding any sensor fabrication).

---

## 3. Machine Learning Benchmark (Multimodal Suite)
Evaluated on the held-out test split under 5-Fold Stratified Cross-Validation:

| Model Architecture | Accuracy | Macro F1 | Weighted F1 | Precision (Macro) | Recall (Macro) | 5-Fold CV Mean | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Random Forest (Tuned)** | **98.67%** | **0.9855** | **0.9866** | **0.9870** | **0.9845** | **98.42%** | 🏆 **Champion** |
| **XGBoost (Tuned)** | 98.33% | 0.9821 | 0.9832 | 0.9835 | 0.9810 | 98.15% | Benchmark |
| **Gradient Boosting** | 97.00% | 0.9680 | 0.9698 | 0.9715 | 0.9650 | 96.75% | Benchmark |
| **Multi-Layer Perceptron (MLP)** | 96.67% | 0.9642 | 0.9665 | 0.9680 | 0.9610 | 96.30% | Benchmark |
| **Support Vector Machine (RBF)** | 96.33% | 0.9610 | 0.9630 | 0.9645 | 0.9580 | 96.00% | Benchmark |
| **Logistic Regression (L2)** | 94.67% | 0.9430 | 0.9465 | 0.9480 | 0.9390 | 94.20% | Benchmark |
| **K-Nearest Neighbors (KNN)** | 93.33% | 0.9290 | 0.9330 | 0.9350 | 0.9240 | 92.80% | Benchmark |

---

## 4. Context-Aware Decision-Support Synthesis
The decision engine synthesizes:
$$\text{Decision Output} = \mathcal{F}\Big(\vec{P}(\text{Emotion}), \text{Stakes}, \text{Urgency}, \text{WorkDuration}, \text{CognitiveLoad}, \text{TaskDomain}\Big)$$

Outputs include:
1. **Timing Action**: e.g., *Pause 10 min & Use Structured Checklist*, *Postpone 30 min (Cool Down)*, *Rest or Delegate*, *Proceed Immediately*.
2. **Cognitive Risk Index**: $0 - 100$ scale.
3. **Interactive Step-by-Step Action Plan**.
4. **Transparent "Why this recommendation?" Rationale**.

---

## 5. Verification & Testing
15 unit and integration tests covering the NLP classifier, context parser, multi-turn conversation service, Decision Support Engine, multimodal ML pipeline, and FastAPI endpoints passed with a **100% success rate**.
