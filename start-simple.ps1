# Quick Start Script for Smart Meeting Room Manager v4.0.0 (Windows)
# Usage: powershell -ExecutionPolicy Bypass -File start-simple.ps1

Write-Host "🚀 Smart Meeting Room Manager v4.0.0 - Quick Start" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Step 1: Check if running from root directory
if (-not (Test-Path "package.json")) {
    Write-Host "Error: Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

# Step 2: Check Node.js
Write-Host "`nStep 1: Checking dependencies" -ForegroundColor Blue
try {
    $node_version = & node --version
    Write-Host "Node.js found: $node_version" -ForegroundColor Green
} catch {
    Write-Host "Node.js is not installed" -ForegroundColor Red
    exit 1
}

# Step 3: Check npm
try {
    $npm_version = & npm --version
    Write-Host "npm found: $npm_version" -ForegroundColor Green
} catch {
    Write-Host "npm is not installed" -ForegroundColor Red
    exit 1
}

# Step 4: Check PostgreSQL
try {
    $psql_version = & psql --version 2>$null
    Write-Host "PostgreSQL found: $psql_version" -ForegroundColor Green
} catch {
    Write-Host "PostgreSQL client not found (optional)" -ForegroundColor Yellow
}

# Step 5: Check PostgreSQL service
Write-Host "`nStep 2: Checking PostgreSQL service" -ForegroundColor Blue
$service = Get-Service -Name postgresql-x64-17 -ErrorAction SilentlyContinue
if ($service) {
    if ($service.Status -ne 'Running') {
        Write-Host "Starting PostgreSQL service..." -ForegroundColor Yellow
        Start-Service -Name postgresql-x64-17 -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
    }
    Write-Host "PostgreSQL service is running" -ForegroundColor Green
} else {
    Write-Host "PostgreSQL service not found" -ForegroundColor Yellow
}

# Step 6: Install dependencies
Write-Host "`nStep 3: Installing dependencies" -ForegroundColor Blue
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to install frontend dependencies" -ForegroundColor Red
    exit 1
}

Set-Location backend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to install backend dependencies" -ForegroundColor Red
    exit 1
}
Set-Location ..
Write-Host "Dependencies installed successfully" -ForegroundColor Green

# Step 7: Build projects
Write-Host "`nStep 4: Building projects" -ForegroundColor Blue
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to build frontend" -ForegroundColor Red
    exit 1
}

Set-Location backend
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to build backend" -ForegroundColor Red
    exit 1
}
Set-Location ..
Write-Host "Projects built successfully" -ForegroundColor Green

# Step 8: Setup database
Write-Host "`nStep 5: Database setup" -ForegroundColor Blue
Write-Host "Required: PostgreSQL must be running" -ForegroundColor White
Write-Host "To setup database, run: powershell -ExecutionPolicy Bypass -File setup-database.ps1" -ForegroundColor White

# Step 9: Start services
Write-Host "`nStep 6: Starting services" -ForegroundColor Blue
Write-Host "Backend will start on: http://localhost:5000" -ForegroundColor White
Write-Host "Frontend will start on: http://localhost:3000" -ForegroundColor White

Write-Host "`nStarting backend..." -ForegroundColor Green
Set-Location backend
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "npm run dev"
Set-Location ..

Start-Sleep -Seconds 3

Write-Host "Starting frontend..." -ForegroundColor Green
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "npm run dev"

Start-Sleep -Seconds 2

Write-Host "`nServices started successfully!" -ForegroundColor Green
Write-Host "Access the application at: http://localhost:3000" -ForegroundColor White
Write-Host "Backend health check: http://localhost:5000/api/health" -ForegroundColor White