@echo off
setlocal
cd /d "%~dp0"
git.exe -c "safe.directory=%CD%" -c "safe.directory=%CD%/.project-git" --git-dir=.project-git --work-tree=. %*
