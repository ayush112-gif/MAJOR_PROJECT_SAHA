# System Architecture Specification

## Emotion Recognition for Decision Support System
### Conversational Affective Intelligence & Research Suite

```mermaid
flowchart TD
    subgraph Primary_UI [1. Primary Conversational AI Layer]
        UserMsg[User Message / Voice Input] --> ChatRouter[FastAPI /api/conversation/chat]
        ChatRouter --> ConvService[Conversation Orchestration Service]
        ConvService --> TextClassifier[Calibrated NLP Emotion Classifier]
        ConvService --> ContextParser[Context & Constraint Parser]
        ContextParser --> DecisionCheck{Sufficient Information?}
        DecisionCheck -- No --> FollowUp[Empathetic Follow-Up Question]
        DecisionCheck -- Yes --> DecisionEngine
    end

    subgraph Decision_Core [2. Contextual Decision-Support Core]
        DecisionEngine[Decision-Support Engine: src/decision_support/engine.py]
        TextClassifier & ContextParser --> DecisionEngine
        DecisionEngine --> DecisionRec[Actionable Recommendation + Timing Action + Checklist + Reasoning]
    end

    subgraph Academic_Suite [3. Academic Research & Multimodal Suite]
        ResearchNav[Top Nav: Research Dashboard] --> TechViews[Overview | Emotion Studio | Benchmarks & XAI | Dataset EDA | Decision Log]
        TechViews --> MultimodalML[Custom Multimodal Dataset + 7 ML Classifiers + SHAP XAI]
    end

    subgraph Persistence [4. Storage Layer]
        DecisionRec & MultimodalML --> SQLiteDB[(SQLite DB: Conversations, Predictions & Decision Logs)]
    end
```

---

## API Specification

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/conversation/chat` | Multi-turn conversation processing, follow-up questions, and decision synthesis. |
| `POST` | `/api/conversation/analyze` | Direct affective and contextual analysis on conversation transcript. |
| `GET` | `/api/conversation/history` | Retrieves logged conversational sessions. |
| `POST` | `/api/dataset/inspect` | Profiles dataset columns, missing values, duplicates, and class balance. |
| `GET` | `/api/dataset/eda` | Returns distributions, histograms, statistics, and sample rows. |
| `POST` | `/api/dataset/upload` | Uploads and immediately profiles new custom CSV/Excel/JSON datasets. |
| `GET` | `/api/models/comparison` | Returns comparative benchmark metrics across all candidate algorithms. |
| `GET` | `/api/models/importance` | Returns global feature importance rankings. |
| `POST` | `/api/models/train` | Triggers multi-model training and hyperparameter optimization. |
| `POST` | `/api/predict/emotion` | Runs single-instance multimodal emotion inference with calibrated probabilities & XAI. |
| `POST` | `/api/decision-support/recommend` | Synthesizes emotion state + context -> returns decision recommendation. |
| `GET` | `/api/decision-support/history` | Retrieves logged decision support sessions. |
| `GET` | `/api/analytics/stats` | Retrieves aggregate system and decision statistics. |
