"""
Pydantic models for voice / speech processing
"""

from typing import Optional
from pydantic import BaseModel, Field


class TranscribeResponse(BaseModel):
    transcript:   str
    language:     str
    confidence:   Optional[float] = None
    session_id:   str


class TTSRequest(BaseModel):
    text:     str  = Field(..., min_length=1, max_length=1000)
    language: str  = Field(default="kn")
    speaker:  str  = Field(default="meera")


class TTSResponse(BaseModel):
    audio_base64: str
    content_type: str = "audio/wav"


class CategoryDetectResponse(BaseModel):
    category:    str
    confidence:  float
    all_scores:  dict[str, float]
