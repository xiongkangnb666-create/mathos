@echo off
setlocal
cd /d "%~dp0"
set "MATHOS_NODE=node"
where node >nul 2>nul
if errorlevel 1 set "MATHOS_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "node_modules\next\dist\bin\next" (
  echo Please run pnpm install --frozen-lockfile in this folder first.
  pause
  exit /b 1
)
echo MathOS: http://localhost:3000
echo Keep this window open while studying. Close it to stop the service.
"%MATHOS_NODE%" node_modules\next\dist\bin\next dev --hostname 0.0.0.0 --port 3000
pause
