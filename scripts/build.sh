# scripts/build.sh
#!/bin/bash
# Build script for production deployment

set -e

echo "🔨 Building Smart Meeting Room Manager..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Frontend
echo -e "${YELLOW}📦 Building Frontend...${NC}"
npm run build
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Frontend build failed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Frontend built successfully${NC}"

# Backend
echo -e "${YELLOW}📦 Building Backend...${NC}"
cd backend

# Check dependencies
echo "Checking dependencies..."
npm ci

# TypeScript check
echo "Running TypeScript checks..."
npx tsc --noEmit
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ TypeScript check failed${NC}"
    exit 1
fi

# Build
npm run build
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Backend build failed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Backend built successfully${NC}"

cd ..

echo -e "${GREEN}✅ Build completed successfully!${NC}"
echo ""
echo "📊 Build Summary:"
echo "- Frontend: dist/ (ready for deployment)"
echo "- Backend: backend/dist/ (ready for deployment)"
echo ""
echo "Next steps:"
echo "1. cd backend"
echo "2. npm start  (development)"
echo "3. Or use Docker: docker-compose up -d"
