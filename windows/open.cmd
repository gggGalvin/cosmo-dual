@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-windows.ps1" -Action open
set "COSMIC_EXIT=%ERRORLEVEL%"
if not "%COSMIC_EXIT%"=="0" (
  echo.
  echo Could not open Antigravity with Cosmo Dual.
  pause
)
exit /b %COSMIC_EXIT%
