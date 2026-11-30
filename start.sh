#!/usr/bin/env bash
# NammaVoice – One-Command macOS/Linux Launcher
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "Installing backend dependencies..."
cd "$ROOT/backend"
pip install -r requirements.txt -q
python3 seed_data.py

export DB_PATH="$ROOT/data/namma_voice.db"
export FRONTEND_URL="http://localhost:5173"
if [ -f "$ROOT/.env" ]; then
  export $(grep -v '^#' "$ROOT/.env" | xargs) || true
fi

python3 -m uvicorn main:app --reload --port 8000 &
BACK_PID=$!
trap "kill $BACK_PID 2>/dev/null || true" EXIT

cd "$ROOT/frontend"
npm install -q
npm run dev
