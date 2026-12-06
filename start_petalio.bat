@echo off
title Petalio Blossom - All Services Launcher
echo ============================================================
echo   Petalio Blossom - Starting Backend, ML, Web ^& Android USB
echo ============================================================

set "ROOT=%~dp0"

:: 1. Start Node.js Backend (Port 5001) if not listening
netstat -ano | findstr ":5001 " | findstr "LISTENING" >nul
if errorlevel 1 (
    echo [1/4] Starting Backend REST API (port 5001)...
    start "Petalio Backend (5001)" /D "%ROOT%backend" /min cmd /c node server.js
) else (
    echo [1/4] Backend (5001) already running.
)

:: 2. Start Python ML Service (Port 5002) if not listening
netstat -ano | findstr ":5002 " | findstr "LISTENING" >nul
if errorlevel 1 (
    echo [2/4] Starting ML Forecasting Service (port 5002)...
    start "Petalio ML Service (5002)" /D "%ROOT%ml_service" /min cmd /c "C:\Users\tharu\AppData\Local\Python\pythoncore-3.14-64\python.exe" app.py
) else (
    echo [2/4] ML Service (5002) already running.
)

:: 3. Start Admin Web Frontend (Port 5173) if not listening
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if errorlevel 1 (
    echo [3/4] Starting Admin Web Portal (port 5173)...
    start "Petalio Admin Web (5173)" /D "%ROOT%admin_web" /min cmd /c npm run dev
) else (
    echo [3/4] Admin Web (5173) already running.
)

:: 4. Forward Android USB Port (5001) if device is attached
if exist "C:\Android\platform-tools\adb.exe" (
    echo [4/4] Setting Android USB reverse port 5001...
    "C:\Android\platform-tools\adb.exe" reverse tcp:5001 tcp:5001 >nul 2>&1
)

echo.
echo All Petalio Blossom services are ready!
echo   Web Portal : http://localhost:5173
echo   Backend API: http://localhost:5001
echo   ML Service : http://localhost:5002
timeout /t 2 >nul
