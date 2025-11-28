# 🚀 Deployment & Production Guide

## استقرار نرم افزار برای شرکت‌ها

**نسخه:** 3.0.0 Enterprise Edition  
**آخرین بروز:** 16 نوامبر 2024

---

## 📋 Pre-Deployment Checklist

### **Database**
- [ ] PostgreSQL 12+ نصب‌شده
- [ ] Database backup strategy تعیین‌شده
- [ ] Connection pooling configured
- [ ] Encryption at rest enabled
- [ ] Regular backups scheduled

### **Security**
- [ ] JWT_SECRET تغییر داده‌شده (strong random)
- [ ] FRONTEND_URL به domain واقعی تغییر یافت
- [ ] HTTPS/SSL certificate obtained
- [ ] Firewall rules configured
- [ ] Rate limiting tested

### **Code**
- [ ] TypeScript build successful (0 errors)
- [ ] All tests passing
- [ ] Environment variables validated
- [ ] Sensitive data removed from code
- [ ] No console logs with sensitive data

### **Infrastructure**
- [ ] Server hardware adequate (2+ cores, 2GB+ RAM)
- [ ] Bandwidth sufficient
- [ ] Monitoring tools installed
- [ ] Logging service configured
- [ ] Backup storage available

---

## 🐳 Docker Deployment

### **Create Dockerfile**

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy application
COPY . .

# Build TypeScript
RUN npm run build

# Set environment
ENV NODE_ENV=production
ENV PORT=5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

EXPOSE 5000

CMD ["npm", "start"]
```

### **Create docker-compose.yml**

```yaml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: ${DB_USER:-postgres}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-postgres}
      POSTGRES_DB: ${DB_NAME:-smart_room_manager}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backend/src/migrations:/docker-entrypoint-initdb.d
    ports:
      - "${DB_PORT:-5432}:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER:-postgres}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - app-network

  # Node.js Backend
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: ${NODE_ENV:-production}
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: ${DB_NAME:-smart_room_manager}
      DB_USER: ${DB_USER:-postgres}
      DB_PASSWORD: ${DB_PASSWORD:-postgres}
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRY: ${JWT_EXPIRY:-7d}
      FRONTEND_URL: ${FRONTEND_URL}
      PORT: 5000
    ports:
      - "${BACKEND_PORT:-5000}:5000"
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - app-network
    restart: unless-stopped

  # Frontend (Optional - use separate deployment)
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    ports:
      - "${FRONTEND_PORT:-3000}:3000"
    networks:
      - app-network
    restart: unless-stopped

volumes:
  postgres_data:

networks:
  app-network:
    driver: bridge
```

### **Deploy with Docker**

```bash
# Build and start
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend

# Stop
docker-compose down

# With backup
docker-compose down -v  # ⚠️ Removes data!
```

---

## ☁️ Cloud Deployment Options

### **1. Heroku**

```bash
# Login
heroku login

# Create app
heroku create smart-meeting-room-manager

# Add PostgreSQL
heroku addons:create heroku-postgresql:standard-0

# Set environment variables
heroku config:set JWT_SECRET=your-secret-key
heroku config:set FRONTEND_URL=https://yourdomain.com
heroku config:set NODE_ENV=production

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

### **2. DigitalOcean App Platform**

```yaml
# .do/app.yaml
name: smart-meeting-room-manager
services:
- name: backend
  github:
    branch: main
    repo: your-username/smart-meeting-room-manager
  build_command: npm install && npm run build
  envs:
  - key: NODE_ENV
    value: production
  http_port: 5000
  
- name: database
  engine: POSTGRES
  version: "15"
```

### **3. AWS EC2**

```bash
# Launch EC2 instance (Ubuntu 22.04)
# SSH into instance
ssh -i key.pem ubuntu@instance-ip

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib

# Clone repository
git clone https://github.com/your-repo/smart-meeting-room-manager.git
cd smart-meeting-room-manager/backend

# Install dependencies
npm install

# Setup environment
nano .env
# Add your configuration

# Start with PM2
npm install -g pm2
pm2 start src/index.ts --name "backend"
pm2 save
pm2 startup
```

---

## 🔒 Security Configuration

### **HTTPS/SSL Setup**

```bash
# Using Let's Encrypt with Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --standalone -d yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
```

### **Firewall Rules**

