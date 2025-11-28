# Quick Start Script for Smart Meeting Room Manager v4.0.0 (Windows)
# Usage: powershell -ExecutionPolicy Bypass -File start.ps1

Write-Host "🚀 Smart Meeting Room Manager v4.0.0 - Quick Start" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Check if running from root directory
if (-not (Test-Path "package.json")) {
    Write-Host "❌ Error: Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

Write-Host "`n📦 Step 1: Checking dependencies" -ForegroundColor Blue

# Check Node.js
try {
    $node_version = & node --version
    Write-Host "✅ Node.js found: $node_version" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed" -ForegroundColor Red
    exit 1
}

# Check npm
try {
    $npm_version = & npm --version
    Write-Host "✅ npm found: $npm_version" -ForegroundColor Green
} catch {
    Write-Host "❌ npm is not installed" -ForegroundColor Red
    exit 1
}

# Check PostgreSQL (optional)
try {
    $psql_version = & psql --version 2>$null
    Write-Host "✅ PostgreSQL found: $psql_version" -ForegroundColor Green
} catch {
    Write-Host "⚠️  PostgreSQL client not found (optional)" -ForegroundColor Yellow
}

# Added PostgreSQL service check and start
Write-Host "🔄 Checking PostgreSQL service..." -ForegroundColor Blue
$service = Get-Service -Name postgresql-x64-17 -ErrorAction SilentlyContinue
if ($service -and $service.Status -ne 'Running') {
    Write-Host "🔄 Starting PostgreSQL service..." -ForegroundColor Yellow
    Start-Service -Name postgresql-x64-17
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to start PostgreSQL service." -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ PostgreSQL service started successfully." -ForegroundColor Green
} else {
    Write-Host "✅ PostgreSQL service is already running." -ForegroundColor Green
}

Write-Host "`n📚 Step 2: Installing dependencies" -ForegroundColor Blue
npm install
cd backend
npm install
cd ..
Write-Host "✅ Dependencies installed" -ForegroundColor Green

Write-Host "`n🏗️  Step 3: Building projects" -ForegroundColor Blue
npm run build
cd backend
npm run build
cd ..
Write-Host "✅ Projects built successfully" -ForegroundColor Green

Write-Host "`n🗄️  Step 4: Database setup" -ForegroundColor Blue
Write-Host "   Required: PostgreSQL must be running" -ForegroundColor White
Write-Host "   Default connection: postgresql://postgres:postgres@localhost:5432/smartroom" -ForegroundColor White
Write-Host ""
Write-Host "   To setup database manually, run:" -ForegroundColor White
Write-Host "   psql -U postgres -c 'CREATE DATABASE smartroom;'" -ForegroundColor White
Write-Host "   Then run migrations: cd backend && npm run migrate" -ForegroundColor White

$db_setup = Read-Host "Have you setup the database? (yes/no)"
if ($db_setup -ne "yes") {
    Write-Host "⚠️  Skipping database setup. You'll need to do this manually." -ForegroundColor Yellow
} else {
    Write-Host "✅ Database setup acknowledged" -ForegroundColor Green
}

Write-Host "`n🎬 Step 5: Starting services" -ForegroundColor Blue
Write-Host ""
Write-Host "Backend will start on: http://localhost:5000" -ForegroundColor White
Write-Host "Frontend will start on: http://localhost:3000" -ForegroundColor White
Write-Host ""

Write-Host "Starting backend..." -ForegroundColor Green
cd backend
Start-Process -FilePath "cmd.exe" -ArgumentList "/k npm run dev" -NoNewWindow
cd ..

Start-Sleep -Seconds 2

Write-Host "Starting frontend..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/k npm run dev" -NoNewWindow

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "✅ Services started!" -ForegroundColor Green
Write-Host ""
Write-Host "📍 Access the application at: http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "🧪 Test health check:" -ForegroundColor White
Write-Host "   curl http://localhost:5000/api/health" -ForegroundColor Gray
Write-Host ""
Write-Host "📋 Backend logs should appear in the terminal window" -ForegroundColor White
Write-Host ""
Write-Host "📚 Read TESTING_GUIDE_v4.md for detailed testing instructions" -ForegroundColor White
