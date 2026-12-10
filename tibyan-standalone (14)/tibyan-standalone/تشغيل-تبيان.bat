@echo off
chcp 65001 >nul
title Tibyan - تبيان
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ============================================
    echo   Node.js is not installed on your PC yet.
    echo   Opening nodejs.org to download it...
    echo   Download the LTS version, install it,
    echo   then double-click this file again!
    echo ============================================
    start https://nodejs.org
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Installing app packages for the first time... Please wait...
    call npm install
)

if not exist ".env" (
    copy ".env.example" ".env" >nul
)

echo Starting Tibyan Server and App...
start "Tibyan Server" cmd /c "node server/index.js"
timeout /t 2 /nobreak >nul
start "" "http://localhost:5173"
call npm run dev
