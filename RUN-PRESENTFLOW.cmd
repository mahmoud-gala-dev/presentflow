@echo off
setlocal EnableExtensions
pushd "%~dp0" || exit /b 1
set "ELECTRON_RUN_AS_NODE="
set "ELECTRON_NO_ASAR="
if exist "PresentFlow.exe" goto portable
if not exist "package.json" goto incomplete
call SETUP.cmd
if errorlevel 1 goto failed
call npm.cmd start
if errorlevel 1 goto failed
goto done
:portable
if not exist "resources\app\app\start.cjs" goto incomplete
start "" "%CD%\PresentFlow.exe"
if errorlevel 1 goto failed
:done
popd
exit /b 0
:incomplete
echo Extract the complete ZIP before running this file.
:failed
echo PresentFlow could not start. Read the error above.
pause
popd
exit /b 1
