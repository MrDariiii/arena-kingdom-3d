@echo off
setlocal
title Arena Kingdom 3D - Update veroeffentlichen
cd /d "%~dp0"

echo ==============================================
echo   ARENA KINGDOM 3D - UPDATE VEROEFFENTLICHEN
echo ==============================================
echo.
echo Diese Aenderungen werden veroeffentlicht:
echo.
git status --short
echo.
git diff --stat HEAD
echo.
echo Zum Abbrechen: dieses Fenster einfach schliessen.
echo.
set /p msg="Kurze Beschreibung des Updates (Enter = einfach 'Update'): "
if "%msg%"=="" set msg=Update

git add -A
git commit -m "%msg%"
if errorlevel 1 (
  echo.
  echo Nichts zu veroeffentlichen - es gibt keine Aenderungen.
  pause
  exit /b 0
)
git push
if errorlevel 1 (
  echo.
  echo FEHLER beim Hochladen. Bist du mit dem Internet verbunden?
  pause
  exit /b 1
)
echo.
echo ==============================================
echo   FERTIG! In 1-2 Minuten ist das Update live:
echo   https://mrdariiii.github.io/arena-kingdom-3d/
echo ==============================================
echo Der Link bleibt immer derselbe.
echo.
pause
