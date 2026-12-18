@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-windows.ps1" -Action status
set "COSMIC_EXIT=%ERRORLEVEL%"
pause
exit /b %COSMIC_EXIT%
