#!/bin/bash

# Smart Meeting Room Manager - Complete Setup Script
# This script initializes the entire system for first-time use

set -e  # Exit on error

echo "======================================"
echo "🚀 Smart Meeting Room Manager"
echo "Complete System Setup"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "${BLUE}📋 Checking prerequisites...${NC}"

if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed. Please install Docker Compose first.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Docker and Docker Compose are installed${NC}"
echo ""

# Create environment files if they don't exist
echo -e "${BLUE}📝 Setting up environment files...${NC}"

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}Creating .env file...${NC}"
    cat > .env << 'EOF'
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
EOF
    echo -e "${GREEN}✅ .env file created${NC}"
else
    echo -e "${GREEN}✅ .env file already exists${NC}"
fi

if [ ! -f ".env.local" ]; then
    echo -e "${YELLOW}Creating .env.local file...${NC}"
    cat > .env.local << 'EOF'
GEMINI_API_KEY=
VITE_API_URL=http://localhost:5000
EOF
    echo -e "${GREEN}✅ .env.local file created${NC}"
else
    echo -e "${GREEN}✅ .env.local file already exists${NC}"
fi

echo ""

# Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"

if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing frontend dependencies...${NC}"
    npm install
    echo -e "${GREEN}✅ Frontend dependencies installed${NC}"
else
    echo -e "${GREEN}✅ Frontend dependencies already exist${NC}"
fi

if [ ! -d "backend/node_modules" ]; then
    echo -e "${YELLOW}Installing backend dependencies...${NC}"
    cd backend
    npm install
    cd ..
    echo -e "${GREEN}✅ Backend dependencies installed${NC}"
else
    echo -e "${GREEN}✅ Backend dependencies already exist${NC}"
fi

echo ""

# Build backend TypeScript
echo -e "${BLUE}🔨 Building backend...${NC}"
cd backend
npm run build
cd ..
echo -e "${GREEN}✅ Backend built successfully${NC}"

echo ""

# Start services with Docker Compose
echo -e "${BLUE}🐳 Starting Docker services...${NC}"
docker-compose up -d

# Wait for services to be ready
echo -e "${YELLOW}⏳ Waiting for services to be ready...${NC}"
sleep 10

# Check if PostgreSQL is ready
echo -e "${BLUE}🔍 Checking database connection...${NC}"
until docker exec smart-meeting-db psql -U postgres -d smart_room_manager -c "SELECT 1" &>/dev/null; do
    echo -e "${YELLOW}Waiting for database...${NC}"
    sleep 2
done
echo -e "${GREEN}✅ Database is ready${NC}"

# Run database migrations
echo -e "${BLUE}🗄️ Running database migrations...${NC}"
docker exec smart-meeting-db psql -U postgres -d smart_room_manager << 'SQL'
-- Migration 001: Initial Schema
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    department VARCHAR(100),
    role VARCHAR(50) DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    capacity INTEGER NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id),
    user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    description TEXT,
    is_recurring BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(255) NOT NULL,
    entity_type VARCHAR(100),
    entity_id UUID,
    changes JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_bookings_room_id ON bookings(room_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_start_time ON bookings(start_time);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

-- Insert sample rooms (Persian names)
INSERT INTO rooms (name, capacity, description, image_url, is_active)
VALUES
    ('اتاق خلیج فارس', 10, 'اتاقی بزرگ و مجهز، مناسب برای جلسات رسمی', 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1632&q=80', true),
    ('اتاق البرز', 6, 'اتاقی با اندازه متوسط و نور طبیعی عالی', 'https://images.unsplash.com/photo-1560439514-4e9413603b63?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80', true),
    ('اتاق زاگرس', 4, 'یک اتاق کوچک و دنج برای جلسات سریع', 'https://images.unsplash.com/photo-1590487988256-5ed24d573853?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80', true),
    ('اتاق کاسپین', 20, 'بزرگترین اتاق مجموعه، مناسب برای ارائه‌های مهم', 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?ixlib=rb-4.0.3&auto=format&fit=crop&w=1548&q=80', true)
ON CONFLICT (name) DO NOTHING;

-- Insert test user
INSERT INTO users (name, email, password_hash, phone, department, role, is_active)
VALUES ('تست کاربر', 'test@example.com', '$2a$10$g5sCV3THrS1ZeNXdvQ7yDubg5My3z47GgVHxht/4MuVJgE7eK/Qha', '09123456789', 'آی‌تی', 'user', true)
ON CONFLICT (email) DO NOTHING;

SELECT 'Database initialized successfully!' as status;
SQL

echo -e "${GREEN}✅ Database migrations completed${NC}"

echo ""
echo -e "${BLUE}✅ System is ready!${NC}"
echo ""
echo "======================================"
echo "🎉 Setup Complete!"
echo "======================================"
echo ""
echo -e "${GREEN}Services running:${NC}"
echo "  📱 Frontend:  ${BLUE}http://localhost:3000${NC}"
echo "  🔌 Backend:   ${BLUE}http://localhost:5000${NC}"
echo "  🗄️  Database:  ${BLUE}localhost:5432${NC}"
echo ""
echo -e "${YELLOW}📝 Important:${NC}"
echo "  1. Update .env with your Gmail and API credentials"
echo "  2. Change JWT_SECRET to a strong random value"
echo "  3. Test email sending by creating a booking"
echo ""
echo -e "${BLUE}Commands:${NC}"
echo "  View logs:       ${YELLOW}docker-compose logs -f${NC}"
echo "  Stop services:   ${YELLOW}docker-compose down${NC}"
echo "  Restart:         ${YELLOW}docker-compose restart${NC}"
echo ""
