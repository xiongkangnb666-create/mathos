@echo off
setlocal
cd /d "%~dp0"
set "MATHOS_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%MATHOS_NODE%" set "MATHOS_NODE=node"
"%MATHOS_NODE%" scripts\desktop-launch.mjs %*
if errorlevel 1 (
  echo MathOS could not start. Please check the message above.
  pause
)