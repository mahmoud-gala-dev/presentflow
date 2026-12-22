@echo off
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0REGISTER.ps1"
set "result=%errorlevel%"
pause
exit /b %result%
