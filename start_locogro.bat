@echo off
title LocoGro 1-Click Fast Launcher
echo ====================================================
echo      LocoGro - WhatsApp Kirana OS Launcher
echo ====================================================
echo.
echo [1/2] Starting Express API Backend (Port 5000)...
start "LocoGro Backend" cmd /k "cd /d "%~dp0server" && node src/server.js"

echo [2/2] Starting Next.js Frontend (Port 3001)...
start "LocoGro Frontend" cmd /k "cd /d "%~dp0client" && npm run dev"

echo.
echo ====================================================
echo   Both Servers Starting Up!
echo   Frontend : http://localhost:3001/store/LG-YLRYX7
echo   POS Demo : http://localhost:3001/demo
echo   Backend  : http://localhost:5000
echo ====================================================
pause
