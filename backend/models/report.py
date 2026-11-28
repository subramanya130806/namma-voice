"""
Pydantic models for civic reports
"""

from typing import Optional, Literal
from datetime import datetime
from pydantic import BaseModel, Field, validator


CATEGORIES = Literal[
    "pothole",
    "garbage",
    "water_leakage",
    "drainage",
    "streetlight",
    "road_damage",
    "encroachment",
    "other",
]

STATUSES = Literal["pending", "acknowledged", "in_progress", "resolved", "rejected"]

LANGUAGES = Literal["kn", "hi", "ta", "te", "ml", "en"]


class ReportBase(BaseModel):
    title:       str        = Field(..., min_length=3,  max_length=200)
    description: str        = Field(..., min_length=10, max_length=2000)
    category:    CATEGORIES
    language:    LANGUAGES  = "en"
    latitude:    Optional[float] = Field(None, ge=-90,  le=90)
    longitude:   Optional[float] = Field(None, ge=-180, le=180)
    address:     Optional[str]   = None


class ReportCreate(ReportBase):
    pass


class ReportUpdate(BaseModel):
    status:   Optional[STATUSES] = None
    title:    Optional[str]      = None
    address:  Optional[str]      = None


class Report(ReportBase):
    id:         str
    status:     STATUSES = "pending"
    upvotes:    int       = 0
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class ReportListResponse(BaseModel):
    reports: list[Report]
    total:   int
    page:    int
    limit:   int
