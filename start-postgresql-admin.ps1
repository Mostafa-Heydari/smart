# Start PostgreSQL Service with Administrator Privileges
# This script checks for administrator rights and starts the PostgreSQL service

param(
    [switch]$RunAsAdmin = $false
)

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")

if (-not $isAdmin) {
    Write-Host "This script requires Administrator privileges!" -ForegroundColor Red
    Write-Host "Re-launching as Administrator..." -ForegroundColor Yellow
    
    # Re-run the script as Administrator
    Start-Process powershell -ArgumentList "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", $PSCommandPath -Verb RunAs
    exit
}

Write-Host "Running with Administrator privileges!" -ForegroundColor Green
Write-Host ""

# Step 1: Start PostgreSQL service
Write-Host "Step 1: Starting PostgreSQL service..." -ForegroundColor Blue
$service = Get-Service -Name postgresql-x64-17 -ErrorAction SilentlyContinue

if ($null -eq $service) {
    Write-Host "PostgreSQL service not found!" -ForegroundColor Red
    exit 1
}

if ($service.Status -eq 'Running') {
    Write-Host "PostgreSQL service is already running" -ForegroundColor Green
} else {
    try {
        Start-Service -Name postgresql-x64-17 -ErrorAction Stop
        Write-Host "PostgreSQL service started successfully" -ForegroundColor Green
    } catch {
        Write-Host "Failed to start PostgreSQL service: $_" -ForegroundColor Red
        exit 1
    }
}

# Step 2: Wait for PostgreSQL to be ready
Write-Host "`nStep 2: Waiting for PostgreSQL to be ready..." -ForegroundColor Blue
Start-Sleep -Seconds 3

# Step 3: Test database connection
Write-Host "`nStep 3: Testing database connection..." -ForegroundColor Blue
try {
    & psql -U postgres -d postgres -c "SELECT 1" 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Database connection successful" -ForegroundColor Green
    } else {
        Write-Host "Database connection failed" -ForegroundColor Yellow
    }
} catch {
    Write-Host "PostgreSQL client not available for testing" -ForegroundColor Yellow
}

# Step 4: Setup database
Write-Host "`nStep 4: Setting up database..." -ForegroundColor Blue
Set-Location "d:\smart-meeting-room-manager-(persian) (2)"
& powershell -ExecutionPolicy Bypass -File setup-database.ps1

Write-Host "`nAll done! PostgreSQL is ready and database is set up." -ForegroundColor Green