@echo off
echo ============================================
echo   Audit ^& CAPA Management System - Startup
echo ============================================
echo.

:: Start PostgreSQL if not running (adjust path if needed)
echo [1/3] Checking PostgreSQL...
sc query postgresql-x64-18 | findstr "RUNNING" >nul 2>&1
if errorlevel 1 (
  echo     Starting PostgreSQL service...
  net start postgresql-x64-18 2>nul
  timeout /t 3 /nobreak >nul
) else (
  echo     PostgreSQL is already running.
)

:: Start Backend Server
echo [2/3] Starting Backend Server (port 3001)...
start "Audit CAPA - Backend" cmd /k "cd /d D:\WEB ENGINEERING\audit-capa-system\server && node src/index.js"
timeout /t 3 /nobreak >nul

:: Start Frontend Dev Server
echo [3/3] Starting Frontend Server (port 5173)...
start "Audit CAPA - Frontend" cmd /k "cd /d D:\WEB ENGINEERING\audit-capa-system\client && npm run dev"
timeout /t 4 /nobreak >nul

echo.
echo ============================================
echo   System is starting up!
echo ============================================
echo.
echo   Frontend:  http://localhost:5173
echo   Backend:   http://localhost:3001/api/v1
echo   Health:    http://localhost:3001/api/v1/health
echo.
echo   Demo Accounts (password: Password123):
echo   - admin@company.com       (Admin)
echo   - sarah@company.com       (Auditor)
echo   - patricia@company.com    (Manager)
echo   - tom@company.com         (Employee)
echo.
echo   Opening browser...
timeout /t 2 /nobreak >nul
start "" "http://localhost:5173"
echo.
pause
