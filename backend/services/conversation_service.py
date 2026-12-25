"""
Conversational Affective Intelligence Service.
Coordinates natural language conversation, independent affective text classification,
context extraction, and decision support synthesis.
"""

from typing import Dict, Any, List, Optional
import uuid

from src.models.text_emotion_classifier import TextEmotionClassifier
from src.conversation.parser import ConversationParser
from src.conversation.llm_responder import HybridLLMResponder
from src.decision_support.engine import DecisionSupportEngine
from backend.database import insert_conversation, get_recent_conversations


class ConversationService:
    """
    Orchestrates the conversation-first decision support pipeline with
    independent emotion recognition, conditional decision support,
    and optional Hybrid LLM enhancement with automatic local fallback.
    """

    def __init__(self):
        self.text_classifier = TextEmotionClassifier()
        self.parser = ConversationParser()
        self.decision_engine = DecisionSupportEngine()
        self.llm_responder = HybridLLMResponder()

    def get_llm_status(self) -> Dict[str, Any]:
        return self.llm_responder.get_status()

    def process_chat(
        self,
        messages: List[Dict[str, str]],
        session_id: Optional[str] = None,
        fast_voice: bool = False,
    ) -> Dict[str, Any]:
        """
        Processes multi-turn conversation messages, extracting context and deciding
        whether to have natural conversation, ask clarifying questions, or synthesize decision support.
        Emotion recognition operates independently of decision support.
        """
        sid = session_id or str(uuid.uuid4())[:8]

        # 1. Independent Emotion Classification on aggregated user text
        user_texts = [m["content"] for m in messages if m.get("role") == "user"]
        aggregated_text = " ".join(user_texts)
        last_user_text = user_texts[-1] if user_texts else ""
        
        # Predict on latest utterance or aggregated text
        emotion_result = self.text_classifier.predict(last_user_text if len(last_user_text) > 2 else aggregated_text)
        
        emotion_analysis = None
        if emotion_result["has_evidence"] and emotion_result["predicted_emotion"]:
            emotion_analysis = {
                "available": True,
                "detected_emotion": emotion_result["predicted_emotion"],
                "confidence": emotion_result["confidence"],
                "confidence_percentage": emotion_result["confidence_percentage"],
                "probabilities": emotion_result["probabilities"],
                "sorted_probabilities": emotion_result["sorted_probabilities"],
                "key_cues": emotion_result["key_cues"]
            }

        # 2. Parse conversation history for intent, context & decision readiness (informed by neural emotion)
        detected_emo = emotion_analysis["detected_emotion"] if emotion_analysis else None
        emo_conf = emotion_analysis["confidence"] if emotion_analysis else 0.0
        context = self.parser.parse_conversation(
            messages,
            detected_emotion=detected_emo,
            emotion_confidence=emo_conf
        )

        # 3. Check if ready for decision support analysis
        if not context["is_ready_for_analysis"]:
            ai_message = context["natural_reply"]
            response_source = "local_engine"
            llm_model = None

            llm_out = self.llm_responder.generate_enhancement(
                messages=messages,
                emotion_info=emotion_analysis,
                parsed_context=context,
                decision_result=None,
                fast_voice=fast_voice,
            )
            if llm_out and llm_out.get("reply"):
                ai_message = llm_out["reply"]
                response_source = f"hybrid_llm:{llm_out.get('_provider', 'llm')}"
                llm_model = llm_out.get("_model")
            else:
                llm_model = None

            # Log ongoing conversation turn to SQLite
            try:
                insert_conversation(
                    session_id=sid,
                    messages=messages + [{"role": "assistant", "content": ai_message}],
                    detected_emotion=emotion_analysis["detected_emotion"] if emotion_analysis else None,
                    confidence=emotion_analysis["confidence"] if emotion_analysis else None,
                    extracted_context=context,
                    recommendation=None
                )
            except Exception as e:
                print(f"Error logging conversation turn: {e}")

            return {
                "session_id": sid,
                "status": "conversing",
                "intent": context["intent"],
                "response_source": response_source,
                "llm_model": llm_model,
                "message": ai_message,
                "emotion_analysis": emotion_analysis,
                "decision_detected": context["has_decision"],
                "decision_support": None,
                "analysis": None
            }

        # 4. Context & Decision are READY -> Synthesize Decision Support
        predicted_emotion = (
            emotion_analysis["detected_emotion"] if emotion_analysis else "Calm_Focused"
        )
        confidence = (
            emotion_analysis["confidence"] if emotion_analysis else 0.50
        )
        probabilities = emotion_result["probabilities"]

        task_type = context["task_type"] or "Strategic_Planning"
        importance = context["decision_importance"] or "Medium"
        urgency = context["time_pressure_level"] or "Medium"
        work_hours = context["work_duration_hours"] or 3.0
        cognitive_load = 6.0 if importance in ["Critical", "High"] or urgency in ["Immediate", "High"] else 4.0

        decision_result = self.decision_engine.evaluate_decision(
            predicted_emotion=predicted_emotion,
            emotion_confidence=confidence,
            emotion_probabilities=probabilities,
            task_type=task_type,
            decision_importance=importance,
            time_pressure_level=urgency,
            work_duration_hours=work_hours,
            cognitive_load_index=cognitive_load,
            user_goal=context["user_goal"]
        )

        options_list = context.get("extracted_options") or []
        decision_stmt = context["decision_statement"] or "Resolving stated decision dilemma"
        primary_rec = decision_result["primary_recommendation"]
        action_checklist = decision_result["action_checklist"]
        why_factors = list(decision_result["why_this_recommendation"])
        response_source = "local_engine"
        llm_model = None

        if len(options_list) >= 2:
            ai_intro = (
                f"I hear you're weighing **{options_list[0]}** vs **{options_list[1]}** "
                f"(detected state: {predicted_emotion.replace('_', ' ')}). "
                f"Cognitive risk is {decision_result['cognitive_risk_level']} ({decision_result['cognitive_risk_score']}/100) — "
                f"I've opened your Decision Dossier below with the recommended timing and action plan."
            )
        else:
            ai_intro = (
                f"I've analyzed your {task_type.replace('_', ' ').lower()} dilemma under "
                f"{predicted_emotion.replace('_', ' ')} (risk: {decision_result['cognitive_risk_level']}, "
                f"{decision_result['cognitive_risk_score']}/100). Open the Decision Dossier below for the timing action and checklist."
            )

        # Optional Hybrid LLM enhancement (never overrides ML emotion or risk score)
        llm_out = self.llm_responder.generate_enhancement(
            messages=messages,
            emotion_info=emotion_analysis,
            parsed_context=context,
            decision_result=decision_result,
            fast_voice=fast_voice,
        )
        if llm_out:
            response_source = f"hybrid_llm:{llm_out.get('_provider', 'llm')}"
            llm_model = llm_out.get("_model")
            if llm_out.get("reply"):
                ai_intro = llm_out["reply"]
            if llm_out.get("decision_statement"):
                decision_stmt = str(llm_out["decision_statement"])
            if llm_out.get("primary_recommendation"):
                primary_rec = str(llm_out["primary_recommendation"])
            if isinstance(llm_out.get("action_checklist"), list) and llm_out["action_checklist"]:
                action_checklist = [str(s) for s in llm_out["action_checklist"][:6]]
            if llm_out.get("reasoning_summary"):
                why_factors.append({
                    "factor": "Contextual Option Analysis (Hybrid LLM)",
                    "value": llm_out.get("_provider", "LLM").upper(),
                    "impact": str(llm_out["reasoning_summary"]),
                })

        analysis_payload = {
            "session_id": sid,
            "response_source": response_source,
            "llm_model": llm_model,
            "has_emotional_evidence": emotion_result["has_evidence"],
            "emotional_state": emotion_analysis or {
                "available": False,
                "detected_emotion": predicted_emotion,
                "confidence": confidence,
                "confidence_percentage": round(confidence * 100, 1),
                "probabilities": probabilities,
                "sorted_probabilities": emotion_result["sorted_probabilities"],
                "key_cues": emotion_result["key_cues"]
            },
            "what_i_understood": {
                "decision": decision_stmt,
                "stated_facts": context["stated_facts"],
                "inferred_cues": context["inferred_cues"],
                "task_type": task_type.replace('_', ' '),
                "decision_importance": importance,
                "time_pressure_level": urgency
            },
            "decision_support": {
                "primary_recommendation": primary_rec,
                "decision_timing_action": decision_result["decision_timing_action"],
                "cognitive_risk_level": decision_result["cognitive_risk_level"],
                "cognitive_risk_score": decision_result["cognitive_risk_score"],
                "action_checklist": action_checklist,
                "why_this_recommendation": why_factors,
                "disclaimer": decision_result["disclaimer"]
            },
            "follow_up_prompt": "Would you like help turning this recommendation into a structured action plan?"
        }

        # Log completed decision session into SQLite
        try:
            insert_conversation(
                session_id=sid,
                messages=messages + [{"role": "assistant", "content": ai_intro}],
                detected_emotion=predicted_emotion,
                confidence=confidence,
                extracted_context=context,
                recommendation=analysis_payload
            )
        except Exception as e:
            print(f"Error logging completed conversation: {e}")

        return {
            "session_id": sid,
            "status": "ready_for_analysis",
            "intent": context["intent"],
            "response_source": response_source,
            "llm_model": llm_model,
            "message": ai_intro,
            "emotion_analysis": emotion_analysis,
            "decision_detected": True,
            "analysis": analysis_payload
        }

    def direct_analyze(
        self,
        messages: List[Dict[str, str]],
        session_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """Forces immediate decision analysis on conversation transcript."""
        sid = session_id or str(uuid.uuid4())[:8]
        context = self.parser.parse_conversation(messages)
        user_texts = [m["content"] for m in messages if m.get("role") == "user"]
        aggregated_text = " ".join(user_texts)

        emotion_result = self.text_classifier.predict(aggregated_text)
        predicted_emotion = emotion_result["predicted_emotion"] or "Calm_Focused"
        confidence = emotion_result["confidence"] if emotion_result["has_evidence"] else 0.50
        probabilities = emotion_result["probabilities"]

        task_type = context["task_type"] or "Strategic_Planning"
        importance = context["decision_importance"] or "Medium"
        urgency = context["time_pressure_level"] or "Medium"
        work_hours = context["work_duration_hours"] or 3.0
        cognitive_load = 6.0 if importance in ["Critical", "High"] or urgency in ["Immediate", "High"] else 4.0

        decision_result = self.decision_engine.evaluate_decision(
            predicted_emotion=predicted_emotion,
            emotion_confidence=confidence,
            emotion_probabilities=probabilities,
            task_type=task_type,
            decision_importance=importance,
            time_pressure_level=urgency,
            work_duration_hours=work_hours,
            cognitive_load_index=cognitive_load,
            user_goal=context["user_goal"]
        )

        return {
            "session_id": sid,
            "status": "ready_for_analysis",
            "message": "Analysis completed from conversation transcript.",
            "emotion_analysis": {
                "available": emotion_result["has_evidence"],
                "detected_emotion": predicted_emotion,
                "confidence": confidence,
                "confidence_percentage": round(confidence * 100, 1)
            },
            "decision_detected": True,
            "analysis": {
                "session_id": sid,
                "has_emotional_evidence": emotion_result["has_evidence"],
                "emotional_state": {
                    "detected_emotion": predicted_emotion,
                    "confidence": confidence,
                    "confidence_percentage": round(confidence * 100, 1) if emotion_result["has_evidence"] else 50.0,
                    "probabilities": probabilities,
                    "sorted_probabilities": emotion_result["sorted_probabilities"],
                    "key_cues": emotion_result["key_cues"]
                },
                "what_i_understood": {
                    "decision": context["decision_statement"] or "Resolving stated decision dilemma",
                    "stated_facts": context["stated_facts"],
                    "inferred_cues": context["inferred_cues"],
                    "task_type": task_type.replace('_', ' '),
                    "decision_importance": importance,
                    "time_pressure_level": urgency
                },
                "decision_support": {
                    "primary_recommendation": decision_result["primary_recommendation"],
                    "decision_timing_action": decision_result["decision_timing_action"],
                    "cognitive_risk_level": decision_result["cognitive_risk_level"],
                    "cognitive_risk_score": decision_result["cognitive_risk_score"],
                    "action_checklist": decision_result["action_checklist"],
                    "why_this_recommendation": decision_result["why_this_recommendation"],
                    "disclaimer": decision_result["disclaimer"]
                },
                "follow_up_prompt": "Would you like help turning this recommendation into a structured action plan?"
            }
        }

    def get_conversation_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        return get_recent_conversations(limit=limit)