```bash
# UFW (Ubuntu)
sudo ufw enable
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw allow 5000/tcp    # Backend (internal)
sudo ufw allow 5432/tcp    # PostgreSQL (internal only!)
```

### **Database Security**

```sql
-- Create database user with limited permissions
CREATE USER app_user WITH PASSWORD 'strong_password';

CREATE DATABASE smart_room_manager OWNER app_user;

-- Grant specific permissions
GRANT CONNECT ON DATABASE smart_room_manager TO app_user;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO app_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO app_user;

-- Restrict remote access
-- In postgresql.conf:
# listen_addresses = 'localhost'  # or specific IP
```

---

## 📊 Monitoring & Logging

### **PM2 Monitoring**

```bash
# Install PM2
npm install -g pm2

# Start app
pm2 start src/index.ts --name "backend"

# Enable monitoring
pm2 monitor

# Save startup script
pm2 save
pm2 startup
```

### **Structured Logging**

```typescript
// Use winston for production logging
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}
```

### **Health Check Endpoint**

```bash
# Monitor continuously
watch -n 5 'curl -s http://localhost:5000/api/health | jq'

# Or use monitoring service
curl -X GET https://yourdomain.com/api/health
```

---

## 🔄 CI/CD Pipeline

### **GitHub Actions**

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd backend
          npm ci
      
      - name: TypeScript Check
        run: cd backend && npm run type-check
      
      - name: Run tests
        run: cd backend && npm test
      
      - name: Build
        run: cd backend && npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: success()
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to production
        run: |
          # Your deployment command here
          # e.g., docker push, heroku deploy, etc.
```

---

## 📦 Database Backup Strategy

### **Daily Backups**

```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/backups"
DB_NAME="smart_room_manager"
DB_USER="postgres"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup
pg_dump -U $DB_USER $DB_NAME | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete

# Upload to S3 (optional)
aws s3 cp $BACKUP_DIR/backup_$DATE.sql.gz s3://your-bucket/backups/
```

### **Cron Job**

```bash
# Add to crontab
crontab -e

# Daily backup at 2 AM
0 2 * * * /path/to/backup.sh
```

---

## 🚨 Troubleshooting

### **Issue: Connection refused**
```bash
# Check if backend is running
ps aux | grep node

# Check logs
pm2 logs

# Verify port
netstat -tlnp | grep 5000
```

### **Issue: Database connection failed**
```bash
# Test PostgreSQL
psql -h localhost -U postgres -d smart_room_manager

# Check connection string
echo $DATABASE_URL

# Verify migrations ran
psql -d smart_room_manager -c "SELECT * FROM users;"
```

### **Issue: High memory usage**
```bash
# Check process memory
ps aux | grep node

# Enable memory monitoring
pm2 monitor

# Check for memory leaks
node --max-old-space-size=4096 app.js
```

---

## 📈 Performance Tuning

### **Database Optimization**

```sql
-- Create indexes on frequently queried columns
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_bookings_room_id ON bookings(room_id);
CREATE INDEX idx_bookings_start_date ON bookings(start_date);
CREATE INDEX idx_bookings_organizer_id ON bookings(organizer_id);

-- VACUUM and ANALYZE
VACUUM ANALYZE;
```

### **Node.js Optimization**

```javascript
// Use cluster mode for multi-core
const cluster = require('cluster');
const os = require('os');

if (cluster.isMaster) {
  const numCPUs = os.cpus().length;
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
} else {
  // Start app
  app.listen(PORT);
}
```

---

## ✅ Post-Deployment

- [ ] Test all API endpoints
- [ ] Verify database backups
- [ ] Monitor performance metrics
- [ ] Check security headers
- [ ] Validate HTTPS certificate
- [ ] Review logs for errors
- [ ] Test rate limiting
- [ ] Verify email notifications
- [ ] Create admin account
- [ ] Document admin credentials
- [ ] Setup monitoring alerts
- [ ] Plan disaster recovery

---

## 📞 Support

- 📖 Full documentation: `backend/API_DOCUMENTATION.md`
- 🔐 Security guide: `COMPREHENSIVE_AUDIT.md`
- 🏗️ Architecture: `DEVELOPMENT_PROGRESS.md`
- 🎯 Enterprise features: `ENTERPRISE_IMPROVEMENTS.md`

---

**نرم افزار اکنون برای استقرار در محیط Production آماده است! 🎉**
