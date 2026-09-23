@echo off
setlocal
cd /d "%~dp0"

where node.exe >nul 2>nul
if errorlevel 1 (
  echo [DSH Workbench] Node.js was not found.
  echo Install Node.js or place a portable Node runtime on PATH, then run this file again.
  goto :failed
)

node.exe -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit((major === 22 && minor >= 19) || major >= 24 ? 0 : 1)"
if errorlevel 1 (
  echo [DSH Workbench] Unsupported Node.js version.
  echo Install Node.js 22.19 or newer LTS ^(Node.js 23 is not supported^).
  goto :failed
)

node.exe scripts\start-manager.mjs %*
if errorlevel 1 goto :failed
exit /b 0

:failed
echo.
echo [DSH Workbench] Startup did not complete. The error is shown above.
echo Press any key to close this window.
pause >nul
exit /b 1
