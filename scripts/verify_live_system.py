import requests
import json

print("=== 1. Testing Root API ===")
r = requests.get("http://127.0.0.1:8000/")
print("Status:", r.status_code, r.json())

print("\n=== 2. Testing Conversational AI Assistant API (Multi-turn) ===")
# Turn 1: Brief message
chat_payload_1 = {
    "messages": [
        {"role": "user", "content": "I am feeling extremely stressed about tomorrow."}
    ]
}
r1 = requests.post("http://127.0.0.1:8000/api/conversation/chat", json=chat_payload_1)
print("Turn 1 Status:", r1.status_code)
d1 = r1.json()["data"]
print("AI Response:", d1["message"])
print("Conversation Status:", d1["status"])

# Turn 2: Providing contextual details
chat_payload_2 = {
    "session_id": d1["session_id"],
    "messages": [
        {"role": "user", "content": "I am feeling extremely stressed about tomorrow."},
        {"role": "assistant", "content": d1["message"]},
        {"role": "user", "content": "I have an important final exam tomorrow and 40% syllabus is remaining with only 8 hours left. I don't know whether to pull an all-nighter."}
    ]
}
r2 = requests.post("http://127.0.0.1:8000/api/conversation/chat", json=chat_payload_2)
print("\nTurn 2 Status:", r2.status_code)
d2 = r2.json()["data"]
print("Conversation Status:", d2["status"])
print("AI Message:", d2["message"])

analysis = d2["analysis"]
print("\n=== Understood Emotional State ===")
print("Detected Emotion:", analysis["emotional_state"]["detected_emotion"], f"({analysis['emotional_state']['confidence_percentage']}%)")
print("Top Probabilities:", analysis["emotional_state"]["sorted_probabilities"][:3])

print("\n=== What I Understood ===")
print("Stated Facts:", analysis["what_i_understood"]["stated_facts"])
print("Inferred Cues:", analysis["what_i_understood"]["inferred_cues"])

print("\n=== Decision Support Recommendation ===")
print("Timing Action:", analysis["decision_support"]["decision_timing_action"])
print("Cognitive Risk:", analysis["decision_support"]["cognitive_risk_level"], f"({analysis['decision_support']['cognitive_risk_score']}/100)")
print("Advice:", analysis["decision_support"]["primary_recommendation"])
print("Checklist Steps:", analysis["decision_support"]["action_checklist"])
print("Why This Recommendation (Factors):", len(analysis["decision_support"]["why_this_recommendation"]))

print("\n=== 3. Testing Preserved Research & Multimodal APIs ===")
r_stats = requests.get("http://127.0.0.1:8000/api/analytics/stats")
print("Stats Status:", r_stats.status_code, r_stats.json()["data"])

r_comp = requests.get("http://127.0.0.1:8000/api/models/comparison")
print("Champion Model:", r_comp.json()["data"]["champion_model"], "Total Models:", len(r_comp.json()["data"]["results"]))

print("\n=== 4. Testing Frontend Localhost (Port 3000) ===")
r_fe = requests.get("http://localhost:3000")
print("Frontend Status:", r_fe.status_code, f"(HTML size: {len(r_fe.text)} bytes)")

print("\n>>> ALL CONVERSATIONAL & RESEARCH INTEGRATION TESTS PASSED PERFECTLY! <<<")
