@echo off
echo ========================================================
echo   Starting Sentinel UBA Platform
echo ========================================================

echo.
echo [1/2] Starting Backend Server on http://127.0.0.1:8000 ...
start "Sentinel UBA - Backend API" cmd /k "cd /d %~dp0backend && python -m uvicorn app.main:app --port 8000 --host 127.0.0.1 --reload"

ping 127.0.0.1 -n 3 >nul

echo [2/2] Starting Frontend App on http://localhost:5173 ...
start "Sentinel UBA - Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================================
echo   Both servers launched!
echo   - Backend API:  http://127.0.0.1:8000
echo   - API Docs:     http://127.0.0.1:8000/docs
echo   - Web Console:  http://localhost:5173
echo   - Login:        admin / AdminPass123
echo ========================================================
