"""
Unit and integration tests for Conversation Intelligence, Intent Detection,
Context Extraction, and Conversational Decision-Support API.
"""

import pytest
from fastapi.testclient import TestClient
from src.models.text_emotion_classifier import TextEmotionClassifier
from src.conversation.parser import ConversationParser
from backend.services.conversation_service import ConversationService
from backend.main import app

client = TestClient(app)


def test_text_emotion_classifier():
    classifier = TextEmotionClassifier()
    
    # 1. Stress test in English
    res_stress = classifier.predict("I have an important exam tomorrow and I'm really stressed and panicking.")
    assert res_stress["predicted_emotion"] == "High_Stress"
    assert res_stress["confidence"] > 0.50

    # 2. Stress test in Hinglish
    res_hinglish_stress = classifier.predict("Mujhe bohot tension ho rahi hai kal exam hai.")
    assert res_hinglish_stress["predicted_emotion"] == "High_Stress"
    assert res_hinglish_stress["confidence"] > 0.45

    # 3. Burnout test in English
    res_burnout = classifier.predict("I've been coding for 10 hours straight and my brain is completely fried and exhausted.")
    assert res_burnout["predicted_emotion"] == "Fatigued_Burnout"
    assert res_burnout["confidence"] > 0.50

    # 4. Burnout test in Hinglish
    res_hinglish_burnout = classifier.predict("8 ghante se coding kar raha hu aur bohot thak gaya hu.")
    assert res_hinglish_burnout["predicted_emotion"] == "Fatigued_Burnout"
    assert res_hinglish_burnout["confidence"] > 0.45

    # 5. Joy / Enthusiasm test
    res_joy = classifier.predict("I am so excited and happy! We successfully completed the project!")
    assert res_joy["predicted_emotion"] == "Enthusiastic_Joyful"

    # 6. Anger / Frustration test
    res_anger = classifier.predict("I am extremely angry and furious because my work was ignored.")
    assert res_anger["predicted_emotion"] == "Frustrated_Angry"

    # 7. Sad / Demotivated test
    res_sad = classifier.predict("Bohot udaas hu aur demotivated feel ho raha hai rejection ke baad.")
    assert res_sad["predicted_emotion"] == "Sad_Demotivated"

    # 8. Overwhelmed / Chaos test
    res_chaos = classifier.predict("Subah se 10 kaam ek sath aa gaye hain, bohot overwhelmed aur chaos hai.")
    assert res_chaos["predicted_emotion"] == "Overwhelmed_Chaos"

    # 9. Hopeful / Confident test
    res_hope = classifier.predict("Mujhe poora bharosa hai aur confidence hai kal ka exam phod dunga.")
    assert res_hope["predicted_emotion"] == "Hopeful_Confident"

    # 10. Guilty / Regretful test
    res_guilt = classifier.predict("Kaash maine wo galti na ki hoti, bohot pachtawa aur guilt ho raha hai.")
    assert res_guilt["predicted_emotion"] == "Guilty_Regretful"

    # 11. Bored / Unmotivated test
    res_bored = classifier.predict("Bohot bore ho raha hu kuch karne ka man nahi kar raha aalas aa raha hai.")
    assert res_bored["predicted_emotion"] == "Bored_Unmotivated"

    # 12. Lonely / Isolated test
    res_lonely = classifier.predict("Bohot akela feel ho raha hai, koi sath dene wala nahi hai lonely hu.")
    assert res_lonely["predicted_emotion"] == "Lonely_Isolated"

    # 13. Jealous / Insecure test
    res_jealous = classifier.predict("Insecurity aur jalan feel ho rahi hai ki wo aage nikal gaya.")
    assert res_jealous["predicted_emotion"] == "Jealous_Insecure"

    # 14. Relieved / Grateful test
    res_relieved = classifier.predict("Chain ki saans aayi, bacha liya bhagwan ne, bohot sukoon aur relief mila.")
    assert res_relieved["predicted_emotion"] == "Relieved_Grateful"

    # 15. Curious / Experimental test
    res_curious = classifier.predict("Kuch naya try karne ka man kar raha hai, bohot curious aur creative hu.")
    assert res_curious["predicted_emotion"] == "Curious_Experimental"


def test_conversation_parser_casual_chat():
    parser = ConversationParser()
    messages = [{"role": "user", "content": "I am hungry and bored."}]
    parsed = parser.parse_conversation(messages)
    
    assert parsed["has_decision"] is False
    assert parsed["is_ready_for_analysis"] is False
    assert parsed["intent"] in ["EMOTIONAL_SUPPORT", "ACTION_GUIDANCE", "INFORMATION_SEEKING"]


def test_conversation_parser_fast_path_decision():
    parser = ConversationParser()
    messages = [
        {"role": "user", "content": "Kal mera exam hai aur 40% syllabus bacha hai. Samajh nahi aa raha ki raat bhar padhu ya so jau."}
    ]
    parsed = parser.parse_conversation(messages)
    
    assert parsed["has_decision"] is True
    assert parsed["is_ready_for_analysis"] is True
    assert parsed["task_type"] == "Exam_Assessment"


def test_conversation_service_casual_vs_decision():
    service = ConversationService()
    
    # Test casual input -> Conversing status
    res_casual = service.process_chat([{"role": "user", "content": "Hello!"}])
    assert res_casual["status"] == "conversing"
    assert res_casual["analysis"] is None

    # Test 1-turn fast-path decision -> Generates analysis immediately
    res_decision = service.process_chat([
        {"role": "user", "content": "Kal mera exam hai aur 40% syllabus bacha hai. Samajh nahi aa raha ki raat bhar padhu ya so jau."}
    ])
    assert res_decision["status"] == "ready_for_analysis"
    assert res_decision["analysis"] is not None
    assert "primary_recommendation" in res_decision["analysis"]["decision_support"]
    assert "decision_timing_action" in res_decision["analysis"]["decision_support"]
    assert res_decision["analysis"]["emotional_state"]["detected_emotion"] in ["High_Stress", "Anxious_Uncertain", "Fatigued_Burnout", "Calm_Focused"]


def test_conversation_api_endpoints():
    # Test POST /api/conversation/chat with casual talk
    payload_casual = {"messages": [{"role": "user", "content": "Hello, how are you?"}]}
    res1 = client.post("/api/conversation/chat", json=payload_casual)
    assert res1.status_code == 200
    assert res1.json()["data"]["status"] == "conversing"
    assert res1.json()["data"]["analysis"] is None

    # Test POST /api/conversation/chat with fast-path decision
    payload_decision = {"messages": [{"role": "user", "content": "I've been working for 8 hours straight and feel completely burned out. Should I push through or take a break?"}]}
    res2 = client.post("/api/conversation/chat", json=payload_decision)
    assert res2.status_code == 200
    assert res2.json()["data"]["status"] == "ready_for_analysis"
    assert res2.json()["data"]["analysis"] is not None

    # Test GET /api/conversation/history
    res_hist = client.get("/api/conversation/history")
    assert res_hist.status_code == 200
    assert res_hist.json()["status"] == "success"
