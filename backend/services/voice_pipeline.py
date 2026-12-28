"""
Pipecat-Inspired Direct Bidirectional Voice Frame Pipeline.

Simple, natural Gemini-Live-style flow (NO rigid 4-5 question intake script):
  Client Audio (16kHz WAV)
    -> SpeechToTextProcessor (speech_recognition)
    -> DirectLiveVoiceEngine:
         * Chats naturally & freely on every turn (Gemini 2.5 Flash fast voice / local ML fallback)
         * Continuously analyzes emotion from how the user speaks (15-class NLP model)
         * Immediately delivers a tailored emotion-aware Decision + Dossier whenever
           the user asks for a decision/compares options OR taps "Get Decision"
    -> NeuralTTSProcessor (edge-tts studio voice, rate=+14%)
    -> VoiceResponseFrame (early text caption + live emotion + MP3 audio stream)
"""

from typing import Dict, Any, List, Optional, Tuple
from dataclasses import dataclass, field
import asyncio
import base64
import io
import os
import random
import re
import time
import speech_recognition as sr  # type: ignore

from backend.services.conversation_service import ConversationService


def _clean_text_for_speech(text: str) -> str:
    """Strips markdown syntax and caps length so neural TTS starts speaking fast."""
    if not text:
        return ""
    cleaned = re.sub(r"[*_`#>]+", "", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if len(cleaned) > 380:
        cut = cleaned[:380].rsplit(".", 1)[0]
        cleaned = (cut + ".") if len(cut) > 70 else cleaned[:380]
    return cleaned


@dataclass
class VoiceTurnFrame:
    """Input frame representing one finalized spoken utterance from the client."""
    text: str
    messages: List[Dict[str, str]] = field(default_factory=list)
    session_id: Optional[str] = None
    voice: Optional[str] = None
    enable_tts: bool = True
    force_analyze: bool = False


@dataclass
class VoiceResponseFrame:
    """Output frame emitted back over WebSocket to drive the live orb + audio playback."""
    session_id: str
    reply_text: str
    emotion_analysis: Optional[Dict[str, Any]]
    intent: str
    decision_detected: bool
    analysis: Optional[Dict[str, Any]]
    response_source: str
    llm_model: Optional[str]
    audio_base64: Optional[str] = None
    audio_mime: str = "audio/mpeg"
    tts_engine: str = "browser_fallback"
    latency_ms: int = 0
    interview_phase: str = "chatting"
    interview_step: int = 0
    interview_total: int = 0

    def to_payload(self) -> Dict[str, Any]:
        return {
            "type": "response",
            "session_id": self.session_id,
            "message": self.reply_text,
            "emotion_analysis": self.emotion_analysis,
            "intent": self.intent,
            "decision_detected": self.decision_detected,
            "analysis": self.analysis,
            "response_source": self.response_source,
            "llm_model": self.llm_model,
            "audio_base64": self.audio_base64,
            "audio_mime": self.audio_mime,
            "tts_engine": self.tts_engine,
            "latency_ms": self.latency_ms,
            "interview_phase": self.interview_phase,
            "interview_step": self.interview_step,
            "interview_total": self.interview_total,
        }


class InterviewSessionState:
    """Lightweight live voice session memory (free conversation, no fixed interview)."""

    def __init__(self):
        self.phase: str = "chatting"
        self.user_answers: List[str] = []
        self.ai_replies: List[str] = []
        self.last_greeting: str = ""
        self.last_emotion_analysis: Optional[Dict[str, Any]] = None
        self.turn_count: int = 0

    def reset(self):
        prev_greet = self.last_greeting
        self.phase = "chatting"
        self.user_answers = []
        self.ai_replies = []
        self.last_greeting = prev_greet
        self.last_emotion_analysis = None
        self.turn_count = 0


class SpeechToTextProcessor:
    """Backend STT stage turning browser-streamed 16kHz WAV audio into text."""

    def __init__(self):
        self.recognizer = sr.Recognizer()
        self.recognizer.energy_threshold = 170
        self.recognizer.dynamic_energy_threshold = True

    def transcribe_wav_bytes(self, wav_bytes: bytes, language: str = "en-IN") -> Optional[str]:
        if not wav_bytes or len(wav_bytes) < 900:
            return None
        try:
            with sr.AudioFile(io.BytesIO(wav_bytes)) as source:
                audio_data = self.recognizer.record(source)
        except Exception as exc:
            print(f"[SpeechToTextProcessor] Invalid WAV audio: {exc}")
            return None

        langs_to_try = [language]
        if language != "en-IN":
            langs_to_try.append("en-IN")
        for lang in langs_to_try:
            try:
                text = self.recognizer.recognize_google(audio_data, language=lang)
                if text and text.strip():
                    return text.strip()
            except sr.UnknownValueError:
                return None
            except Exception as exc:
                print(f"[SpeechToTextProcessor] STT error ({lang}): {exc}")
                continue
        return None


class NeuralTTSProcessor:
    """Streams studio neural voice audio via edge-tts (zero paid API keys required)."""

    AVAILABLE_VOICES = {
        "neerja": "en-IN-NeerjaNeural",
        "prabhat": "en-IN-PrabhatNeural",
        "swara": "hi-IN-SwaraNeural",
        "madhur": "hi-IN-MadhurNeural",
    }

    def __init__(self):
        self.default_voice = os.environ.get("VOICE_NAME", "en-IN-NeerjaNeural")
        self._edge_tts = None
        try:
            import edge_tts  # type: ignore
            self._edge_tts = edge_tts
        except ImportError:
            self._edge_tts = None

    @property
    def is_available(self) -> bool:
        return self._edge_tts is not None

    def resolve_voice(self, requested: Optional[str] = None) -> str:
        if not requested:
            return self.default_voice
        key = requested.strip().lower()
        return self.AVAILABLE_VOICES.get(key, requested if "Neural" in requested else self.default_voice)

    async def synthesize_bytes(self, text: str, voice: Optional[str] = None) -> Optional[bytes]:
        if not self._edge_tts:
            return None
        spoken = _clean_text_for_speech(text)
        if not spoken:
            return None
        voice_id = self.resolve_voice(voice)
        try:
            communicate = self._edge_tts.Communicate(spoken, voice=voice_id, rate="+14%")
            chunks = bytearray()
            async for chunk in communicate.stream():
                if chunk.get("type") == "audio":
                    chunks.extend(chunk["data"])
            return bytes(chunks) if chunks else None
        except Exception as exc:
            print(f"[NeuralTTSProcessor] Fallback to browser TTS ({exc})")
            return None


OPENING_GREETINGS_EN = [
    "Hey! I'm listening — batao kya chal raha hai aaj?",
    "Hi! Talk to me freely — how are you feeling right now?",
    "Hey yaar, main sun raha hoon. Kuch baat hai jo share karni hai?",
    "Hey! Whenever you're ready, just speak naturally.",
]

OPENING_GREETINGS_HI = [
    "Hey, main sun raha hoon — batao aaj kaisa lag raha hai?",
    "Haan bolo yaar, kya chal raha hai dimaag mein?",
    "Namaste! Khul kar baat karo — koi tension ya decision hai?",
]


def _asks_for_decision_now(text: str) -> bool:
    t = text.lower().strip()
    return bool(re.search(
        r"(decision|decide|kya\s+karu|kya\s+karun|what\s+should\s+i\s+do|best\s+option|best\s+choice|"
        r"help\s+me\s+choose|which\s+should\s+i|kaunsa\s+better|kaunsi\s+better|batao\s+kya\s+sahi|suggest\s+karo|"
        r"skip|seedha\s+decision|abhi\s+decision|my\s+emotion|emotion\s+batao|kaise\s+feel\s+kar\s+raha)",
        t,
    ))


class VoicePipelineService:
    """
    Clean, natural Voice-to-Voice pipeline:
      - No rigid 4-5 question interview script.
      - Live emotion recognition runs continuously as you chat.
      - Gives a clear, emotion-aware decision + Decision Dossier whenever requested
        (out loud or via the "Get Decision" button).
    """

    def __init__(self, conversation_service: Optional[ConversationService] = None):
        self.conversation_service = conversation_service or ConversationService()
        self.stt_processor = SpeechToTextProcessor()
        self.tts_processor = NeuralTTSProcessor()

    def get_status(self) -> Dict[str, Any]:
        return {
            "websocket_endpoint": "/ws/voice",
            "architecture": "pipecat_inspired_direct_voice_pipeline",
            "stt_engine": "backend_wav_stt (speech_recognition)",
            "tts_available": self.tts_processor.is_available,
            "tts_engine": "edge-tts (neural)" if self.tts_processor.is_available else "browser_speech_synthesis",
            "default_voice": self.tts_processor.default_voice,
            "voices": self.tts_processor.AVAILABLE_VOICES,
            "llm": self.conversation_service.get_llm_status(),
        }

    def get_opening_greeting(self, voice: Optional[str] = None, exclude: str = "") -> str:
        v = (voice or "").lower()
        pool = OPENING_GREETINGS_HI if v in ("swara", "madhur") else OPENING_GREETINGS_EN
        candidates = [g for g in pool if g != exclude] or pool
        return random.SystemRandom().choice(candidates)

    async def build_greeting_payload(
        self,
        voice: Optional[str] = None,
        interview: Optional[InterviewSessionState] = None,
    ) -> Dict[str, Any]:
        prev = interview.last_greeting if interview else ""
        text = self.get_opening_greeting(voice, exclude=prev)
        if interview:
            interview.last_greeting = text
            interview.ai_replies.append(text)
        audio_b64 = None
        tts_engine = "browser_fallback"
        if self.tts_processor.is_available:
            audio_bytes = await self.tts_processor.synthesize_bytes(text, voice=voice)
            if audio_bytes:
                audio_b64 = base64.b64encode(audio_bytes).decode("ascii")
                tts_engine = f"edge-tts:{self.tts_processor.resolve_voice(voice)}"
        return {
            "type": "greeting",
            "message": text,
            "audio_base64": audio_b64,
            "audio_mime": "audio/mpeg",
            "tts_engine": tts_engine,
            "interview_phase": "chatting",
            "interview_step": 0,
            "interview_total": 0,
        }

    async def transcribe_audio(self, wav_bytes: bytes, language: str = "en-IN") -> Optional[str]:
        return await asyncio.to_thread(self.stt_processor.transcribe_wav_bytes, wav_bytes, language)

    def _analyze_live_emotion(self, state: InterviewSessionState, latest_text: str) -> Dict[str, Any]:
        """
        Infers emotion continuously from the conversation tone.
        Uses the stronger signal between the latest utterance and accumulated history.
        """
        clf = self.conversation_service.text_classifier
        latest_pred = clf.predict(latest_text)
        combined_text = " ".join(state.user_answers).strip()
        full_pred = clf.predict(combined_text) if len(state.user_answers) > 1 else latest_pred

        # Prefer the latest turn if it carries strong emotional evidence, else accumulated context
        chosen = latest_pred if (latest_pred.get("has_evidence") and latest_pred.get("confidence", 0) >= 0.46) else (
            full_pred if full_pred.get("has_evidence") else latest_pred
        )
        emo_analysis = {
            "available": bool(chosen.get("has_evidence") and chosen.get("predicted_emotion")),
            "detected_emotion": chosen.get("predicted_emotion") or "Calm_Focused",
            "confidence": chosen.get("confidence", 0.5),
            "confidence_percentage": chosen.get("confidence_percentage", 50.0),
            "probabilities": chosen.get("probabilities", {}),
            "sorted_probabilities": chosen.get("sorted_probabilities", []),
            "key_cues": chosen.get("key_cues", []),
        }
        state.last_emotion_analysis = emo_analysis
        return emo_analysis

    def _build_emotion_and_decision(
        self,
        state: InterviewSessionState,
        history: List[Dict[str, str]],
        session_id: str,
        emo_analysis: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Synthesizes overall detected emotion + practical decision + full Decision Dossier."""
        combined_user_text = ". ".join(state.user_answers).strip()
        full_messages = [{"role": "user", "content": ans} for ans in state.user_answers] or [
            {"role": "user", "content": combined_user_text}
        ]
        context = self.conversation_service.parser.parse_conversation(
            full_messages,
            detected_emotion=emo_analysis["detected_emotion"],
            emotion_confidence=emo_analysis["confidence"],
        )
        if len(context.get("extracted_options") or []) < 2:
            for prev_ans in reversed(state.user_answers):
                found = self.conversation_service.parser._extract_options(prev_ans)
                if len(found) >= 2:
                    context["extracted_options"] = found
                    context["decision_statement"] = f"Choosing between {found[0]} vs {found[1]}"
                    break

        task_type = context["task_type"] or "General_Context"
        importance = context["decision_importance"] or "High"
        urgency = context["time_pressure_level"] or "Medium"
        work_hours = context["work_duration_hours"] or 4.0
        cog_load = 7.5 if importance in ("Critical", "High") or urgency in ("Immediate", "High") else 5.0

        decision_result = self.conversation_service.decision_engine.evaluate_decision(
            predicted_emotion=emo_analysis["detected_emotion"],
            emotion_confidence=emo_analysis["confidence"],
            emotion_probabilities=emo_analysis["probabilities"],
            task_type=task_type,
            decision_importance=importance,
            time_pressure_level=urgency,
            work_duration_hours=work_hours,
            cognitive_load_index=cog_load,
            user_goal=context["decision_statement"] or "Choose the clearest low-regret next step",
        )

        emo_label = (emo_analysis["detected_emotion"] or "Calm_Focused").replace("_", " ")
        conf = emo_analysis["confidence_percentage"]
        options = context.get("extracted_options") or []
        decision_stmt = context["decision_statement"] or (
            f"Choosing between {options[0]} vs {options[1]}"
            if len(options) >= 2
            else f"Best next step for your {task_type.replace('_', ' ').lower()} situation"
        )
        primary_rec = decision_result["primary_recommendation"]
        action_checklist = decision_result["action_checklist"]
        why_factors = list(decision_result["why_this_recommendation"])
        response_source = "local_engine"
        llm_model = None

        if len(options) >= 2:
            reply_text = (
                f"Tumhari baaton se lag raha hai tum **{emo_label}** feel kar rahe ho ({conf}%). "
                f"Tumhare **{options[0]}** vs **{options[1]}** dilemma par cognitive risk **{decision_result['cognitive_risk_level']} ({decision_result['cognitive_risk_score']}/100)** hai. "
                f"{primary_rec}"
            )
        else:
            reply_text = (
                f"Tumhari baaton se lag raha hai tum **{emo_label}** feel kar rahe ho ({conf}%). "
                f"Best timing: {decision_result['decision_timing_action']}. {primary_rec}"
            )

        # Optional live Gemini polish (fast voice mode)
        llm_out = self.conversation_service.llm_responder.generate_enhancement(
            messages=history,
            emotion_info=emo_analysis,
            parsed_context=context,
            decision_result=decision_result,
            fast_voice=True,
        )
        if llm_out:
            response_source = f"hybrid_llm:{llm_out.get('_provider', 'llm')}"
            llm_model = llm_out.get("_model")
            if llm_out.get("reply"):
                reply_text = llm_out["reply"]
            if llm_out.get("decision_statement"):
                decision_stmt = str(llm_out["decision_statement"])
            if llm_out.get("primary_recommendation"):
                primary_rec = str(llm_out["primary_recommendation"])
            if isinstance(llm_out.get("action_checklist"), list) and llm_out["action_checklist"]:
                action_checklist = [str(s) for s in llm_out["action_checklist"][:5]]
            if llm_out.get("reasoning_summary"):
                why_factors.append({
                    "factor": "Live Voice Synthesis",
                    "value": llm_out.get("_provider", "LLM").upper(),
                    "impact": str(llm_out["reasoning_summary"]),
                })

        analysis_payload = {
            "session_id": session_id,
            "response_source": response_source,
            "llm_model": llm_model,
            "has_emotional_evidence": True,
            "emotional_state": emo_analysis,
            "what_i_understood": {
                "decision": decision_stmt,
                "stated_facts": [f"Voice conversation turns analyzed: {len(state.user_answers)}"] + context["stated_facts"],
                "inferred_cues": context["inferred_cues"],
                "task_type": task_type.replace("_", " "),
                "decision_importance": importance,
                "time_pressure_level": urgency,
            },
            "decision_support": {
                "primary_recommendation": primary_rec,
                "decision_timing_action": decision_result["decision_timing_action"],
                "cognitive_risk_level": decision_result["cognitive_risk_level"],
                "cognitive_risk_score": decision_result["cognitive_risk_score"],
                "action_checklist": action_checklist,
                "why_this_recommendation": why_factors,
                "disclaimer": decision_result["disclaimer"],
            },
        }

        return {
            "session_id": session_id,
            "message": reply_text,
            "emotion_analysis": emo_analysis,
            "intent": "DECISION_SUPPORT",
            "decision_detected": True,
            "analysis": analysis_payload,
            "response_source": response_source,
            "llm_model": llm_model,
            "interview_phase": "decision_delivered",
            "interview_step": 0,
            "interview_total": 0,
        }

    def _process_live_turn(
        self,
        frame: VoiceTurnFrame,
        state: InterviewSessionState,
    ) -> Dict[str, Any]:
        """Handles a single natural voice turn: free chat + live emotion + on-demand decision."""
        text = frame.text.strip()
        history = list(frame.messages)
        if not history or history[-1].get("role") != "user" or history[-1].get("content") != text:
            history.append({"role": "user", "content": text})

        sid = frame.session_id or f"v-{int(time.time()) % 100000}"

        # Ignore synthetic button prompt text from polluting emotion corpus
        if not frame.force_analyze:
            state.user_answers.append(text)
            state.turn_count += 1

        emo_analysis = self._analyze_live_emotion(state, text)

        # User tapped "Get Decision" OR asked directly for a decision/emotion summary
        if frame.force_analyze or _asks_for_decision_now(text):
            state.phase = "decision_delivered"
            res = self._build_emotion_and_decision(state, history, sid, emo_analysis)
            state.ai_replies.append(res["message"])
            return res

        # Otherwise: direct, free, natural conversation (Gemini 2.5 Flash fast voice / local fallback)!
        chat_res = self.conversation_service.process_chat(history, sid, fast_voice=True)
        # Always surface our accumulated live emotion readout so the orb reflects how they talk
        final_emo = chat_res.get("emotion_analysis") or emo_analysis
        if not final_emo.get("available") and emo_analysis.get("available"):
            final_emo = emo_analysis
        state.last_emotion_analysis = final_emo

        reply_text = chat_res.get("message", "")
        state.ai_replies.append(reply_text)
        has_decision = bool(chat_res.get("analysis"))
        state.phase = "decision_delivered" if has_decision else "chatting"

        return {
            "session_id": sid,
            "message": reply_text,
            "emotion_analysis": final_emo,
            "intent": chat_res.get("intent", "EMOTIONAL_SUPPORT"),
            "decision_detected": has_decision,
            "analysis": chat_res.get("analysis"),
            "response_source": chat_res.get("response_source", "local_engine"),
            "llm_model": chat_res.get("llm_model"),
            "interview_phase": state.phase,
            "interview_step": state.turn_count,
            "interview_total": 0,
        }

    async def process_turn(
        self,
        frame: VoiceTurnFrame,
        interview: Optional[InterviewSessionState] = None,
        on_text_ready=None,
    ) -> VoiceResponseFrame:
        t0 = time.monotonic()
        active_state = interview or InterviewSessionState()

        result = await asyncio.to_thread(self._process_live_turn, frame, active_state)
        reply_text = result.get("message", "")

        # Push caption + live emotion immediately before neural TTS finishes encoding
        if on_text_ready and reply_text:
            try:
                await on_text_ready(
                    reply_text,
                    result.get("emotion_analysis"),
                    result.get("interview_phase", active_state.phase),
                    result.get("interview_step", active_state.turn_count),
                )
            except Exception:
                pass

        audio_b64 = None
        tts_engine = "browser_fallback"

        if frame.enable_tts and self.tts_processor.is_available and reply_text:
            audio_bytes = await self.tts_processor.synthesize_bytes(reply_text, voice=frame.voice)
            if audio_bytes:
                audio_b64 = base64.b64encode(audio_bytes).decode("ascii")
                tts_engine = f"edge-tts:{self.tts_processor.resolve_voice(frame.voice)}"

        latency_ms = int((time.monotonic() - t0) * 1000)

        return VoiceResponseFrame(
            session_id=result.get("session_id", ""),
            reply_text=reply_text,
            emotion_analysis=result.get("emotion_analysis"),
            intent=result.get("intent", "EMOTIONAL_SUPPORT"),
            decision_detected=bool(result.get("decision_detected")),
            analysis=result.get("analysis"),
            response_source=result.get("response_source", "local_engine"),
            llm_model=result.get("llm_model"),
            audio_base64=audio_b64,
            tts_engine=tts_engine,
            latency_ms=latency_ms,
            interview_phase=result.get("interview_phase", active_state.phase),
            interview_step=result.get("interview_step", active_state.turn_count),
            interview_total=0,
        )
