@echo off
REM Direct PostgreSQL Start Script
REM This script starts PostgreSQL directly without using Windows Service

echo.
echo ====== PostgreSQL Direct Start ======
echo.

REM Find PostgreSQL executable
set "POSTGRES_PATH=C:\Program Files\PostgreSQL\17\bin\postgres.exe"
set "DATA_DIR=C:\Program Files\PostgreSQL\17\data"

if not exist "%POSTGRES_PATH%" (
    echo Error: PostgreSQL not found at %POSTGRES_PATH%
    echo Trying alternate location...
    set "POSTGRES_PATH=C:\Program Files (x86)\PostgreSQL\17\bin\postgres.exe"
)

if not exist "%POSTGRES_PATH%" (
    echo Error: PostgreSQL executable not found!
    pause
    exit /b 1
)

if not exist "%DATA_DIR%" (
    echo Error: PostgreSQL data directory not found at %DATA_DIR%
    pause
    exit /b 1
)

echo Found PostgreSQL: %POSTGRES_PATH%
echo Data Directory: %DATA_DIR%
echo.

REM Check if PostgreSQL is already running
tasklist /FI "IMAGENAME eq postgres.exe" 2>NUL | find /I /N "postgres.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo PostgreSQL is already running
    echo.
    echo Checking connection...
    set PGPASSWORD=postgres
    psql -U postgres -d postgres -c "SELECT 1;"
    if "%ERRORLEVEL%"=="0" (
        echo Connection successful!
        exit /b 0
    )
)

REM Start PostgreSQL
echo Starting PostgreSQL...
start /B "%POSTGRES_PATH%" -D "%DATA_DIR%"

REM Wait for startup
echo Waiting for PostgreSQL to start...
timeout /t 3 /nobreak

REM Test connection
echo.
echo Testing connection...
set PGPASSWORD=postgres
psql -U postgres -d postgres -c "SELECT version();"

if "%ERRORLEVEL%"=="0" (
    echo.
    echo Success! PostgreSQL is running on port 5432
    exit /b 0
) else (
    echo.
    echo Failed to connect to PostgreSQL
    pause
    exit /b 1
)
