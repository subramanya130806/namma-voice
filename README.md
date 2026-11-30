# 🌿 NammaVoice — ನಮ್ಮ ಊರು, ನಮ್ಮ ಧ್ವನಿ

**A Multilingual Voice-First Civic Reporting Platform for Indian Citizens**

> Report local problems — potholes, garbage, water leaks, broken streetlights — simply by speaking in Kannada, Hindi, Tamil, Telugu, Malayalam or English.

---

## 🎯 What It Does

| Step | Description |
|------|-------------|
| 🎙️ **Speak** | Tap the mic and describe the problem in your language |
| 🧠 **Understand** | Sarvam AI Saaras converts speech → text and detects the category |
| 🗺️ **Locate** | GPS auto-locates; drag the Leaflet pin to adjust |
| ✅ **Confirm** | Review the report before submitting — never auto-submits |
| 📋 **Submit** | Saved to SQLite with ID, timestamp, language, category, coordinates |
| 📊 **View on Map** | Community dashboard with live map markers and filters |

---

## 🗂️ Project Structure

```
namma-voice/
├── backend/                  # FastAPI + SQLite
│   ├── main.py               # App entry point, CORS, routers
│   ├── database.py           # SQLite init, connection helper
│   ├── seed_data.py          # Demo data seeder
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── models/
│   │   ├── report.py         # Pydantic report schemas
│   │   └── voice.py          # Pydantic voice schemas
│   ├── routers/
│   │   ├── reports.py        # CRUD + stats + upvote endpoints
│   │   └── voice.py          # Transcribe, TTS, greeting, detect-category
│   └── services/
│       └── sarvam.py         # Sarvam AI STT + TTS + category detection
│
├── frontend/                 # React 18 + Vite + Leaflet
│   ├── src/
│   │   ├── App.jsx           # Router + language context
│   │   ├── pages/
│   │   │   ├── LanguageSelect.jsx  # Landing page
│   │   │   ├── VoiceReport.jsx     # 4-step voice flow
│   │   │   └── Dashboard.jsx       # Community map + report list
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── MicButton.jsx       # Animated microphone button
│   │   │   ├── LocationMap.jsx     # Leaflet draggable pin
│   │   │   ├── CategoryBadge.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   └── Spinner.jsx
│   │   ├── hooks/
│   │   │   ├── useVoiceRecorder.js # MediaRecorder hook
│   │   │   └── useGeolocation.js   # GPS hook with fallback
│   │   └── utils/
│   │       ├── api.js              # Axios API client
│   │       └── i18n.js             # Translations (kn/hi/ta/te/ml/en)
│   ├── Dockerfile
│   └── nginx.conf
│
├── data/                     # SQLite DB (gitignored)
├── docker-compose.yml        # One-command startup
├── .env.example              # Safe env template
└── README.md
```

---

## 🚀 Quick Start (Docker Compose — Recommended)

### Prerequisites
- Docker ≥ 24 and Docker Compose v2
- Sarvam AI API key _(optional — text mode works without it)_

### 1. Clone & configure

```bash
git clone https://github.com/YOUR_HANDLE/namma-voice.git
cd namma-voice

# Copy the env template (no key needed for demo mode)
cp .env.example .env

# Optional: add your Sarvam key for voice features
# SARVAM_API_KEY=your_key_here
```

### 2. Start everything

```bash
docker compose up --build
```

| Service   | URL                         |
|-----------|-----------------------------|
| Frontend  | http://localhost:5173       |
| API docs  | http://localhost:8000/docs  |
| Health    | http://localhost:8000/api/health |

### 3. Seed demo data (optional)

```bash
docker compose exec backend python seed_data.py
```

---

## 🛠️ Local Development (without Docker)

### One-Click Start (Recommended for Judges)
- **Windows:** Double-click [`start.bat`](start.bat) (or run `.\start.bat` in PowerShell/CMD — no ExecutionPolicy change needed).
- **macOS / Linux:** Run `chmod +x start.sh && ./start.sh`.

### Manual Setup

### Backend

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt

