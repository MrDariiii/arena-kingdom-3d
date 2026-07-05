@echo off
setlocal
title Arena Kingdom 3D
cd /d "%~dp0"
set PORT=8737

echo ====================================
echo   ARENA KINGDOM 3D wird gestartet
echo ====================================
echo.

rem Laeuft schon ein Server auf dem Port? Dann nur Browser oeffnen.
netstat -an | findstr /C:"127.0.0.1:%PORT%" | findstr /C:"LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo Server laeuft bereits - oeffne das Spiel...
  start "" "http://127.0.0.1:%PORT%/"
  timeout /t 3 >nul
  exit /b 0
)

rem Python finden (py-Launcher bevorzugt, sonst python)
set PY=
where py >nul 2>nul && set PY=py
if not defined PY where python >nul 2>nul && set PY=python
if not defined PY (
  echo FEHLER: Python wurde nicht gefunden.
  echo Bitte Python von https://www.python.org installieren.
  pause
  exit /b 1
)

echo Starte Server (%PY%)...
start "Arena Kingdom 3D Server" /min %PY% -m http.server %PORT% --bind 127.0.0.1

rem Kurz warten, bis der Server bereit ist
timeout /t 2 >nul

echo Oeffne das Spiel im Browser...
start "" "http://127.0.0.1:%PORT%/"
echo.
echo Fertig! Das minimierte Fenster "Arena Kingdom 3D Server"
echo muss waehrend des Spielens geoeffnet bleiben.
echo.
timeout /t 6 >nul
exit /b 0
