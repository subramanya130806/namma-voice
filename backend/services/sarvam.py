"""
Sarvam AI integration: Speech-to-Text, Text-to-Speech, category detection
"""

import os
import io
import base64
import json
import logging
import re
from typing import Optional

import httpx

logger = logging.getLogger(__name__)

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "")
SARVAM_BASE    = "https://api.sarvam.ai"

# Map ISO 639-1 → Sarvam language codes
LANG_MAP = {
    "kn": "kn-IN",
    "hi": "hi-IN",
    "ta": "ta-IN",
    "te": "te-IN",
    "ml": "ml-IN",
    "en": "en-IN",
}

# ---------------------------------------------------------------------------
# Category keyword sets (multilingual)
# ---------------------------------------------------------------------------
CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "pothole": [
        "pothole", "hole", "pit", "road hole",
        "ಗುಂಡಿ", "ರಸ್ತೆ ಗುಂಡಿ", "गड्ढा", "குழி", "గుంత", "കുഴി",
    ],
    "garbage": [
        "garbage", "trash", "waste", "litter", "dump", "filth",
        "ಕಸ", "ಕೊಳಕು", "कचरा", "குப்பை", "చెత్త", "മാലിന്യം",
    ],
    "water_leakage": [
        "water leak", "pipe leak", "leaking pipe", "water waste",
        "ನೀರು ಸೋರಿಕೆ", "पाइप लीक", "தண்ணீர் கசிவு", "నీటి లీకేజ్", "വെള്ളം ചോർ",
    ],
    "drainage": [
        "drain", "drainage", "sewage", "blocked drain", "overflow",
        "ಚರಂಡಿ", "नाला", "சாக்கடை", "కాలువ", "ഓടം",
    ],
    "streetlight": [
        "streetlight", "street light", "lamp", "light", "dark road",
        "ಬೀದಿ ದೀಪ", "स्ट्रीट लाइट", "தெரு விளக்கு", "వీధి దీపం", "തെരുവ് വിളക്ക്",
    ],
    "road_damage": [
        "road damage", "broken road", "road crack", "damaged road",
        "ರಸ್ತೆ ಹಾನಿ", "सड़क क्षति", "சாலை சேதம்", "రోడ్డు నష్టం",
    ],
    "encroachment": [
        "encroachment", "illegal construction", "blocking road",
        "ಅತಿಕ್ರಮಣ", "अतिक्रमण", "ஆக்கிரமிப்பு",
    ],
}


def _headers() -> dict:
    return {"API-Subscription-Key": SARVAM_API_KEY, "Accept": "application/json"}


async def transcribe_audio(audio_bytes: bytes, language: str = "kn") -> dict:
    """
    Call Sarvam AI Saaras (batch ASR) to transcribe audio bytes.
    Returns dict with keys: transcript, language, confidence
    """
    if not SARVAM_API_KEY:
        raise ValueError("SARVAM_API_KEY is not configured")

    sarvam_lang = LANG_MAP.get(language, "kn-IN")

    files = {
        "file": ("audio.wav", io.BytesIO(audio_bytes), "audio/wav"),
    }
    data = {
        "language_code": sarvam_lang,
        "model":         "saaras:v2",
        "with_timestamps": "false",
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(
            f"{SARVAM_BASE}/speech-to-text",
            headers=_headers(),
            files=files,
            data=data,
        )
        resp.raise_for_status()
        body = resp.json()

    transcript = body.get("transcript", "")
    return {
        "transcript": transcript,
        "language":   language,
        "confidence": body.get("confidence", None),
    }


async def text_to_speech(text: str, language: str = "kn", speaker: str = "meera") -> bytes:
    """
    Call Sarvam AI TTS and return raw WAV bytes.
    """
    if not SARVAM_API_KEY:
        raise ValueError("SARVAM_API_KEY is not configured")

    sarvam_lang = LANG_MAP.get(language, "kn-IN")

    payload = {
        "inputs":         [text],
        "target_language_code": sarvam_lang,
        "speaker":        speaker,
        "pitch":          0,
        "pace":           1.0,
        "loudness":       1.5,
        "speech_sample_rate": 8000,
        "enable_preprocessing": True,
        "model":          "bulbul:v1",
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(
            f"{SARVAM_BASE}/text-to-speech",
            headers={**_headers(), "Content-Type": "application/json"},
            json=payload,
        )
        resp.raise_for_status()
        body = resp.json()

    # Sarvam returns base64-encoded audio in audios[0]
    audio_b64 = body["audios"][0]
    return base64.b64decode(audio_b64)


def detect_category(transcript: str) -> dict:
    """
    Heuristic category detection from transcript text.
    Returns {category, confidence, all_scores}.
    """
    text_lower = transcript.lower()
    scores: dict[str, float] = {cat: 0.0 for cat in CATEGORY_KEYWORDS}

    for cat, keywords in CATEGORY_KEYWORDS.items():
        for kw in keywords:
            if kw.lower() in text_lower:
                scores[cat] += 1.0

    best_cat  = max(scores, key=lambda k: scores[k])
    best_score = scores[best_cat]

    if best_score == 0:
        best_cat   = "other"
        confidence = 0.3
    else:
        total      = sum(scores.values()) or 1
        confidence = round(best_score / total, 3)

    return {
        "category":   best_cat,
        "confidence": confidence,
        "all_scores": scores,
    }


def greeting_text(language: str) -> str:
    greetings = {
        "kn": "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಪ್ರದೇಶದ ಸಮಸ್ಯೆಯನ್ನು ತಿಳಿಸಲು ಮಾತನಾಡಿ.",
        "hi": "नमस्ते! अपनी स्थानीय समस्या बताने के लिए बोलें।",
        "ta": "வணக்கம்! உங்கள் பகுதியின் பிரச்சனையைப் பற்றி பேசுங்கள்.",
        "te": "నమస్కారం! మీ ప్రాంతంలోని సమస్యను చెప్పండి.",
        "ml": "നമസ്കാരം! നിങ്ങളുടെ പ്രദേശത്തെ പ്രശ്നം പറയൂ.",
        "en": "Hello! Please speak about the problem in your area.",
    }
    return greetings.get(language, greetings["en"])


def confirmation_text(language: str) -> str:
    confirmations = {
        "kn": "ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ದಾಖಲಿಸಲಾಗಿದೆ. ಧನ್ಯವಾದಗಳು!",
        "hi": "आपकी समस्या सफलतापूर्वक दर्ज हो गई है। धन्यवाद!",
        "ta": "உங்கள் பிரச்சனை வெற்றிகரமாக பதிவு செய்யப்பட்டது. நன்றி!",
        "te": "మీ సమస్య విజయవంతంగా నమోదు చేయబడింది. ధన్యవాదాలు!",
        "ml": "നിങ്ങളുടെ പ്രശ്നം വിജയകരമായി രേഖപ്പെടുത്തി. നന്ദി!",
        "en": "Your report has been successfully submitted. Thank you!",
    }
    return confirmations.get(language, confirmations["en"])
