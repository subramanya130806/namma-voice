"""
Voice router – transcription, TTS, category detection, greetings
"""

import uuid
import logging
import base64
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import Response

from services.sarvam import (
    transcribe_audio,
    text_to_speech,
    detect_category,
    greeting_text,
    confirmation_text,
)
from database import get_connection
from models.voice import TranscribeResponse, TTSRequest, TTSResponse, CategoryDetectResponse

router  = APIRouter()
logger  = logging.getLogger(__name__)

MAX_AUDIO_MB = 25


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe(
    audio:    UploadFile = File(..., description="WAV/MP3/WebM audio file"),
    language: str        = Form("kn", description="ISO 639-1 language code"),
):
    """Transcribe uploaded audio using Sarvam AI Saaras."""
    content_type = audio.content_type or ""
    if not any(t in content_type for t in ("audio", "octet-stream")):
        raise HTTPException(status_code=415, detail="Expected an audio file")

    audio_bytes = await audio.read()
    if len(audio_bytes) > MAX_AUDIO_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"Audio exceeds {MAX_AUDIO_MB} MB")

    try:
        result = await transcribe_audio(audio_bytes, language)
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        logger.exception("Transcription failed")
        raise HTTPException(status_code=502, detail=f"Transcription service error: {e}")

    session_id = str(uuid.uuid4())
    now        = datetime.now(timezone.utc).isoformat()

    conn = get_connection()
    try:
        conn.execute(
            "INSERT INTO voice_sessions (id, language, transcript, confidence, created_at) VALUES (?,?,?,?,?)",
            (session_id, language, result["transcript"], result.get("confidence"), now),
        )
        conn.commit()
    finally:
        conn.close()

    return TranscribeResponse(
        transcript=result["transcript"],
        language=language,
        confidence=result.get("confidence"),
        session_id=session_id,
    )


@router.post("/tts", response_model=TTSResponse)
async def tts(payload: TTSRequest):
    """Convert text to speech using Sarvam AI Bulbul."""
    try:
        wav_bytes = await text_to_speech(payload.text, payload.language, payload.speaker)
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        logger.exception("TTS failed")
        raise HTTPException(status_code=502, detail=f"TTS service error: {e}")

    return TTSResponse(audio_base64=base64.b64encode(wav_bytes).decode())


@router.get("/greeting")
async def greeting(language: str = "kn"):
    """Return greeting text and audio for the selected language."""
    text = greeting_text(language)
    try:
        wav_bytes = await text_to_speech(text, language)
        audio_b64 = base64.b64encode(wav_bytes).decode()
    except Exception:
        audio_b64 = None

    return {"text": text, "language": language, "audio_base64": audio_b64}


@router.get("/confirmation")
async def confirmation(language: str = "kn"):
    """Return confirmation message text and audio."""
    text = confirmation_text(language)
    try:
        wav_bytes = await text_to_speech(text, language)
        audio_b64 = base64.b64encode(wav_bytes).decode()
    except Exception:
        audio_b64 = None

    return {"text": text, "language": language, "audio_base64": audio_b64}


@router.post("/detect-category", response_model=CategoryDetectResponse)
async def detect(transcript: str = Form(...)):
    """Heuristic category detection from a transcript."""
    result = detect_category(transcript)
    return CategoryDetectResponse(**result)


@router.get("/languages")
async def supported_languages():
    return {
        "languages": [
            {"code": "kn", "name": "ಕನ್ನಡ",    "english": "Kannada"},
            {"code": "hi", "name": "हिन्दी",   "english": "Hindi"},
            {"code": "ta", "name": "தமிழ்",    "english": "Tamil"},
            {"code": "te", "name": "తెలుగు",   "english": "Telugu"},
            {"code": "ml", "name": "മലയാളം", "english": "Malayalam"},
            {"code": "en", "name": "English",   "english": "English"},
        ]
    }
