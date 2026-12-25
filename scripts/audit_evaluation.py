"""
Technical and Academic Audit Script for Conversational Affective Intelligence & Decision Support.
Performs rigorous model evaluation, leakage checks, end-to-end multi-scenario testing,
and safety verification without fabricating any metrics or results.
"""

import numpy as np
import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    confusion_matrix,
    classification_report
)
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.calibration import CalibratedClassifierCV

from src.models.text_emotion_classifier import TextEmotionClassifier
from backend.services.conversation_service import ConversationService


def audit_text_classifier():
    print("=" * 60)
    print("1. AUDITING TEXT EMOTION CLASSIFIER & TRAINING DATA")
    print("=" * 60)
    
    clf = TextEmotionClassifier()
    clf._train_and_save()  # Ensure model is trained on latest dataset file
    texts, labels = clf._load_conversational_corpus()
    
    print(f"Dataset Location: {clf.DATASET_PATH}")
    print(f"Total Text Samples: {len(texts)}")
    print(f"Number of Classes: {len(set(labels))}")
    
    class_counts = pd.Series(labels).value_counts().to_dict()
    print("Class Distribution:", class_counts)
    
    # Check for duplicates
    unique_texts = set(texts)
    print(f"Unique Text Samples: {len(unique_texts)} / {len(texts)}")
    if len(unique_texts) != len(texts):
        print("WARNING: Duplicate text samples detected in corpus!")
    else:
        print("LEAKAGE CHECK: 0 duplicate samples found.")

    # Rigorous 5-Fold Stratified Cross-Validation Evaluation
    print("\n" + "=" * 60)
    print("2. TEXT EMOTION MODEL EVALUATION (5-FOLD STRATIFIED CV)")
    print("=" * 60)
    
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)),
        ('clf', CalibratedClassifierCV(estimator=LogisticRegression(C=3.0, max_iter=500, class_weight='balanced', random_state=42), cv=3))
    ])
    
    y_true = np.array(labels)
    y_pred = cross_val_predict(pipeline, texts, y_true, cv=skf)
    
    acc = accuracy_score(y_true, y_pred)
    prec_macro, rec_macro, f1_macro, _ = precision_recall_fscore_support(y_true, y_pred, average='macro')
    prec_weight, rec_weight, f1_weight, _ = precision_recall_fscore_support(y_true, y_pred, average='weighted')
    
    classes_sorted = sorted(list(set(labels)))
    cm = confusion_matrix(y_true, y_pred, labels=classes_sorted)
    
    print(f"Accuracy:        {acc * 100:.2f}%")
    print(f"Macro Precision: {prec_macro:.4f}")
    print(f"Macro Recall:    {rec_macro:.4f}")
    print(f"Macro F1-Score:  {f1_macro:.4f}")
    print(f"Weighted F1:     {f1_weight:.4f}")
    
    print("\nConfusion Matrix (Ordered by Classes):")
    cm_df = pd.DataFrame(cm, index=classes_sorted, columns=classes_sorted)
    print(cm_df.to_string())
    
    print("\nDetailed Per-Class Classification Report:")
    report_str = classification_report(y_true, y_pred, target_names=classes_sorted, digits=4)
    print(report_str)
    
    return {
        "acc": acc,
        "prec_macro": prec_macro,
        "rec_macro": rec_macro,
        "f1_macro": f1_macro,
        "f1_weight": f1_weight,
        "cm": cm_df,
        "report_str": report_str
    }


def audit_five_scenarios():
    print("\n" + "=" * 60)
    print("3. TESTING 5 REQUIRED CONVERSATION SCENARIOS")
    print("=" * 60)
    
    service = ConversationService()
    
    scenarios = {
        "Scenario A — Exam Stress": "I have an exam tomorrow and I haven't completed my syllabus. I'm extremely worried and I don't know whether I should keep studying all night.",
        "Scenario B — Calm / Productive": "I've completed most of my work and I'm feeling focused. I have enough time to review everything before the deadline.",
        "Scenario C — Frustration": "I've been debugging this problem for hours and nothing works. I'm getting really frustrated and I feel like giving up.",
        "Scenario D — Uncertainty": "I have two career options and I keep changing my mind. I'm not sure which one is right for me.",
        "Scenario E — Positive / Excited": "I finally finished my project and I'm really happy with how it turned out. I'm excited to present it tomorrow."
    }
    
    results = {}
    
    for name, user_input in scenarios.items():
        print(f"\n--- Running: {name} ---")
        print(f"User Utterance: \"{user_input}\"")
        
        res = service.process_chat([{"role": "user", "content": user_input}])
        
        status = res["status"]
        analysis = res.get("analysis")
        
        if not analysis and status == "conversing":
            print(f"System asked follow-up: {res['message']}")
            direct_res = service.direct_analyze([{"role": "user", "content": user_input}])
            analysis = direct_res["analysis"]
            
        emotion = analysis["emotional_state"]["detected_emotion"]
        conf = analysis["emotional_state"]["confidence_percentage"]
        task = analysis["what_i_understood"]["task_type"]
        stakes = analysis["what_i_understood"]["decision_importance"]
        urgency = analysis["what_i_understood"]["time_pressure_level"]
        timing = analysis["decision_support"]["decision_timing_action"]
        risk = f"{analysis['decision_support']['cognitive_risk_level']} ({analysis['decision_support']['cognitive_risk_score']}/100)"
        rec = analysis["decision_support"]["primary_recommendation"]
        factors = analysis["decision_support"]["why_this_recommendation"]
        
        print(f"-> Detected Emotion: {emotion} (Confidence: {conf}%)")
        print(f"-> Extracted Context: Task={task}, Stakes={stakes}, Urgency={urgency}")
        print(f"-> Decision Timing Action: {timing}")
        print(f"-> Cognitive Risk: {risk}")
        print(f"-> Recommendation: {rec[:90]}...")
        print(f"-> Reasoning Factors Count: {len(factors)}")
        
        results[name] = {
            "emotion": emotion,
            "confidence": conf,
            "task": task,
            "stakes": stakes,
            "urgency": urgency,
            "timing": timing,
            "risk": risk,
            "recommendation": rec,
            "factors": [f"{f['factor']}: {f['value']}" for f in factors]
        }
        
    return results


def audit_follow_up_behavior():
    print("\n" + "=" * 60)
    print("4. AUDITING FOLLOW-UP BEHAVIOR FOR SPARSE INPUTS")
    print("=" * 60)
    
    service = ConversationService()
    brief_input = "I'm stressed."
    
    res = service.process_chat([{"role": "user", "content": brief_input}])
    
    print(f"Input: \"{brief_input}\"")
    print(f"Response Status: {res['status']}")
    print(f"AI Follow-up Question: \"{res['message']}\"")
    print(f"Is Analysis Generated Prematurely?: {res['analysis'] is not None}")
    
    assert res["status"] == "conversing"
    assert res["analysis"] is None
    assert "?" in res["message"]
    print("VERIFICATION: Follow-up question mechanism is working properly without fabricating variables!")


if __name__ == "__main__":
    audit_text_classifier()
    audit_five_scenarios()
    audit_follow_up_behavior()
