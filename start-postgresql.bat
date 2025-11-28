@echo off
REM This script must be run as Administrator to start PostgreSQL service
REM Right-click on Command Prompt and select "Run as Administrator"

setlocal enabledelayedexpansion

REM Check if running as Administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo This script must be run as Administrator!
    echo Please right-click on Command Prompt and select "Run as Administrator"
    pause
    exit /b 1
)

echo Starting PostgreSQL service...
net start postgresql-x64-17

if %errorLevel% equ 0 (
    echo PostgreSQL service started successfully!
) else (
    echo Failed to start PostgreSQL service
    pause
    exit /b 1
)

echo.
echo Waiting for PostgreSQL to be ready...
timeout /t 3 /nobreak

echo.
echo Setting up database...
cd /d "D:\smart-meeting-room-manager-(persian) (2)"
powershell -ExecutionPolicy Bypass -File setup-database.ps1

if %errorLevel% equ 0 (
    echo Database setup completed successfully!
) else (
    echo Database setup failed
    pause
    exit /b 1
)

echo.
echo All done! You can now start the application.
pause