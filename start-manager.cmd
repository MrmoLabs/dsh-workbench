@echo off
setlocal
cd /d "%~dp0"

where node.exe >nul 2>nul
if errorlevel 1 (
  echo [DSH Manager] Node.js was not found.
  echo Install Node.js or place a portable Node runtime on PATH, then run this file again.
  exit /b 1
)

node.exe -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit((major === 22 && minor >= 19) || major >= 24 ? 0 : 1)"
if errorlevel 1 (
  echo [DSH Manager] Unsupported Node.js version.
  echo Install Node.js 22.19 or newer LTS ^(Node.js 23 is not supported^).
  exit /b 1
)

node.exe packages\dsh-environment-manager\src\cli.mjs %*
