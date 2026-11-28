#!/usr/bin/env python3
"""
seed_data.py – Populate NammaVoice SQLite DB with sample reports for demo.
Run:  python seed_data.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

import uuid
from datetime import datetime, timezone, timedelta
from database import init_db, get_connection

SAMPLES = [
    {"title": "ರಸ್ತೆ ಗುಂಡಿ", "description": "ಮೈನ್ ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಇದೆ, ಅಪಘಾತ ಆಗಬಹುದು", "category": "pothole",   "language": "kn", "latitude": 12.9716, "longitude": 77.5946},
    {"title": "कचरा समस्या",   "description": "बाजार के पास कचरे का ढेर लगा हुआ है",                   "category": "garbage",    "language": "hi", "latitude": 12.9800, "longitude": 77.5900},
    {"title": "Water Leak",    "description": "Underground pipe leaking near MG Road for 3 days",       "category": "water_leakage","language":"en","latitude":12.9750,"longitude":77.6050},
    {"title": "சாக்கடை",      "description": "தெருவில் சாக்கடை நீர்넘쳐 흐르고 있습니다",               "category": "drainage",   "language": "ta", "latitude": 12.9690, "longitude": 77.5800},
    {"title": "వీధి దీపం",    "description": "వీధి దీపాలు రాత్రి వెలగడం లేదు",                        "category": "streetlight","language": "te", "latitude": 12.9830, "longitude": 77.5970},
    {"title": "Road Damage",   "description": "Heavy rain damaged the road surface near the school",    "category": "road_damage","language": "en", "latitude": 12.9650, "longitude": 77.6100},
    {"title": "ಚರಂಡಿ ಸಮಸ್ಯೆ", "description": "ಮನೆ ಮುಂದೆ ಚರಂಡಿ ತುಂಬಿ ಹರಿಯುತ್ತಿದೆ",                     "category": "drainage",   "language": "kn", "latitude": 12.9780, "longitude": 77.5850, "status": "in_progress"},
    {"title": "Encroachment",  "description": "Illegal shop blocking the footpath near bus stop",       "category": "encroachment","language":"en","latitude":12.9710,"longitude":77.6020,"status":"acknowledged"},
]

def seed():
    init_db()
    conn = get_connection()
    cur  = conn.cursor()

    # Avoid duplicate seeds
    existing = cur.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
    if existing >= len(SAMPLES):
        print(f"Already have {existing} reports, skipping seed.")
        conn.close()
        return

    for i, s in enumerate(SAMPLES):
        created = (datetime.now(timezone.utc) - timedelta(hours=i*3)).isoformat()
        cur.execute(
            """INSERT OR IGNORE INTO reports
               (id, title, description, category, language,
                latitude, longitude, address, status, upvotes, created_at, updated_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                str(uuid.uuid4()),
                s["title"], s["description"], s["category"], s["language"],
                s.get("latitude"), s.get("longitude"), s.get("address"),
                s.get("status", "pending"), 0, created, created,
            ),
        )

    conn.commit()
    print(f"Seeded {len(SAMPLES)} sample reports ✅")
    conn.close()

if __name__ == "__main__":
    seed()
