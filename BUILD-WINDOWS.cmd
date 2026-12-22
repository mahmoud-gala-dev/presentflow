@echo off
setlocal
pushd "%~dp0" || exit /b 1
call SETUP.cmd
if errorlevel 1 goto fail
call npm.cmd run pack:win
if errorlevel 1 goto fail
popd
pause
exit /b 0
:fail
popd
pause
exit /b 1
