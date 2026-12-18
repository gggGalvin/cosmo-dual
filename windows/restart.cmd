@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
echo Save any work in Antigravity before continuing.
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-windows.ps1" -Action restart
set "COSMIC_EXIT=%ERRORLEVEL%"
if not "%COSMIC_EXIT%"=="0" (
  echo.
  echo Restart failed. Close Antigravity manually and run this file again.
  pause
)
exit /b %COSMIC_EXIT%
