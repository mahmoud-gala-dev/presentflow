@echo off
setlocal EnableExtensions
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>&1 || goto missing
where npm.cmd >nul 2>&1 || goto missing
node -e "const [x,y]=process.versions.node.split('.').map(Number);if(x<22||(x===22&&y<12))process.exit(1)" || goto missing
if not exist "node_modules\electron\dist\electron.exe" goto install
node -e "const fs=require('fs');process.exit(fs.existsSync('node_modules/.pf-lock')&&fs.readFileSync('node_modules/.pf-lock','utf8')===fs.readFileSync('package-lock.json','utf8')?0:1)"
if not errorlevel 1 goto check
:install
echo Installing locked dependencies and Electron. First run needs internet.
call npm.cmd ci --include=dev --no-fund --no-audit
if errorlevel 1 goto fail
node node_modules\electron\install.js
if errorlevel 1 goto fail
node -e "require('fs').copyFileSync('package-lock.json','node_modules/.pf-lock')"
if errorlevel 1 goto fail
:check
call npm.cmd run check
if errorlevel 1 goto fail
call npm.cmd test
if errorlevel 1 goto fail
popd
exit /b 0
:missing
echo Install Node.js LTS 22.12 or newer with npm from https://nodejs.org/
:fail
popd
exit /b 1
