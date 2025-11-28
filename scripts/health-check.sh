#!/bin/bash
# scripts/health-check.sh
# Health check and monitoring script

BACKEND_URL="http://localhost:5000"
DB_CHECK_QUERY="SELECT 1;"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔍 System Health Check${NC}"
echo "────────────────────────────────────────"

# Check Backend API
echo -e "${YELLOW}Checking Backend API...${NC}"
RESPONSE=$(curl -s -w "\n%{http_code}" $BACKEND_URL/api/health)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
    echo -e "${GREEN}✅ Backend API: Running${NC}"
    echo "   Response: $BODY"
else
    echo -e "${RED}❌ Backend API: Down (HTTP $HTTP_CODE)${NC}"
fi

# Check Database
echo -e "${YELLOW}Checking Database...${NC}"
if command -v psql &> /dev/null; then
    if psql -U postgres -d smart_room_manager -c "$DB_CHECK_QUERY" &>/dev/null; then
        echo -e "${GREEN}✅ PostgreSQL: Connected${NC}"
    else
        echo -e "${RED}❌ PostgreSQL: Connection failed${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  psql not found (skipping DB check)${NC}"
fi

# Check System Resources
echo -e "${YELLOW}Checking System Resources...${NC}"

# CPU
CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | sed "s/.*, *\([0-9.]*\)%* id.*/\1/" | awk '{print 100 - $1}')
echo "   CPU Usage: ${CPU_USAGE}%"

# Memory
MEMORY=$(free | grep Mem | awk '{printf("%.1f%%", $3/$2 * 100.0)}')
echo "   Memory Usage: $MEMORY"

# Disk
DISK=$(df / | tail -1 | awk '{print $5}')
echo "   Disk Usage: $DISK"

# Node Process
echo -e "${YELLOW}Checking Node Process...${NC}"
if pgrep -f "node" > /dev/null; then
    echo -e "${GREEN}✅ Node process: Running${NC}"
    PID=$(pgrep -f "node" | head -1)
    MEMORY=$(ps aux | grep $PID | grep -v grep | awk '{printf("%.1f%%", $6/1024)}')
    echo "   PID: $PID"
    echo "   Memory: $MEMORY"
else
    echo -e "${RED}❌ Node process: Not running${NC}"
fi

# Port Check
echo -e "${YELLOW}Checking Ports...${NC}"
if ss -tlnp | grep -q ":5000"; then
    echo -e "${GREEN}✅ Port 5000 (Backend): Open${NC}"
else
    echo -e "${RED}❌ Port 5000 (Backend): Closed${NC}"
fi

if ss -tlnp | grep -q ":80"; then
    echo -e "${GREEN}✅ Port 80 (HTTP): Open${NC}"
else
    echo -e "${RED}❌ Port 80 (HTTP): Closed${NC}"
fi

if ss -tlnp | grep -q ":5432"; then
    echo -e "${GREEN}✅ Port 5432 (PostgreSQL): Open${NC}"
else
    echo -e "${RED}❌ Port 5432 (PostgreSQL): Closed${NC}"
fi

# Summary
echo "────────────────────────────────────────"
echo -e "${BLUE}✅ Health check completed${NC}"