# Set env vars
set SARVAM_API_KEY=   # Windows
export SARVAM_API_KEY= # macOS/Linux

uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # → http://localhost:5173
```

> The Vite proxy forwards `/api` to `http://localhost:8000` automatically.

---

## 🌐 Supported Languages

| Code | Script | Name      |
|------|--------|-----------|
| `kn` | ಕನ್ನಡ  | Kannada   |
| `hi` | हिन्दी  | Hindi     |
| `ta` | தமிழ்  | Tamil     |
| `te` | తెలుగు  | Telugu    |
| `ml` | മലയാളം | Malayalam |
| `en` | Latin  | English   |

---

## 🔌 API Reference

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/reports` | List reports (paginated, filterable) |
| `POST` | `/api/reports` | Create a new report |
| `GET`  | `/api/reports/{id}` | Get single report |
| `PATCH`| `/api/reports/{id}` | Update status/title |
| `POST` | `/api/reports/{id}/upvote` | Upvote a report |
| `GET`  | `/api/reports/stats/summary` | Category/status stats |

### Voice

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/voice/transcribe` | Audio → text (Sarvam STT) |
| `POST` | `/api/voice/tts` | Text → audio (Sarvam TTS) |
| `GET`  | `/api/voice/greeting?language=kn` | Language greeting |
| `GET`  | `/api/voice/confirmation?language=kn` | Submit confirmation |
| `POST` | `/api/voice/detect-category` | Heuristic category from text |
| `GET`  | `/api/voice/languages` | Supported language list |

---

## 🏗️ Architecture

```
Browser (React + Leaflet)
   │
   │  REST / JSON
   ▼
FastAPI Backend (Python 3.12)
   ├─ /api/reports ──► SQLite (reports table)
   └─ /api/voice   ──► Sarvam AI API
                           ├─ STT: saaras:v2
                           └─ TTS: bulbul:v1
```

---

## 🎨 Categories

| Icon | Category | Languages |
|------|----------|-----------|
| 🕳️ | Pothole / ರಸ್ತೆ ಗುಂಡಿ / गड्ढा | All 6 |
| 🗑️ | Garbage / ಕಸ / कचरा | All 6 |
| 💧 | Water Leakage / ನೀರು ಸೋರಿಕೆ | All 6 |
| 🚰 | Drainage / ಚರಂಡಿ | All 6 |
| 💡 | Streetlight / ಬೀದಿ ದೀಪ | All 6 |
| 🛣️ | Road Damage | All 6 |
| 🚧 | Encroachment | All 6 |
| 📌 | Other | All 6 |

---

## 🔒 Security

- Sarvam AI key stored only in backend env — never exposed to the browser
- CORS restricted to configured frontend origin
- Input validation via Pydantic v2
- File size limit on audio uploads (25 MB)
- SQLite WAL mode for concurrent reads

---

## 📋 Hackathon Requirements Checklist

- [x] Voice recording with MediaRecorder API
- [x] Sarvam AI Saaras speech-to-text
- [x] Sarvam AI Bulbul text-to-speech (greeting + confirmation)
- [x] 6 Indian languages with full i18n strings
- [x] Multilingual category detection (keyword-based)
- [x] GPS location with draggable Leaflet pin
- [x] Manual text entry fallback (mic denied)
- [x] Manual map pin fallback (GPS unavailable)
- [x] 4-step confirmation flow — never auto-submits
- [x] SQLite persistence (category, language, coords, timestamp)
- [x] Community dashboard with live Leaflet map
- [x] Report upvoting
- [x] Category + status filtering
- [x] Docker Compose one-command startup
- [x] Keyless startup (demo mode without Sarvam key)
- [x] `.env.example` with no secrets
- [x] >300 lines of original code per requirement

---

## 🤝 Contributing

1. Fork → `feature/your-change` → PR
2. Backend: run `uvicorn main:app --reload`
3. Frontend: run `npm run dev`

---

## 📄 License

MIT © 2024 NammaVoice Team

---

*ನಮ್ಮ ಊರು ಸ್ವಚ್ಛ ಮಾಡೋಣ — Let's make our neighbourhood clean together.*
