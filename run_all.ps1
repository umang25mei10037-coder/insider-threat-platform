# Sentinel UBA Launcher Script
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Starting Sentinel UBA Platform" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# Start Backend in new process
Write-Host "`n[1/2] Starting Backend Server on http://127.0.0.1:8000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$scriptDir\backend'; python -m uvicorn app.main:app --port 8000 --host 127.0.0.1 --reload"

Start-Sleep -Seconds 2

# Start Frontend in new process
Write-Host "[2/2] Starting Frontend App on http://localhost:5173 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$scriptDir\frontend'; npm run dev"

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host "  Both servers launched successfully!" -ForegroundColor Green
Write-Host "  - Web Console:  http://localhost:5173" -ForegroundColor White
Write-Host "  - Backend API:  http://127.0.0.1:8000" -ForegroundColor White
Write-Host "  - API Swagger:  http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host "  - Credentials:  admin / AdminPass123" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Green
