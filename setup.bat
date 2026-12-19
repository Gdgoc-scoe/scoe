@echo off
setlocal
title GDG SCOE - setup
echo ============================================
echo   GDG SCOE - one-time local setup
echo ============================================
echo.

where python >nul 2>nul || goto :nopython
where node >nul 2>nul || goto :nonode

rem ---------- backend ----------
cd /d "%~dp0backend"
if not exist ".venv\Scripts\python.exe" python -m venv .venv
if not exist ".venv\Scripts\python.exe" goto :fail
echo [1/6] Installing backend packages...
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q -r requirements-dev.txt || goto :fail

echo [2/6] Preparing backend\.env ...
".venv\Scripts\python.exe" -m app.scripts.local_env || goto :fail

echo [3/6] Creating database tables...
".venv\Scripts\python.exe" -m alembic upgrade head || goto :fail

echo [4/6] Adding starter content...
".venv\Scripts\python.exe" -m app.scripts.seed || goto :fail

echo.
echo [5/6] Create your admin account (press Enter to skip if you already made one)
set "ADMIN_EMAIL="
set /p "ADMIN_EMAIL=Admin email: "
if "%ADMIN_EMAIL%"=="" goto :frontend
set "ADMIN_NAME="
set /p "ADMIN_NAME=Your name: "
if "%ADMIN_NAME%"=="" set "ADMIN_NAME=Administrator"
echo (The password you type will not be shown.)
".venv\Scripts\python.exe" -m app.scripts.create_admin --email "%ADMIN_EMAIL%" --name "%ADMIN_NAME%" || goto :fail

:frontend
rem ---------- frontend ----------
cd /d "%~dp0frontend"
echo.
echo [6/6] Installing frontend packages (this can take a few minutes)...
call npm install || goto :fail

echo.
echo ============================================
echo   Setup finished. Double-click start.bat to run the site.
echo ============================================
pause
exit /b 0

:nopython
echo Python was not found. Install Python 3.10+ from https://www.python.org and tick "Add to PATH".
pause
exit /b 1
:nonode
echo Node.js was not found. Install the LTS version from https://nodejs.org
pause
exit /b 1
:fail
echo.
echo Setup stopped because of the error above. Copy it to Claude.
pause
exit /b 1
