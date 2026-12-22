@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "ELECTRON_RUN_AS_NODE="
if not exist evidence mkdir evidence
call SETUP.cmd >evidence\checks-windows.log 2>&1
if errorlevel 1 goto fail
call npm.cmd run test:desktop >evidence\desktop-windows.log 2>&1
if errorlevel 1 goto fail
type evidence\desktop-windows.log
echo Local tests passed. Native messaging and real receiver privacy must be verified separately.
popd
pause
exit /b 0
:fail
type evidence\checks-windows.log
if exist evidence\desktop-windows.log type evidence\desktop-windows.log
popd
pause
exit /b 1
