@echo off
title GDG SCOE - launcher
if not exist "%~dp0backend\.venv\Scripts\python.exe" goto :nosetup
if not exist "%~dp0frontend\node_modules" goto :nosetup

rem Apply any new migrations, then start both servers in their own windows.
pushd "%~dp0backend"
".venv\Scripts\python.exe" -m alembic upgrade head
popd

start "GDG SCOE - API (port 8000)" /d "%~dp0backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"
start "GDG SCOE - Website (port 5173)" /d "%~dp0frontend" cmd /k "npm run dev"

echo Starting... the site will open in your browser in a few seconds.
echo Close the two server windows to stop the site.
timeout /t 8 /nobreak >nul
start "" http://localhost:5173
exit /b 0

:nosetup
echo Run setup.bat first.
pause
exit /b 1
