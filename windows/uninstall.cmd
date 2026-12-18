@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-windows.ps1" -Action uninstall
set "COSMIC_EXIT=%ERRORLEVEL%"
echo.
if not "%COSMIC_EXIT%"=="0" echo Uninstall failed.
pause
exit /b %COSMIC_EXIT%
