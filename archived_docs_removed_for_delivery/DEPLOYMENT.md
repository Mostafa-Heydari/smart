# 🚀 Deployment Guide

## Smart Meeting Room Manager - Complete Deployment Instructions

سامانه مدیریت هوشمند اتاق جلسات برای راه‌اندازی در هر محیط (Local, Server, Cloud)

---

## 📋 فهرست مطالب

1. [Prerequisites](#prerequisites)
2. [Quick Start](#quick-start)
3. [Local Development](#local-development)
4. [Production Deployment](#production-deployment)
5. [Docker Deployment](#docker-deployment)
6. [Configuration](#configuration)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### تمام پلتفرم‌ها:
- ✅ Git
- ✅ Docker & Docker Compose (برای containerized deployment)
- ✅ Node.js 18+ (برای development)
- ✅ PostgreSQL 12+ (برای database)

### Windows-specific:
- ✅ Docker Desktop for Windows
- ✅ PowerShell 5.0+
- ✅ WSL2 (اختیاری، برای بهتر performance)

### Linux/Mac:
- ✅ Docker Engine
- ✅ Docker Compose
- ✅ Bash shell

---

## Quick Start

### 🪟 Windows
```powershell
# Clone repository
git clone <repository-url>
cd smart-meeting-room-manager-(persian)\ (2)

# Run setup script
.\setup.ps1

# Access application
# Frontend: http://localhost:3000
# Backend:  http://localhost:5000
```

### 🐧 Linux/Mac
```bash
# Clone repository
git clone <repository-url>
cd smart-meeting-room-manager-(persian)\ (2)

# Make setup script executable
chmod +x setup.sh

# Run setup script
./setup.sh

# Access application
# Frontend: http://localhost:3000
# Backend:  http://localhost:5000
```

---

## Local Development

### بدون Docker (توسعه‌گران)

#### 1️⃣ Setup Database
```bash
# Start PostgreSQL
# Windows: Use Docker
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17-alpine

# macOS/Linux: Install PostgreSQL locally
brew install postgresql@15  # macOS
sudo apt-get install postgresql  # Ubuntu
```

#### 2️⃣ Configure Environment
```bash
# Create .env file
cp backend/.env.example backend/.env

# Edit backend/.env with your values:
# DB_HOST=localhost
# DB_PORT=5432
# JWT_SECRET=<generate-strong-key>
# GMAIL_USER=your-email@gmail.com
# GMAIL_PASSWORD=your-app-password
```

#### 3️⃣ Install Dependencies
```bash
# Frontend
npm install

# Backend
cd backend
npm install
cd ..
```

#### 4️⃣ Run Migrations
```bash
# Backend automatically runs migrations on startup
cd backend
npm run dev
```

#### 5️⃣ Start Services
```bash
# Terminal 1: Backend
cd backend
npm run dev  # http://localhost:5000

# Terminal 2: Frontend
npm run dev  # http://localhost:3000
```

---

## Production Deployment

### 🌍 Linux Server Deployment

#### 1️⃣ Prepare Server
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Nginx (reverse proxy)
sudo apt install -y nginx

# Install Docker (optional)
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

#### 2️⃣ Clone and Setup
```bash
# Clone repository
git clone <repository-url> /opt/smart-meeting-room
cd /opt/smart-meeting-room

# Create .env for production
cat > backend/.env << EOF
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_room_manager
DB_USER=postgres
DB_PASSWORD=$(openssl rand -base64 32)

JWT_SECRET=$(openssl rand -base64 32)
JWT_EXPIRY=30d

NODE_ENV=production
PORT=5000

FRONTEND_URL=https://your-domain.com
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-app-password
EOF

# Install dependencies
npm install
cd backend && npm install && npm run build && cd ..
```

#### 3️⃣ Setup Database
```bash
# Create PostgreSQL database
sudo -u postgres psql << SQL
CREATE DATABASE smart_room_manager;
CREATE USER smartroom WITH PASSWORD '$(openssl rand -base64 32)';
ALTER ROLE smartroom SET client_encoding TO 'utf8';
ALTER ROLE smartroom SET default_transaction_isolation TO 'read committed';
ALTER ROLE smartroom SET default_transaction_deferrable TO on;
ALTER ROLE smartroom SET default_transaction_read_only TO off;
GRANT ALL PRIVILEGES ON DATABASE smart_room_manager TO smartroom;
SQL

# Run migrations
psql -U smartroom -d smart_room_manager -f backend/src/migrations/001_initial_schema.sql
psql -U smartroom -d smart_room_manager -f backend/src/migrations/002_audit_system.sql
psql -U smartroom -d smart_room_manager -f backend/src/migrations/003_add_booking_participants.sql
psql -U smartroom -d smart_room_manager -f backend/src/migrations/004_create_rooms_and_equipment_tables.sql
```

#### 4️⃣ Setup Systemd Services

**Backend Service:**
```bash
sudo tee /etc/systemd/system/smart-meeting-backend.service > /dev/null << EOF
[Unit]
Description=Smart Meeting Room Manager - Backend
After=network.target postgresql.service

[Service]
Type=simple
User=nodejs
WorkingDirectory=/opt/smart-meeting-room/backend
ExecStart=/usr/bin/node /opt/smart-meeting-room/backend/dist/index.js
Restart=always
RestartSec=10

Environment="NODE_ENV=production"
Environment="PORT=5000"

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable smart-meeting-backend
sudo systemctl start smart-meeting-backend
```

**Frontend Service:**
```bash
sudo tee /etc/systemd/system/smart-meeting-frontend.service > /dev/null << EOF
[Unit]
Description=Smart Meeting Room Manager - Frontend
After=network.target

[Service]
Type=simple
User=nodejs
WorkingDirectory=/opt/smart-meeting-room
ExecStart=/usr/bin/npm run preview
Restart=always
RestartSec=10

Environment="NODE_ENV=production"

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable smart-meeting-frontend
sudo systemctl start smart-meeting-frontend
```

#### 5️⃣ Setup Nginx Reverse Proxy
```bash
sudo tee /etc/nginx/sites-available/smart-meeting > /dev/null << 'EOF'
upstream backend {
    server 127.0.0.1:5000;
}

upstream frontend {
    server 127.0.0.1:4173;
}

server {
    listen 80;
    server_name your-domain.com;
    client_max_body_size 50M;

    # Frontend
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API
    location /api {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/smart-meeting /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test and start Nginx
sudo nginx -t
sudo systemctl start nginx
sudo systemctl enable nginx
```

#### 6️⃣ Setup HTTPS (Let's Encrypt)
```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renew
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

---

## Docker Deployment

### 🐳 Docker Compose (Single Command Setup)

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration
nano .env

# Start all services
docker-compose up -d

# Check logs
docker-compose logs -f

# Stop services
docker-compose down
```

### 🐳 Docker Production Stack

```bash
# Build custom images
docker-compose -f docker-compose.yml build

# Push to registry (optional)
docker tag smart-meeting-frontend:latest your-registry/smart-meeting-frontend:latest
docker push your-registry/smart-meeting-frontend:latest

# Deploy on production
docker-compose -f docker-compose.yml up -d
```

---

## Configuration

### Environment Variables

#### Frontend (.env.local)
```env
VITE_API_URL=http://localhost:5000        # Backend URL
VITE_GEMINI_API_KEY=your_api_key          # Google Gemini API
```

#### Backend (.env)
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_room_manager
DB_USER=postgres
DB_PASSWORD=your_password

# Security
JWT_SECRET=strong-random-key              # Generate: openssl rand -base64 32
JWT_EXPIRY=7d

# Server
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://your-domain.com

# Email (Gmail App Password)
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-app-password

# SMS (Optional)
SMS_PROVIDER=kavenegar
SMS_API_KEY=your_sms_key
```

### Generate Strong Keys

```bash
# JWT Secret
openssl rand -base64 32

# Database Password
openssl rand -base64 16

# API Keys
head -c 32 /dev/urandom | base64
```

---

## Troubleshooting

### 🔴 Port Already in Use

```bash
# Windows
netstat -ano | findstr ":5000"
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :5000
kill -9 <PID>
```

### 🔴 Database Connection Failed

```bash
# Check PostgreSQL status
# Windows: Docker Dashboard
# Linux: sudo systemctl status postgresql

# Verify credentials
psql -h localhost -U postgres -d smart_room_manager

# Check migrations
docker-compose logs postgres
```

### 🔴 Email Not Sending

```bash
# Verify Gmail App Password
# 1. Enable 2FA on Google Account
# 2. Generate App Password: https://myaccount.google.com/apppasswords
# 3. Use 16-character password (no spaces in .env)

# Check logs
docker-compose logs backend
grep "خطا در ارسال ایمیل" backend/logs/*.log
```

### 🔴 Frontend Can't Connect to Backend

```bash
# Check API URL in .env.local
echo $VITE_API_URL

# Test API connectivity
curl http://localhost:5000/api/rooms

# Check CORS configuration
# Verify FRONTEND_URL in backend .env
```

---

## Monitoring & Maintenance

### View Logs
```bash
# Docker
docker-compose logs -f backend

# Systemd
sudo journalctl -u smart-meeting-backend -f

# Application logs
tail -f backend/logs/app.log
```

### Backup Database
```bash
# Local backup
pg_dump -U postgres smart_room_manager > backup_$(date +%Y%m%d).sql

# Docker backup
docker-compose exec postgres pg_dump -U postgres smart_room_manager > backup.sql
```

### Update Application
```bash
# Stop services
docker-compose down

# Pull latest code
git pull

# Rebuild containers
docker-compose build --no-cache

# Run migrations if needed
docker-compose exec postgres psql -U postgres -d smart_room_manager -f migrations/new_migration.sql

# Start services
docker-compose up -d
```

---

## Support

اگر سؤالی داشتید یا مشکلی برخورد کردید، لطفاً [issues](https://github.com/...) را بررسی کنید.

---

**Last Updated:** November 18, 2025  
**Version:** 4.1.0
