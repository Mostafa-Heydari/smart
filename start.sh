#!/bin/bash
# Quick Start Script for Smart Meeting Room Manager v4.0.0
# استفاده: bash start.sh

set -e

echo "🚀 Smart Meeting Room Manager v4.0.0 - Quick Start"
echo "=================================================="

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if running from root directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: Please run this script from the project root directory${NC}"
    exit 1
fi

echo -e "${BLUE}📦 Step 1: Checking dependencies${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Node.js found: $(node --version)${NC}"

if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm found: $(npm --version)${NC}"

if ! command -v psql &> /dev/null; then
    echo -e "${RED}⚠️  PostgreSQL client not found (optional for local testing)${NC}"
else
    echo -e "${GREEN}✅ PostgreSQL client found${NC}"
fi

echo -e "\n${BLUE}📚 Step 2: Installing dependencies${NC}"
npm install
cd backend && npm install && cd ..
echo -e "${GREEN}✅ Dependencies installed${NC}"

echo -e "\n${BLUE}🏗️  Step 3: Building projects${NC}"
npm run build
cd backend && npm run build && cd ..
echo -e "${GREEN}✅ Projects built successfully${NC}"

echo -e "\n${BLUE}🗄️  Step 4: Database setup${NC}"
echo "   Required: PostgreSQL must be running"
echo "   Default connection: postgresql://postgres:postgres@localhost:5432/smartroom"
echo ""
echo "   To setup database manually, run:"
echo "   psql -U postgres -c 'CREATE DATABASE smartroom;'"
echo "   Then run migrations: cd backend && npm run migrate"

read -p "Have you setup the database? (yes/no): " db_setup
if [ "$db_setup" != "yes" ]; then
    echo -e "${RED}⚠️  Skipping database setup. You'll need to do this manually before starting.${NC}"
else
    echo -e "${GREEN}✅ Database setup acknowledged${NC}"
fi

echo -e "\n${BLUE}🎬 Step 5: Starting services${NC}"
echo ""
echo "Backend will start on: http://localhost:5000"
echo "Frontend will start on: http://localhost:3000"
echo ""
echo "Opening terminals for backend and frontend..."
echo ""

# Backend
echo -e "${GREEN}Starting backend...${NC}"
cd backend
npm run dev > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
cd ..

sleep 2

# Frontend
echo -e "${GREEN}Starting frontend...${NC}"
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!

sleep 3

echo -e "\n${GREEN}✅ Services started!${NC}"
echo ""
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo ""
echo "📍 Access the application at: http://localhost:3000"
echo ""
echo "🧪 Test health check:"
echo "   curl http://localhost:5000/api/health"
echo ""
echo "📋 View backend logs:"
echo "   tail -f /tmp/backend.log"
echo ""
echo "📋 View frontend logs:"
echo "   tail -f /tmp/frontend.log"
echo ""
echo "⛔ To stop services:"
echo "   kill $BACKEND_PID $FRONTEND_PID"
echo ""
echo "📚 Read TESTING_GUIDE_v4.md for detailed testing instructions"
echo ""

# Keep script running
wait
