# NammaVoice – Local Dev Startup Script (Windows PowerShell)
# Run from the project root: .\start.ps1

$root = $PSScriptRoot

# ── Backend ────────────────────────────────────────────────────────────────
Write-Host "`n🌿 Installing backend dependencies..." -ForegroundColor Green
Push-Location "$root\backend"

pip install -r requirements.txt -q
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ pip install failed. Check error above." -ForegroundColor Red
    Pop-Location; exit 1
}

# Seed demo data (safe to run multiple times)
python seed_data.py

# Start FastAPI in background
Write-Host "`n🚀 Starting FastAPI backend on http://localhost:8000 ..." -ForegroundColor Green
$env:DB_PATH       = "$root\data\namma_voice.db"
$env:FRONTEND_URL  = "http://localhost:5173"
$env:SARVAM_API_KEY = (Get-Content "$root\.env" | Select-String "SARVAM_API_KEY" | ForEach-Object { ($_ -split "=",2)[1] })

$backend = Start-Process -FilePath "python" `
    -ArgumentList "-m uvicorn main:app --reload --port 8000" `
    -PassThru -NoNewWindow
Pop-Location

# Wait for backend to be ready
Write-Host "⏳ Waiting for backend..." -ForegroundColor Yellow
$ready = $false
for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Seconds 1
    try {
        $r = Invoke-WebRequest http://localhost:8000/api/health -TimeoutSec 2 -ErrorAction Stop
        if ($r.StatusCode -eq 200) { $ready = $true; break }
    } catch {}
}

if ($ready) {
    Write-Host "✅ Backend ready! http://localhost:8000/docs" -ForegroundColor Green
} else {
    Write-Host "⚠️  Backend may still be starting up — check PowerShell window" -ForegroundColor Yellow
}

# ── Frontend ───────────────────────────────────────────────────────────────
Write-Host "`n📦 Installing frontend dependencies..." -ForegroundColor Green
Push-Location "$root\frontend"
cmd /c "npm install --no-audit --no-fund"
Write-Host "`n🎨 Starting React frontend on http://localhost:5173 ..." -ForegroundColor Green
$frontend = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev" -PassThru -NoNewWindow
Pop-Location

Write-Host @"

╔══════════════════════════════════════════════╗
║  🌿 NammaVoice is running!                   ║
║                                              ║
║  Frontend  → http://localhost:5173           ║
║  API Docs  → http://localhost:8000/docs      ║
║  Health    → http://localhost:8000/api/health║
║                                              ║
║  Press Ctrl+C to stop                        ║
╚══════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

# Keep script alive so Ctrl+C kills children too
try { $backend.WaitForExit() } catch { }
