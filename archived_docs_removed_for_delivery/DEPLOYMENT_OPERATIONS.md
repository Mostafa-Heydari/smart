# 🚀 نرم افزار مدیریت اتاق‌های جلسه هوشمند

## Deployment & Operations Guide

**Version:** 3.0.0 Enterprise Edition  
**Last Updated:** November 2024

---

## 📑 فهرست

1. [Quick Start](#quick-start)
2. [Docker Deployment](#docker-deployment)
3. [Manual Deployment](#manual-deployment)
4. [Cloud Deployment](#cloud-deployment)
5. [Operations](#operations)
6. [Troubleshooting](#troubleshooting)
7. [Security](#security)
8. [Performance](#performance)
9. [Backup & Recovery](#backup--recovery)
10. [Support](#support)

---

## 🚀 Quick Start

### **Prerequisites**
```bash
# Required
- Node.js 18+
- PostgreSQL 12+
- Docker & Docker Compose (for containerized deployment)
- Nginx (for production)

# Optional
- PM2 (for process management)
- AWS CLI (for S3 backups)
```

### **Local Development**

```bash
# 1. Clone repository
git clone https://github.com/your-repo/smart-meeting-room-manager.git
cd smart-meeting-room-manager

# 2. Setup environment
cp backend/.env.example backend/.env
# Edit backend/.env with your configuration

# 3. Install dependencies
npm install
cd backend && npm install && cd ..

# 4. Start development
npm run dev
# Backend: http://localhost:5000
# Frontend: http://localhost:5173

# 5. Build for production
npm run build
cd backend && npm run build && cd ..
```

### **Docker Quick Start**

```bash
# 1. Configure environment
cp backend/.env.example backend/.env
nano backend/.env

# 2. Start with Docker Compose
docker-compose up -d

# 3. Check status
docker-compose ps
docker-compose logs -f backend

# 4. Access application
# Frontend: http://localhost:3000
# Backend: http://localhost:5000
# API: http://localhost:5000/api
```

---

## 🐳 Docker Deployment

### **Using Docker Compose (Recommended)**

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Restart service
docker-compose restart backend
```

### **Manual Docker Build**

```bash
# Build backend image
cd backend
docker build -t smart-meeting-room-manager-backend:latest .

# Build frontend image
cd ..
docker build -f Dockerfile.frontend -t smart-meeting-room-manager-frontend:latest .

# Run backend
docker run -d \
  -e NODE_ENV=production \
  -e DB_HOST=postgres \
  -e JWT_SECRET=your-secret \
  -p 5000:5000 \
  --name backend \
  smart-meeting-room-manager-backend:latest

# Run frontend
docker run -d \
  -p 80:80 \
  --name frontend \
  smart-meeting-room-manager-frontend:latest
```

### **Docker Hub Push**

```bash
# Tag images
docker tag smart-meeting-room-manager-backend:latest your-username/smart-meeting-room-manager:backend-latest
docker tag smart-meeting-room-manager-frontend:latest your-username/smart-meeting-room-manager:frontend-latest

# Push to Docker Hub
docker push your-username/smart-meeting-room-manager:backend-latest
docker push your-username/smart-meeting-room-manager:frontend-latest
```

---

## 🖥️ Manual Deployment

### **Linux Server Setup (Ubuntu 22.04)**

```bash
# 1. Update system
sudo apt update && sudo apt upgrade -y

# 2. Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 3. Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib postgresql-client

# 4. Install Nginx
sudo apt install -y nginx

# 5. Install PM2 (process manager)
sudo npm install -g pm2

# 6. Clone application
cd /opt
sudo git clone https://github.com/your-repo/smart-meeting-room-manager.git
cd smart-meeting-room-manager

# 7. Setup environment
sudo cp backend/.env.example backend/.env
sudo nano backend/.env  # Edit with actual values

# 8. Install dependencies
npm install
cd backend && npm install && npm run build && cd ..
npm run build

# 9. Start backend with PM2
cd backend
pm2 start "npm start" --name "backend"
pm2 save
pm2 startup

# 10. Configure Nginx
sudo cp nginx.conf /etc/nginx/nginx.conf
sudo nginx -t
sudo systemctl restart nginx

# 11. Setup SSL with Let's Encrypt
sudo apt install -y certbot python3-certbot-nginx
sudo certbot certonly --nginx -d yourdomain.com
```

### **Database Setup**

```bash
# 1. Create database user
sudo -u postgres psql <<EOF
CREATE USER app_user WITH PASSWORD 'strong_password';
CREATE DATABASE smart_room_manager OWNER app_user;

-- Grant permissions
GRANT CONNECT ON DATABASE smart_room_manager TO app_user;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO app_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO app_user;
EOF

# 2. Run migrations
cd /opt/smart-meeting-room-manager/backend
psql -U app_user -d smart_room_manager -f src/migrations/001_initial_schema.sql

# 3. Verify
psql -U app_user -d smart_room_manager -c "SELECT version();"
```

---

## ☁️ Cloud Deployment

### **Heroku Deployment**

```bash
# 1. Install Heroku CLI
curl https://cli.heroku.com/install.sh | sh

# 2. Login
heroku login

# 3. Create app
heroku create smart-meeting-room-manager

# 4. Add PostgreSQL
heroku addons:create heroku-postgresql:standard-0

# 5. Set environment variables
heroku config:set JWT_SECRET=your-secret
heroku config:set FRONTEND_URL=https://your-app.herokuapp.com
heroku config:set NODE_ENV=production

# 6. Deploy
git push heroku main

# 7. View logs
heroku logs --tail
```

### **AWS EC2 Deployment**

```bash
# 1. Launch EC2 instance
# AMI: Ubuntu 22.04 LTS
# Instance: t3.medium (2 vCPU, 4GB RAM)
# Storage: 30GB gp3
# Security Group: Allow 22 (SSH), 80 (HTTP), 443 (HTTPS)

# 2. Connect and setup
ssh -i key.pem ubuntu@instance-ip

# 3. Run deployment script
curl -fsSL https://raw.githubusercontent.com/your-repo/smart-meeting-room-manager/main/scripts/deploy.sh | sudo bash

# 4. Assign Elastic IP (optional)
# For static IP address

# 5. Configure Route 53
# Point domain to Elastic IP
```

### **DigitalOcean Deployment**

```bash
# 1. Create Droplet
# Image: Ubuntu 22.04 LTS
# Size: $5/month (512MB) or higher
# Region: Choose closest to users

# 2. SSH into droplet
ssh root@your-droplet-ip

# 3. Run deployment script
curl -fsSL https://raw.githubusercontent.com/your-repo/smart-meeting-room-manager/main/scripts/deploy.sh | bash

# 4. Configure DNS
# Point domain to droplet IP
```

---

## 🛠️ Operations

### **Process Management (PM2)**

```bash
# Start application
pm2 start ecosystem.config.js

# Manage processes
pm2 list                    # List all processes
pm2 logs backend            # View logs
pm2 restart backend         # Restart
pm2 stop backend            # Stop
pm2 delete backend          # Remove

# Monitoring
pm2 monit                   # Dashboard
pm2 save                    # Save process list
pm2 startup                 # Enable auto-start on boot
```

### **Service Management (Systemd)**

```bash
# Check status
systemctl status smart-meeting-room-manager

# Control service
systemctl start smart-meeting-room-manager
systemctl stop smart-meeting-room-manager
systemctl restart smart-meeting-room-manager

# View logs
journalctl -u smart-meeting-room-manager -f

# Enable auto-start
systemctl enable smart-meeting-room-manager
```

### **Database Management**

```bash
# Connect to database
psql -U app_user -d smart_room_manager

# Useful queries
SELECT version();                          -- Check version
SELECT datname FROM pg_database;          -- List databases
\dt                                        -- List tables
VACUUM ANALYZE;                            -- Optimize
```

### **Monitoring & Logging**

```bash
# System resources
top              # CPU and memory
df -h            # Disk space
netstat -tlnp    # Network ports

# Application logs
tail -f /var/log/smart-meeting-room-manager/error.log
tail -f /var/log/smart-meeting-room-manager/combined.log

# Application health
curl http://localhost:5000/api/health
```

---

## 🔍 Troubleshooting

### **Backend Won't Start**

```bash
# Check logs
pm2 logs backend
journalctl -u smart-meeting-room-manager -n 50

# Check port is available
lsof -i :5000
netstat -tlnp | grep 5000

# Check environment variables
cat backend/.env | grep -v "^#"

# Test TypeScript compilation
cd backend
npx tsc --noEmit
```

### **Database Connection Issues**

```bash
# Test connection
psql -h localhost -U app_user -d smart_room_manager

# Check PostgreSQL is running
systemctl status postgresql

# Check connection string
echo $DATABASE_URL

# Check firewall
sudo ufw status
sudo ufw allow 5432/tcp
```

### **High Memory Usage**

```bash
# Check process memory
ps aux | grep node
ps aux | grep postgres

# Monitor with PM2
pm2 monitor

# Increase node memory
node --max-old-space-size=4096 app.js

# Check for memory leaks
npm audit --production
```

### **API Timeout Issues**

```bash
# Check backend is responding
curl -v http://localhost:5000/api/health

# Increase nginx timeout
# In nginx.conf:
# proxy_connect_timeout 60s;
# proxy_send_timeout 60s;
# proxy_read_timeout 60s;

# Check database queries
psql -d smart_room_manager -c "SELECT * FROM pg_stat_activity;"
```

---

## 🔐 Security

### **SSL/TLS Certificate**

```bash
# Using Let's Encrypt
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --nginx -d yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Verify
sudo certbot renew --dry-run
```

### **Firewall Configuration**

```bash
# UFW (Ubuntu)
sudo ufw enable
sudo ufw allow 22/tcp     # SSH
sudo ufw allow 80/tcp     # HTTP
sudo ufw allow 443/tcp    # HTTPS
sudo ufw allow 5432/tcp   # PostgreSQL (internal)

# iptables (advanced)
sudo iptables -A INPUT -p tcp --dport 5000 -s 127.0.0.1 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 5000 -j DROP
```

### **Secret Management**

```bash
# Never commit .env
echo ".env" >> .gitignore

# Use environment variables
export JWT_SECRET="your-secret"
export DB_PASSWORD="your-password"

# For production, use:
# - AWS Secrets Manager
# - HashiCorp Vault
# - Azure Key Vault
```

---

## 📈 Performance

### **Database Optimization**

```sql
-- Create indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_bookings_room_id ON bookings(room_id);
CREATE INDEX idx_bookings_start_date ON bookings(start_date);
CREATE INDEX idx_bookings_organizer_id ON bookings(organizer_id);

-- Analyze tables
ANALYZE;
VACUUM ANALYZE;

-- Monitor slow queries
SELECT query, calls, total_time, mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC LIMIT 10;
```

### **Node.js Optimization**

```javascript
// Use clustering
const cluster = require('cluster');
const os = require('os');

if (cluster.isMaster) {
  for (let i = 0; i < os.cpus().length; i++) {
    cluster.fork();
  }
} else {
  app.listen(PORT);
}
```

### **Nginx Caching**

```nginx
# In nginx.conf
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m max_size=1g;

location /api/ {
    proxy_cache api_cache;
    proxy_cache_valid 200 1h;
    proxy_cache_key "$scheme$request_method$host$request_uri";
}
```

---

## 💾 Backup & Recovery

### **Automated Backups**

```bash
# Run backup script
./scripts/backup.sh

# Schedule with cron
crontab -e
# Add: 0 2 * * * /opt/smart-meeting-room-manager/scripts/backup.sh

# Verify backups
ls -lh /var/backups/postgresql/
```

### **Restore from Backup**

```bash
# List available backups
ls -lh /var/backups/postgresql/

# Restore specific backup
gunzip -c /var/backups/postgresql/backup_20240101_020000.sql.gz | \
  psql -U app_user -d smart_room_manager

# Verify restore
psql -d smart_room_manager -c "SELECT COUNT(*) FROM users;"
```

---

## 📞 Support & Monitoring

### **Health Check**

```bash
# Run health check script
./scripts/health-check.sh

# Manual health check
curl http://localhost:5000/api/health
curl https://yourdomain.com/api/health
```

### **Useful Resources**

- 📖 **API Documentation**: `backend/API_DOCUMENTATION.md`
- 🔐 **Security Guide**: `COMPREHENSIVE_AUDIT.md`
- 🏗️ **Architecture**: `DEVELOPMENT_PROGRESS.md`
- 🎯 **Enterprise Features**: `ENTERPRISE_IMPROVEMENTS.md`

### **Contact**

- GitHub Issues: https://github.com/your-repo/issues
- Email Support: support@yourdomain.com
- Documentation: https://docs.yourdomain.com

---

## 📋 Pre-Launch Checklist

- [ ] Database backups configured
- [ ] SSL certificate obtained
- [ ] Firewall rules applied
- [ ] Environment variables set correctly
- [ ] Admin account created
- [ ] Email service configured
- [ ] Monitoring tools active
- [ ] Rate limiting tested
- [ ] All tests passing
- [ ] Documentation updated
- [ ] Team trained on operations

---

**نرم افزار شما برای استقرار در محیط تولید آماده است! 🎉**

برای کمک و پشتیبانی با تیم development تماس بگیرید.
