#!/usr/bin/env bash
# bootstrap.sh - cross-platform bootstrap for Linux/macOS
# - If Docker is available, will run docker compose up --build -d
# - Otherwise prints local steps to run (node/npm/psql)

MODE=${1:-help}
function info(){ echo "[INFO] $*"; }
function warn(){ echo "[WARN] $*"; }
function err(){ echo "[ERROR] $*"; }

if [ "$MODE" = "help" ]; then
  cat <<'EOF'
Usage: ./bootstrap.sh [auto|docker|local|help]
  auto   - try Docker automatically and exit non-interactive if not present
  docker - force docker path
  local  - show local instructions
EOF
  exit 0
fi

if command -v docker >/dev/null 2>&1; then
  info "Docker detected"
else
  info "Docker not found"
fi

if [ "$MODE" = "auto" ] && command -v docker >/dev/null 2>&1; then
  MODE=docker
fi

if [ "$MODE" = "docker" ]; then
  read -p "Run docker compose up --build -d ? [Y/n] " ans
  ans=${ans:-Y}
  if [[ ${ans,,} =~ ^y ]]; then
    if command -v docker-compose >/dev/null 2>&1; then
      docker-compose up --build -d
    else
      docker compose up --build -d
    fi
    echo "Admin: admin@smartroom.local / admin123"
  fi
  exit 0
fi

# local instructions
cat <<'EOF'
Local setup steps (manual):
1) Install Node.js and npm: https://nodejs.org/
2) Install PostgreSQL or use provided helpers under scripts/
3) Run database setup script (if exists): ./setup-database.ps1 or use psql to import ./database/*.sql
4) Build backend:
   cd backend
   npm install
   npm run build
   node dist/index.js
5) Build frontend:
   npm install
   npm run build
   serve -s dist (or use simple server)

EOF
exit 0
