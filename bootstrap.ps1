<#
bootstrap.ps1

PowerShell bootstrap script for Smart Meeting Room Manager
- Detects Docker and runs `docker-compose up -d` if available (recommended)
- Otherwise provides and can run a local fallback: start PostgreSQL (service or helper), setup DB, build and start backend and frontend
- Interactive and non-destructive by default (asks for confirmation)

Usage:
  .\bootstrap.ps1              # interactive mode
  .\bootstrap.ps1 -Mode docker # force Docker path
  .\bootstrap.ps1 -Mode local  # force local path
  .\bootstrap.ps1 -Auto        # run non-interactively when Docker exists
#>

[CmdletBinding()]
param(
  [ValidateSet('auto','docker','local','help')]
  [string]$Mode = 'help'
)

function Write-Info($m){ Write-Host "[INFO] $m" -ForegroundColor Cyan }
function Write-Warn($m){ Write-Host "[WARN] $m" -ForegroundColor Yellow }
function Write-Err($m){ Write-Host "[ERROR] $m" -ForegroundColor Red }

# Helper: run a command and return true if succeeds
function Test-Command($exe, $args = '--version'){
  try{
    & $exe $args > $null 2>&1
    return $true
  } catch {
    return $false
  }
}

if ($Mode -eq 'help'){
  Write-Host "Smart Meeting Room Manager - Bootstrap Script" -ForegroundColor Green
  Write-Host "";
  Write-Host "Usage: .\bootstrap.ps1 [-Mode <auto|docker|local|help>]`n"
  Write-Host "Modes:";
  Write-Host "  auto   - try Docker automatically, exit non-interactive if Docker not present";
  Write-Host "  docker - force Docker path (interactive)";
  Write-Host "  local  - force local path (interactive)";
  Write-Host "  help   - show this help";
  Write-Host "";
  Write-Host "Examples:";
  Write-Host "  .\bootstrap.ps1`n  # recommended interactive flow";
  exit 0
}

# Detect Docker
$hasDocker = Test-Command 'docker' '--version'
$hasDockerCompose = Test-Command 'docker-compose' '--version'
$hasNode = Test-Command 'node' '--version'
$hasNpm = Test-Command 'npm' '--version'
$hasPsql = Test-Command 'psql' '--version'

Write-Info "Environment checks: Docker=$hasDocker, Docker-Compose=$hasDockerCompose, Node=$hasNode, npm=$hasNpm, psql=$hasPsql"

if ($Mode -eq 'auto'){
  if ($hasDocker){ $Mode = 'docker' } else { Write-Err "Docker not found. Exiting (auto mode)."; exit 2 }
}

# Helper: prompt yes/no
function Confirm-YesNo($message, $default = $true){
  $yn = if ($default) { 'Y/n' } else { 'y/N' }
  $r = Read-Host "$message [$yn]"
  if ([string]::IsNullOrEmpty($r)) { return $default }
  $c = $r.Substring(0,1).ToLower()
  return $c -eq 'y'
}

# Ensure .env exists
if (-not (Test-Path .env)){
  if (Test-Path ".env.example"){
    Copy-Item .env.example .env -Force
    Write-Warn "No .env file found - copied .env.example -> .env. Please review .env before proceeding (open .env)."
  } else {
    Write-Warn "No .env or .env.example found. Please create .env with DB and JWT settings before proceeding.";
  }
}

if ($Mode -eq 'docker' -or ($Mode -ne 'local' -and $hasDocker)){
  Write-Info "Docker path selected. This will build and start containers using docker-compose."
  if (-not $hasDockerCompose){ Write-Warn "docker-compose not found on PATH. On Windows with Docker Desktop use 'docker compose' or install docker-compose." }

  $doIt = Confirm-YesNo "Run 'docker-compose up --build -d' now?" $true
  if ($doIt){
    try{
      # Use docker-compose if available, otherwise try 'docker compose'
      if ($hasDockerCompose){
        Write-Info "Running: docker-compose up --build -d"
        docker-compose up --build -d
      } else {
        Write-Info "Running: docker compose up --build -d"
        docker compose up --build -d
      }
      Write-Info "Containers requested. Give them ~30s to initialize. Use 'docker-compose logs -f' to follow logs.";
      Write-Host "Admin credentials: admin@smartroom.local / admin123" -ForegroundColor Green
    } catch {
      Write-Err "Docker compose failed: $_"
      exit 3
    }
  } else { Write-Info "Skipped Docker startup." }

  exit 0
}

