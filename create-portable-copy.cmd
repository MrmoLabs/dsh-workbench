@echo off
setlocal
cd /d "%~dp0"

set "DESTINATION=%~1"
set "INTERACTIVE="
if not defined DESTINATION (
  set "INTERACTIVE=1"
  set /p "DESTINATION=Portable copy destination, for example E:\DSH-Manager: "
)
if not defined DESTINATION exit /b 2

where node.exe >nul 2>nul
if errorlevel 1 (
  echo [DSH Workbench] Node.js was not found.
  exit /b 1
)

node.exe scripts\create-portable-copy.mjs "%DESTINATION%"
set "RESULT=%ERRORLEVEL%"
if defined INTERACTIVE pause
exit /b %RESULT%
