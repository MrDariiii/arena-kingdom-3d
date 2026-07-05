@echo off
setlocal
title Arena Kingdom 3D - Oeffentlicher Modus
cd /d "%~dp0"
set PORT=8737

echo ==========================================
echo   ARENA KINGDOM 3D - OEFFENTLICHER MODUS
echo ==========================================
echo.

rem Lokalen Server starten, falls er nicht laeuft
netstat -an | findstr /C:"127.0.0.1:%PORT%" | findstr /C:"LISTENING" >nul 2>nul
if errorlevel 1 (
  set PY=
  where py >nul 2>nul && set PY=py
  if not defined PY where python >nul 2>nul && set PY=python
  if not defined PY (
    echo FEHLER: Python wurde nicht gefunden.
    pause
    exit /b 1
  )
  echo Starte lokalen Server...
  start "Arena Kingdom 3D Server" /min %PY% -m http.server %PORT% --bind 127.0.0.1
  timeout /t 2 >nul
)

echo Starte oeffentlichen Tunnel...
echo.
echo Dein oeffentlicher Link erscheint gleich unten in einem Kasten
echo (Adresse endet auf .trycloudflare.com) - kopieren und teilen!
echo.
echo WICHTIG: Dieses Fenster offen lassen, solange andere spielen sollen.
echo Der Link aendert sich bei jedem Neustart.
echo.
"%~dp0tools\cloudflared.exe" tunnel --url http://127.0.0.1:%PORT%
pause
