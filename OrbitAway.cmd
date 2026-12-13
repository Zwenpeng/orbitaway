@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul || goto :needNode
node -e "const [a,b]=process.versions.node.split('.').map(Number);if(a<22||(a===22&&b<13))process.exit(1)" || goto :needNode
if not exist "node_modules\playwright-core" (
  call npm ci --ignore-scripts --cache "%~dp0output\npm-cache"
  if errorlevel 1 goto :failed
)
set "PORT=4186"
echo OrbitAway - keep this window open. Press Ctrl+C to stop.
node scripts/serve.mjs --open
if errorlevel 1 goto :failed
exit /b
:needNode
echo Install Node.js 22.13 or newer from https://nodejs.org/
pause
exit /b 1
:failed
echo Cannot start. If already running, visit http://127.0.0.1:4186/?lang=zh
pause
exit /b 1
