"""
Independent Emotion Recognition and Decision Support Verification Script.
Validates:
1. TEST A — ANGER (Emotion detected: Frustrated_Angry, No Decision Support)
2. TEST B — JOY (Emotion detected: Enthusiastic_Joyful, No Decision Support)
3. TEST C — STRESS (Emotion detected: High_Stress, No Decision Support)
4. TEST D — HUNGER (No forced emotion, No Decision Support)
5. TEST E — EXPLICIT DECISION (Decision detected, Context synthesized, Decision Support active)
"""

from backend.services.conversation_service import ConversationService


def test_independent_emotion_and_decision_support():
    service = ConversationService()
    
    print("=" * 75)
    print("TEST A — EXPLICIT ANGER / FRUSTRATION (No Decision Dilemma)")
    print("=" * 75)
    res_a = service.process_chat([{
        "role": "user",
        "content": "I am extremely angry right now. I am furious because my teammate completely ignored my work. I can't stop thinking about how unfair this is."
    }])
    print("User: 'I am extremely angry right now. I am furious because my teammate completely ignored my work. I can't stop thinking about how unfair this is.'")
    print("AI Response:", res_a["message"])
    print("Emotion Available?:", res_a["emotion_analysis"] is not None)
    if res_a["emotion_analysis"]:
        print("Detected Emotion:", res_a["emotion_analysis"]["detected_emotion"], f"({res_a['emotion_analysis']['confidence_percentage']}%)")
    print("Decision Detected?:", res_a["decision_detected"])
    print("Decision Support Card Present?:", res_a["decision_support"] is not None)
    
    assert res_a["emotion_analysis"] is not None, "Emotion analysis must be available for explicit anger statement"
    assert res_a["emotion_analysis"]["detected_emotion"] == "Frustrated_Angry"
    assert res_a["decision_detected"] is False
    assert res_a["decision_support"] is None
    assert res_a["analysis"] is None
    print("--> PASS: Anger correctly recognized as Frustrated_Angry with natural dialogue and zero fake decision support!")

    print("\n" + "=" * 75)
    print("TEST B — EXPLICIT JOY / ENTHUSIASM (No Decision Dilemma)")
    print("=" * 75)
    res_b = service.process_chat([{
        "role": "user",
        "content": "I am absolutely thrilled right now! I finally achieved something I have been working toward for months and I can't stop smiling."
    }])
    print("User: 'I am absolutely thrilled right now! I finally achieved something I have been working toward for months and I can't stop smiling.'")
    print("AI Response:", res_b["message"])
    print("Emotion Available?:", res_b["emotion_analysis"] is not None)
    if res_b["emotion_analysis"]:
        print("Detected Emotion:", res_b["emotion_analysis"]["detected_emotion"], f"({res_b['emotion_analysis']['confidence_percentage']}%)")
    print("Decision Detected?:", res_b["decision_detected"])
    print("Decision Support Card Present?:", res_b["decision_support"] is not None)
    
    assert res_b["emotion_analysis"] is not None, "Emotion analysis must be available for explicit joy statement"
    assert res_b["emotion_analysis"]["detected_emotion"] == "Enthusiastic_Joyful"
    assert res_b["decision_detected"] is False
    assert res_b["decision_support"] is None
    assert res_b["analysis"] is None
    print("--> PASS: Joy correctly recognized as Enthusiastic_Joyful with natural dialogue and zero fake decision support!")

    print("\n" + "=" * 75)
    print("TEST C — EXPLICIT STRESS (Emotional Statement, No Decision Yet)")
    print("=" * 75)
    res_c = service.process_chat([{
        "role": "user",
        "content": "I am extremely stressed and overwhelmed. My deadline is tonight and I am terrified that I will fail."
    }])
    print("User: 'I am extremely stressed and overwhelmed. My deadline is tonight and I am terrified that I will fail.'")
    print("AI Response:", res_c["message"])
    print("Emotion Available?:", res_c["emotion_analysis"] is not None)
    if res_c["emotion_analysis"]:
        print("Detected Emotion:", res_c["emotion_analysis"]["detected_emotion"], f"({res_c['emotion_analysis']['confidence_percentage']}%)")
    print("Decision Detected?:", res_c["decision_detected"])
    print("Decision Support Card Present?:", res_c["decision_support"] is not None)
    
    assert res_c["emotion_analysis"] is not None, "Emotion analysis must be available for explicit stress statement"
    assert res_c["emotion_analysis"]["detected_emotion"] == "High_Stress"
    assert res_c["decision_detected"] is False
    assert res_c["decision_support"] is None
    assert res_c["analysis"] is None
    print("--> PASS: Stress correctly recognized as High_Stress, asked empathetic follow-up without creating premature decision!")

    print("\n" + "=" * 75)
    print("TEST D — CASUAL HUNGER (No Emotion Evidence, No Decision)")
    print("=" * 75)
    res_d = service.process_chat([{
        "role": "user",
        "content": "I am too hungry."
    }])
    print("User: 'I am too hungry.'")
    print("AI Response:", res_d["message"])
    print("Emotion Available?:", res_d["emotion_analysis"] is not None)
    print("Decision Detected?:", res_d["decision_detected"])
    print("Decision Support Card Present?:", res_d["decision_support"] is not None)
    
    assert res_d["emotion_analysis"] is None, "No forced emotion for casual hunger statement"
    assert res_d["decision_detected"] is False
    assert res_d["decision_support"] is None
    assert "eaten" in res_d["message"].lower() or "recently" in res_d["message"].lower()
    print("--> PASS: Casual hunger handled naturally with zero forced emotion and zero decision support!")

    print("\n" + "=" * 75)
    print("TEST E — EXPLICIT DECISION DILEMMA")
    print("=" * 75)
    res_e = service.process_chat([
        {"role": "user", "content": "I am extremely stressed about this project deadline tonight."},
        {"role": "assistant", "content": "I hear how overwhelming this deadline is feeling right now."},
        {"role": "user", "content": "I don't know whether I should continue working tonight or finish it tomorrow morning."}
    ])
    print("User: 'I don't know whether I should continue working tonight or finish it tomorrow morning.'")
    print("AI Response:", res_e["message"])
    print("Status:", res_e["status"])
    print("Decision Detected?:", res_e["decision_detected"])
    print("Analysis Present?:", res_e["analysis"] is not None)
    
    assert res_e["decision_detected"] is True
    assert res_e["status"] == "ready_for_analysis"
    assert res_e["analysis"] is not None
    assert res_e["analysis"]["decision_support"] is not None

    rec = res_e["analysis"]["decision_support"]
    print("Detected Emotion:", res_e["analysis"]["emotional_state"]["detected_emotion"])
    print("Timing Action:", rec["decision_timing_action"])
    print("Cognitive Risk:", f"{rec['cognitive_risk_level']} ({rec['cognitive_risk_score']}/100)")
    print("Primary Recommendation:", rec["primary_recommendation"])
    print("--> PASS: Decision Support correctly activated when explicit decision is stated!")

    print("\n" + "=" * 75)
    print(">>> ALL 5 TARGETED VERIFICATION TESTS PASSED 100% PERFECTLY! <<<")
    print("=" * 75)


if __name__ == "__main__":
    test_independent_emotion_and_decision_support()
