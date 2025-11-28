#!/usr/bin/env pwsh

# Smart Meeting Room Manager - Health Check (PowerShell)

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "🔍 System Health Check" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Check Docker
Write-Host "📦 Checking Docker..." -ForegroundColor Blue
try {
    $dockerVersion = docker --version
    Write-Host "✅ Docker is installed" -ForegroundColor Green
    Write-Host "   $dockerVersion" -ForegroundColor Gray
}
catch {
    Write-Host "❌ Docker is not installed" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Check containers
Write-Host "🐳 Checking containers..." -ForegroundColor Blue
try {
    $containers = docker-compose ps --quiet
    $postgres = docker-compose ps postgres | Select-String "Up"
    $backend = docker-compose ps backend | Select-String "Up"
    $frontend = docker-compose ps frontend | Select-String "Up"

    if ($postgres) {
        Write-Host "✅ PostgreSQL is running" -ForegroundColor Green
    }
    else {
        Write-Host "❌ PostgreSQL is not running" -ForegroundColor Red
    }

    if ($backend) {
        Write-Host "✅ Backend is running" -ForegroundColor Green
    }
    else {
        Write-Host "❌ Backend is not running" -ForegroundColor Red
    }

    if ($frontend) {
        Write-Host "✅ Frontend is running" -ForegroundColor Green
    }
    else {
        Write-Host "❌ Frontend is not running" -ForegroundColor Red
    }
}
catch {
    Write-Host "⚠️ Could not check containers" -ForegroundColor Yellow
}

Write-Host ""

# Check database
Write-Host "🗄️  Checking database..." -ForegroundColor Blue
try {
    $dbCheck = docker-compose exec -T postgres psql -U postgres -d smart_room_manager -c "SELECT 1" 2>$null
    if ($dbCheck) {
        Write-Host "✅ Database is accessible" -ForegroundColor Green
    }
}
catch {
    Write-Host "❌ Database is not accessible" -ForegroundColor Red
}

Write-Host ""

# Check API
Write-Host "🔌 Checking Backend API..." -ForegroundColor Blue
try {
    $apiCheck = Invoke-RestMethod -Uri "http://localhost:5000/api/rooms" -TimeoutSec 5
    Write-Host "✅ API is responding" -ForegroundColor Green
    Write-Host "   Rooms available: $($apiCheck.count)" -ForegroundColor Gray
}
catch {
    Write-Host "❌ API is not responding" -ForegroundColor Red
}

Write-Host ""

# Check Frontend
Write-Host "🌐 Checking Frontend..." -ForegroundColor Blue
try {
    $frontendCheck = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 5
    Write-Host "✅ Frontend is accessible" -ForegroundColor Green
}
catch {
    Write-Host "❌ Frontend is not accessible" -ForegroundColor Red
}

Write-Host ""

# Check ports
Write-Host "📡 Port status:" -ForegroundColor Blue
$netstat = netstat -ano | Select-String -Pattern "3000|5000|5432"
if ($netstat) {
    Write-Host "✅ Ports are listening:" -ForegroundColor Green
    foreach ($line in $netstat) {
        Write-Host "   $line" -ForegroundColor Gray
    }
}
else {
    Write-Host "❌ No services listening on expected ports" -ForegroundColor Red
}

Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "✅ Health check complete!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""
