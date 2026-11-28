"""
NammaVoice – FastAPI Backend
Multilingual Voice-First Civic Reporting Platform
"""

import os
import uuid
import logging
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import init_db
from routers import reports, voice

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting NammaVoice API …")
    init_db()
    yield
    logger.info("NammaVoice API shut down.")


app = FastAPI(
    title="NammaVoice API",
    description="Multilingual Voice-First Civic Reporting Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS – allow the React dev server and any configured frontend origin
# ---------------------------------------------------------------------------
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(reports.router, prefix="/api/reports", tags=["Reports"])
app.include_router(voice.router,   prefix="/api/voice",   tags=["Voice"])


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "NammaVoice API", "timestamp": datetime.utcnow().isoformat()}


@app.get("/")
async def root():
    return {"message": "ನಮಸ್ಕಾರ! Welcome to NammaVoice API", "docs": "/docs"}
