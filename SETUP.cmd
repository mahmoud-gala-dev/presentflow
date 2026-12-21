@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install current Node.js LTS first. & pause & exit /b 1)
call npm install
if errorlevel 1 (pause & exit /b 1)
call npm test
if errorlevel 1 (pause & exit /b 1)
echo Setup complete. Run START.cmd.
pause
