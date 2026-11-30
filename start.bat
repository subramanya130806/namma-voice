@echo off
REM NammaVoice – One-Click Windows Launcher (bypasses PowerShell ExecutionPolicy)
echo Starting NammaVoice...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
if %errorlevel% neq 0 (
    echo.
    echo Press any key to close...
    pause >nul
)