# Local path (no Docker)
Write-Info "Local path selected. We'll try to run services locally. This requires Node, npm, and PostgreSQL (psql)."
if (-not $hasNode -or -not $hasNpm){
  Write-Err "Node and npm are required for local setup. Please install from https://nodejs.org/ and rerun."
  exit 4
}

# PostgreSQL: try to start service or helper
$postgresService = Get-Service -Name 'postgresql-x64-17' -ErrorAction SilentlyContinue
if ($postgresService -ne $null){
  if ($postgresService.Status -ne 'Running'){
    $startSvc = Confirm-YesNo "Start Windows service 'postgresql-x64-17'?" $true
    if ($startSvc){
      try{ Start-Service postgresql-x64-17; Start-Sleep -s 3; Write-Info "PostgreSQL service started." } catch { Write-Warn "Unable to start service: $_" }
    }
  } else { Write-Info "PostgreSQL service already running." }
} else {
  Write-Warn "Windows PostgreSQL service 'postgresql-x64-17' not found."
  if (Test-Path "start-postgres-direct.ps1"){
    $runDirect = Confirm-YesNo "Run included 'start-postgres-direct.ps1' to launch a local Postgres instance?" $true
    if ($runDirect){
      try{ powershell -ExecutionPolicy Bypass -File .\start-postgres-direct.ps1; Write-Info "Attempted to start postgres via start-postgres-direct.ps1" } catch { Write-Warn "start-postgres-direct.ps1 failed: $_" }
    }
  } else {
    Write-Warn "No helper script to start PostgreSQL found in project. Please install PostgreSQL or use Docker.";
  }
}

# Setup database (use included script if exists)
if (Test-Path ".\setup-database.ps1"){
  $runSetup = Confirm-YesNo "Run .\setup-database.ps1 to apply migrations and create initial data?" $true
  if ($runSetup){
    try{ powershell -ExecutionPolicy Bypass -File .\setup-database.ps1; Write-Info "Database setup script executed." } catch { Write-Warn "setup-database.ps1 failed: $_" }
  }
} else {
  Write-Warn "No setup-database.ps1 found. If psql is available you can run migrations in ./database manually."
}

# Build & start backend
Write-Info "Now building backend. This will install dependencies and build the backend."
$cdBackend = Push-Location .\backend
try{
  if (-not (Test-Path node_modules)){
    Write-Info "Installing backend npm dependencies..."
    npm install --no-audit --no-fund
  } else { Write-Info "backend/node_modules exists - skipping npm install" }

  $doBuild = Confirm-YesNo "Run 'npm run build' in backend now?" $true
  if ($doBuild){ npm run build }

  $runBackend = Confirm-YesNo "Start backend (node dist/index.js) now in background?" $true
  if ($runBackend){
    # start in new window
    $startCmd = "node dist/index.js"
    Start-Process -FilePath powershell -ArgumentList "-NoProfile -Command cd '$(Resolve-Path .)'; $startCmd" -WindowStyle Minimized
    Write-Info "Backend start requested (background). Check backend logs in backend/logs or terminal output.";
  }
} finally { Pop-Location }

# Build & start frontend
Write-Info "Now building frontend."
if (-not (Test-Path node_modules)){
  Write-Info "Installing frontend npm dependencies..."
  npm install --no-audit --no-fund
} else { Write-Info "root node_modules exists - skipping npm install" }

$doBuildFront = Confirm-YesNo "Run 'npm run build' (production) for frontend now?" $true
if ($doBuildFront){ npm run build }

$runFront = Confirm-YesNo "Start dev server (npm run dev) for frontend now in background? (useful for development)" $false
if ($runFront){ Start-Process -FilePath powershell -ArgumentList "-NoProfile -Command cd '$(Resolve-Path .)'; npm run dev" -WindowStyle Normal }

Write-Host "\n✅ Bootstrap actions completed. If you used local mode, open:\n  Backend: http://localhost:5000\n  Frontend: http://localhost:3000\n" -ForegroundColor Green
Write-Host "Admin login: admin@smartroom.local / admin123" -ForegroundColor Green

# end
