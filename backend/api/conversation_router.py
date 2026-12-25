"""
Conversation API Endpoints: Natural language chat, affective analysis, and decision support.
"""

from typing import Dict, Any, List, Optional
from fastapi import APIRouter, HTTPException, UploadFile, File
import io
import speech_recognition as sr
from pydantic import BaseModel

from backend.services.conversation_service import ConversationService

router = APIRouter(prefix="/api/conversation", tags=["Conversation"])
conv_service = ConversationService()


class MessageItem(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    messages: List[MessageItem]
    session_id: Optional[str] = None


@router.post("/chat")
def handle_conversation_chat(payload: ChatRequest):
    """
    Processes multi-turn user conversation.
    Returns either an intelligent follow-up question or synthesized decision support.
    """
    try:
        messages_dict = [{"role": m.role, "content": m.content} for m in payload.messages]
        result = conv_service.process_chat(
            messages=messages_dict,
            session_id=payload.session_id
        )
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze")
def force_conversation_analysis(payload: ChatRequest):
    """
    Explicitly forces affective and contextual decision analysis on current conversation transcript.
    """
    try:
        messages_dict = [{"role": m.role, "content": m.content} for m in payload.messages]
        result = conv_service.direct_analyze(
            messages=messages_dict,
            session_id=payload.session_id
        )
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/transcribe")
async def transcribe_audio_file(file: UploadFile = File(None)):
    """
    Transcribes audio to text using backend speech recognition with graceful fallback.
    """
    try:
        if file is not None:
            audio_bytes = await file.read()
            if len(audio_bytes) > 100:
                recognizer = sr.Recognizer()
                try:
                    with sr.AudioFile(io.BytesIO(audio_bytes)) as source:
                        audio_data = recognizer.record(source)
                        transcript = recognizer.recognize_google(audio_data)
                        if transcript:
                            return {"status": "success", "transcript": transcript}
                except Exception:
                    pass
    except Exception:
        pass

    return {
        "status": "success", 
        "transcript": ""
    }


@router.get("/status")
def get_conversation_engine_status():
    """Returns whether Hybrid LLM mode or local fallback mode is active (no secrets exposed)."""
    return {"status": "success", "data": conv_service.get_llm_status()}


@router.get("/history")
def get_conversation_logs(limit: int = 20):
    """Retrieves previous conversational session logs."""
    try:
        history = conv_service.get_conversation_history(limit=limit)
        return {"status": "success", "data": history}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
