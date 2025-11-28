#!/bin/bash

# Smart Meeting Room Manager - Health Check Script
# Verify all services are running correctly

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=====================================${NC}"
echo -e "${BLUE}🔍 System Health Check${NC}"
echo -e "${BLUE}=====================================${NC}"
echo ""

# Check Docker
echo -e "${BLUE}📦 Checking Docker...${NC}"
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✅ Docker is installed${NC}"
    docker --version
else
    echo -e "${RED}❌ Docker is not installed${NC}"
    exit 1
fi

echo ""

# Check containers
echo -e "${BLUE}🐳 Checking containers...${NC}"
POSTGRES=$(docker-compose ps postgres | grep -c "Up" || true)
BACKEND=$(docker-compose ps backend | grep -c "Up" || true)
FRONTEND=$(docker-compose ps frontend | grep -c "Up" || true)

if [ "$POSTGRES" -eq 1 ]; then
    echo -e "${GREEN}✅ PostgreSQL is running${NC}"
else
    echo -e "${RED}❌ PostgreSQL is not running${NC}"
fi

if [ "$BACKEND" -eq 1 ]; then
    echo -e "${GREEN}✅ Backend is running${NC}"
else
    echo -e "${RED}❌ Backend is not running${NC}"
fi

if [ "$FRONTEND" -eq 1 ]; then
    echo -e "${GREEN}✅ Frontend is running${NC}"
else
    echo -e "${RED}❌ Frontend is not running${NC}"
fi

echo ""

# Check database connection
echo -e "${BLUE}🗄️  Checking database connection...${NC}"
if docker-compose exec -T postgres psql -U postgres -d smart_room_manager -c "SELECT 1" &>/dev/null; then
    echo -e "${GREEN}✅ Database is accessible${NC}"
    
    # Check tables
    TABLES=$(docker-compose exec -T postgres psql -U postgres -d smart_room_manager -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null || echo "0")
    echo -e "${GREEN}   Tables: $TABLES${NC}"
    
    # Check rooms
    ROOMS=$(docker-compose exec -T postgres psql -U postgres -d smart_room_manager -t -c "SELECT COUNT(*) FROM rooms" 2>/dev/null || echo "0")
    echo -e "${GREEN}   Rooms: $ROOMS${NC}"
else
    echo -e "${RED}❌ Database is not accessible${NC}"
fi

echo ""

# Check API
echo -e "${BLUE}🔌 Checking Backend API...${NC}"
if curl -s http://localhost:5000/api/rooms > /dev/null 2>&1; then
    echo -e "${GREEN}✅ API is responding${NC}"
    
    # Get room count
    ROOM_COUNT=$(curl -s http://localhost:5000/api/rooms | grep -o '"count":[0-9]*' | head -1 | cut -d: -f2 || echo "0")
    echo -e "${GREEN}   Rooms available: $ROOM_COUNT${NC}"
else
    echo -e "${RED}❌ API is not responding${NC}"
fi

echo ""

# Check Frontend
echo -e "${BLUE}🌐 Checking Frontend...${NC}"
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Frontend is accessible${NC}"
else
    echo -e "${RED}❌ Frontend is not accessible${NC}"
fi

echo ""

# Check ports
echo -e "${BLUE}📡 Port status:${NC}"
PORTS=$(netstat -tuln 2>/dev/null | grep -E ":(3000|5000|5432)" || true)
if [ -n "$PORTS" ]; then
    echo -e "${GREEN}✅ Ports are listening:${NC}"
    echo "$PORTS" | sed 's/^/   /'
else
    echo -e "${YELLOW}⚠️  Could not determine port status${NC}"
fi

echo ""

# Summary
echo -e "${BLUE}=====================================${NC}"
if [ "$POSTGRES" -eq 1 ] && [ "$BACKEND" -eq 1 ] && [ "$FRONTEND" -eq 1 ]; then
    echo -e "${GREEN}✅ All services are running!${NC}"
    echo ""
    echo -e "Access the application at:"
    echo -e "  ${BLUE}Frontend: http://localhost:3000${NC}"
    echo -e "  ${BLUE}Backend:  http://localhost:5000${NC}"
else
    echo -e "${YELLOW}⚠️  Some services are not running${NC}"
    echo ""
    echo -e "Start services with:"
    echo -e "  ${YELLOW}docker-compose up -d${NC}"
fi

echo -e "${BLUE}=====================================${NC}"
echo ""

exit 0
