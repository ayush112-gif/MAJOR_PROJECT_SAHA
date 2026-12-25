"""
Real-Time Voice-to-Voice WebSocket & Neural TTS Router (Guided Interview Mode).

Endpoints:
  - WS   /ws/voice         : Bidirectional voice frame streaming with opening greeting + 4-5 question flow
  - GET  /api/voice/status : Voice pipeline & neural TTS capabilities
  - POST /api/voice/tts    : Standalone neural speech synthesis (audio/mpeg)
"""

from typing import Optional
import base64
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

from backend.services.voice_pipeline import (
    VoicePipelineService,
    VoiceTurnFrame,
    InterviewSessionState,
)

router = APIRouter(tags=["Voice"])
voice_service = VoicePipelineService()


class TTSRequest(BaseModel):
    text: str
    voice: Optional[str] = None


@router.get("/api/voice/status")
def get_voice_status():
    """Returns real-time voice pipeline readiness and available neural voices."""
    return {"status": "success", "data": voice_service.get_status()}


@router.post("/api/voice/tts")
async def synthesize_speech(payload: TTSRequest):
    """Generates studio-quality MP3 speech using edge-tts."""
    audio_bytes = await voice_service.tts_processor.synthesize_bytes(
        payload.text, voice=payload.voice
    )
    if not audio_bytes:
        raise HTTPException(
            status_code=503,
            detail="Neural TTS unavailable right now; use browser speechSynthesis fallback.",
        )
    return Response(content=audio_bytes, media_type="audio/mpeg")


@router.websocket("/ws/voice")
async def voice_websocket_endpoint(websocket: WebSocket):
    """
    Bidirectional WebSocket running the human-like Guided Affective Interview:
      Server on connect -> {"type": "ready"} then {"type": "greeting", "message": "...", "audio_base64": "..."}
      Client -> {"type": "audio_turn" | "user_turn", ...}
      Client -> {"type": "restart_interview"}
      Client -> {"type": "skip_to_decision"}
    """
    await websocket.accept()
    active_session_id: Optional[str] = None
    active_voice: Optional[str] = None
    interview = InterviewSessionState()

    await websocket.send_json({
        "type": "ready",
        "status": voice_service.get_status(),
    })

    # Speak first immediately like a real human picking up a call!
    try:
        greeting_payload = await voice_service.build_greeting_payload(voice=active_voice, interview=interview)
        await websocket.send_json(greeting_payload)
    except Exception:
        pass

    async def _send_early_reply(text, emo, phase, step):
        await websocket.send_json({
            "type": "reply_text",
            "message": text,
            "emotion_analysis": emo,
            "interview_phase": phase,
            "interview_step": step,
        })

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json({"type": "error", "detail": "Invalid JSON frame."})
                continue

            msg_type = msg.get("type")

            if msg_type == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            if msg_type == "set_voice":
                active_voice = msg.get("voice")
                await websocket.send_json({
                    "type": "voice_updated",
                    "voice": voice_service.tts_processor.resolve_voice(active_voice),
                })
                continue

            if msg_type == "restart_interview":
                interview.reset()
                greeting_payload = await voice_service.build_greeting_payload(voice=active_voice, interview=interview)
                await websocket.send_json(greeting_payload)
                continue

            if msg_type == "interrupt":
                await websocket.send_json({"type": "interrupted"})
                continue

            if msg_type == "skip_to_decision":
                if not interview.user_answers:
                    await websocket.send_json({
                        "type": "reply_text",
                        "message": "Pehle ek line mein batao kya hua hai, phir main poora analyse karke best decision deta hoon.",
                        "interview_phase": "opening",
                        "interview_step": 0,
                    })
                    continue
                await websocket.send_json({"type": "state", "state": "thinking"})
                frame = VoiceTurnFrame(
                    text="Please analyze everything and give me the best decision now.",
                    messages=msg.get("messages") or [],
                    session_id=msg.get("session_id") or active_session_id,
                    voice=msg.get("voice") or active_voice,
                    enable_tts=bool(msg.get("enable_tts", True)),
                    force_analyze=True,
                )
                response_frame = await voice_service.process_turn(
                    frame, interview=interview, on_text_ready=_send_early_reply
                )
                active_session_id = response_frame.session_id
                await websocket.send_json(response_frame.to_payload())
                continue

            if msg_type == "audio_turn":
                b64_audio = msg.get("audio_base64") or ""
                if not b64_audio:
                    continue

                await websocket.send_json({"type": "state", "state": "transcribing"})

                try:
                    wav_bytes = base64.b64decode(b64_audio)
                except Exception:
                    await websocket.send_json({"type": "error", "detail": "Corrupt audio frame."})
                    continue

                lang = msg.get("language") or ("hi-IN" if (msg.get("voice") or active_voice) in ("swara", "madhur") else "en-IN")
                transcript = await voice_service.transcribe_audio(wav_bytes, language=lang)

                if not transcript:
                    await websocket.send_json({"type": "no_speech"})
                    continue

                await websocket.send_json({"type": "transcript", "text": transcript})
                await websocket.send_json({"type": "state", "state": "thinking"})

                frame = VoiceTurnFrame(
                    text=transcript,
                    messages=msg.get("messages") or [],
                    session_id=msg.get("session_id") or active_session_id,
                    voice=msg.get("voice") or active_voice,
                    enable_tts=bool(msg.get("enable_tts", True)),
                )
                response_frame = await voice_service.process_turn(
                    frame, interview=interview, on_text_ready=_send_early_reply
                )
                active_session_id = response_frame.session_id
                await websocket.send_json(response_frame.to_payload())
                continue

            if msg_type == "user_turn":
                user_text = (msg.get("text") or "").strip()
                if not user_text:
                    continue

                await websocket.send_json({"type": "state", "state": "thinking"})

                frame = VoiceTurnFrame(
                    text=user_text,
                    messages=msg.get("messages") or [],
                    session_id=msg.get("session_id") or active_session_id,
                    voice=msg.get("voice") or active_voice,
                    enable_tts=bool(msg.get("enable_tts", True)),
                )
                response_frame = await voice_service.process_turn(
                    frame, interview=interview, on_text_ready=_send_early_reply
                )
                active_session_id = response_frame.session_id
                await websocket.send_json(response_frame.to_payload())
                continue

            await websocket.send_json({"type": "error", "detail": f"Unknown frame type: {msg_type}"})

    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({"type": "error", "detail": str(exc)})
        except Exception:
            pass
