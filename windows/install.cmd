@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-windows.ps1" -Action install -InstallNode
set "COSMIC_EXIT=%ERRORLEVEL%"
echo.
if not "%COSMIC_EXIT%"=="0" echo Installation failed. Read the message above and AGENT-INSTALL.md.
pause
exit /b %COSMIC_EXIT%
