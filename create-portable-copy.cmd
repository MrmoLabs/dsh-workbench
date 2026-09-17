@echo off
setlocal
cd /d "%~dp0"

if "%~1"=="" (
  echo Usage: create-portable-copy.cmd ^<destination-absolute-path^>
  exit /b 2
)

where node.exe >nul 2>nul
if errorlevel 1 (
  echo [DSH Manager] Node.js was not found.
  exit /b 1
)

node.exe scripts\create-portable-copy.mjs "%~1"
