#!/bin/bash
# Smart Meeting Room Manager - Windows/PowerShell Setup Script

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "🚀 Smart Meeting Room Manager" -ForegroundColor Green
Write-Host "Complete System Setup (Windows)" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "📋 Checking prerequisites..." -ForegroundColor Blue

try {
    $dockerVersion = docker --version
    Write-Host "✅ Docker is installed: $dockerVersion" -ForegroundColor Green
}
catch {
    Write-Host "❌ Docker is not installed. Please install Docker Desktop for Windows." -ForegroundColor Red
    exit 1
}

Write-Host ""

# Create environment files
Write-Host "📝 Setting up environment files..." -ForegroundColor Blue

if (!(Test-Path ".env")) {
    Write-Host "Creating .env file..." -ForegroundColor Yellow
    @"
# Database Configuration
DB_HOST=postgres
DB_PORT=5432
DB_NAME=smart_room_manager
DB_USER=postgres
DB_PASSWORD=postgres

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRY=7d

# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Email Configuration (Gmail)
GMAIL_USER=
GMAIL_PASSWORD=

# SMS Configuration
SMS_PROVIDER=kavenegar
SMS_API_KEY=

# Frontend Configuration
VITE_API_URL=http://localhost:5000
VITE_GEMINI_API_KEY=
FRONTEND_PORT=3000
"@ | Out-File -FilePath ".env" -Encoding UTF8
    Write-Host "✅ .env file created" -ForegroundColor Green
}
else {
    Write-Host "✅ .env file already exists" -ForegroundColor Green
}

if (!(Test-Path ".env.local")) {
    Write-Host "Creating .env.local file..." -ForegroundColor Yellow
    @"
GEMINI_API_KEY=
VITE_API_URL=http://localhost:5000
"@ | Out-File -FilePath ".env.local" -Encoding UTF8
    Write-Host "✅ .env.local file created" -ForegroundColor Green
}
else {
    Write-Host "✅ .env.local file already exists" -ForegroundColor Green
}

Write-Host ""

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Blue

if (!(Test-Path "node_modules")) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "✅ Frontend dependencies installed" -ForegroundColor Green
}
else {
    Write-Host "✅ Frontend dependencies already exist" -ForegroundColor Green
}

if (!(Test-Path "backend/node_modules")) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location backend
    npm install
    Set-Location ..
    Write-Host "✅ Backend dependencies installed" -ForegroundColor Green
}
else {
    Write-Host "✅ Backend dependencies already exist" -ForegroundColor Green
}

Write-Host ""

# Build backend
Write-Host "🔨 Building backend..." -ForegroundColor Blue
Set-Location backend
npm run build
Set-Location ..
Write-Host "✅ Backend built successfully" -ForegroundColor Green

Write-Host ""

# Start Docker services
Write-Host "🐳 Starting Docker services..." -ForegroundColor Blue
docker-compose up -d

Write-Host ""
Write-Host "⏳ Waiting for services to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "✅ System is ready!" -ForegroundColor Blue
Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "🎉 Setup Complete!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Services running:" -ForegroundColor Green
Write-Host "  📱 Frontend:  http://localhost:3000" -ForegroundColor Blue
Write-Host "  🔌 Backend:   http://localhost:5000" -ForegroundColor Blue
Write-Host "  🗄️  Database:  localhost:5432" -ForegroundColor Blue
Write-Host ""
Write-Host "📝 Important:" -ForegroundColor Yellow
Write-Host "  1. Update .env with your Gmail and API credentials"
Write-Host "  2. Change JWT_SECRET to a strong random value"
Write-Host "  3. Test email sending by creating a booking"
Write-Host ""
Write-Host "Commands:" -ForegroundColor Blue
Write-Host "  View logs:       docker-compose logs -f" -ForegroundColor Yellow
Write-Host "  Stop services:   docker-compose down" -ForegroundColor Yellow
Write-Host "  Restart:         docker-compose restart" -ForegroundColor Yellow
Write-Host ""
