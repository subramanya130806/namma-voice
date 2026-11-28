"""
NammaVoice – SQLite database bootstrap
"""

import os
import sqlite3
import logging

logger = logging.getLogger(__name__)

DB_PATH = os.getenv("DB_PATH", os.path.join(os.path.dirname(__file__), "..", "data", "namma_voice.db"))


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    os.makedirs(os.path.dirname(os.path.abspath(DB_PATH)), exist_ok=True)
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript("""
        CREATE TABLE IF NOT EXISTS reports (
            id          TEXT PRIMARY KEY,
            title       TEXT NOT NULL,
            description TEXT NOT NULL,
            category    TEXT NOT NULL,
            language    TEXT NOT NULL DEFAULT 'en',
            latitude    REAL,
            longitude   REAL,
            address     TEXT,
            status      TEXT NOT NULL DEFAULT 'pending',
            upvotes     INTEGER NOT NULL DEFAULT 0,
            created_at  TEXT NOT NULL,
            updated_at  TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_reports_category  ON reports (category);
        CREATE INDEX IF NOT EXISTS idx_reports_status    ON reports (status);
        CREATE INDEX IF NOT EXISTS idx_reports_created   ON reports (created_at DESC);

        CREATE TABLE IF NOT EXISTS voice_sessions (
            id            TEXT PRIMARY KEY,
            report_id     TEXT REFERENCES reports(id),
            language      TEXT NOT NULL,
            transcript    TEXT,
            audio_path    TEXT,
            confidence    REAL,
            created_at    TEXT NOT NULL
        );
    """)

    conn.commit()
    conn.close()
    logger.info("Database initialised at %s", DB_PATH)
