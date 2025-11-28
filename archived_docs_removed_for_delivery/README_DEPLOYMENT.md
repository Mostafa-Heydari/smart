# 📦 Self-Contained Deployment Package

## Smart Meeting Room Manager - Production Ready

**سیستم کاملاً مستقل و Ready برای انتقال به هر سرور**

---

## ✅ What's Included (تمام مواردی که لازم است)

```
smart-meeting-room-manager/
├── frontend/                      # React TypeScript App
├── backend/                       # Express TypeScript API
├── docker-compose.yml            # 🐳 Complete Docker setup
├── Dockerfile                    # Frontend container
├── backend/Dockerfile            # Backend container
├── setup.sh                       # 🐧 Linux/macOS setup
├── setup.ps1                     # 🪟 Windows setup
├── .env.example                  # Frontend env template
├── .env.local.example            # Local dev env template
├── backend/.env.example          # Backend env template
├── QUICK_SETUP.md               # ⚡ Quick start guide
├── DEPLOYMENT.md                # 📖 Full deployment docs
├── README.md                    # Project overview
└── node_modules/                # All dependencies included
```

---

## 🚀 One-Command Deployment

### Windows
```powershell
.\setup.ps1
```

### Linux / macOS
```bash
chmod +x setup.sh
./setup.sh
```

**That's it!** سیستم کامل با تمام سرویس‌ها بالا می‌آید:
- ✅ PostgreSQL Database
- ✅ Backend API (Express)
- ✅ Frontend (React)
- ✅ All migrations applied
- ✅ Sample data inserted

---

## 🔑 Configuration

### Before First Use

**1. Create `.env` from template:**
```bash
cp backend/.env.example backend/.env
cp .env.local.example .env.local
```

**2. Edit `.env` with your values:**
```env
# 🔐 CHANGE THESE!
JWT_SECRET=<generate-strong-key>
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-app-password

# 🌍 CHANGE FOR PRODUCTION
FRONTEND_URL=https://your-domain.com
VITE_API_URL=https://api.your-domain.com
```

**3. Generate Strong Key:**
```bash
# macOS/Linux
openssl rand -base64 32

# Windows PowerShell
[System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes([System.Guid]::NewGuid().ToString()))
```

---

## 📊 System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  User's Browser                         │
│              (http://localhost:3000)                    │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│           Frontend (React + TypeScript)                 │
│    - User Interface                                     │
│    - Room Booking System                               │
│    - Admin Dashboard                                   │
└────────────────────┬────────────────────────────────────┘
                     │
           HTTP/REST │ (JSON API)
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│        Backend API (Express + TypeScript)               │
│    - RESTful Endpoints                                 │
│    - Authentication & Authorization                    │
│    - Business Logic                                    │
│    - Email Notifications                              │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ TCP Connection
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│      Database (PostgreSQL)                              │
│    - Users                                             │
│    - Rooms & Equipment                                 │
│    - Bookings                                          │
│    - Audit Logs                                        │
└─────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow

### How It Works:

1. **User** opens browser → http://localhost:3000
2. **Frontend** loads React app with TypeScript
3. **Frontend** calls Backend API → http://localhost:5000/api
4. **Backend** processes request (authentication, validation)
5. **Backend** queries PostgreSQL database
6. **Database** returns data
7. **Backend** returns JSON response to Frontend
8. **Frontend** renders UI with data
9. **Optional:** Backend sends email notifications

---

## 📂 File Structure Explanation

### Root Level (`/`)
- `package.json` - Frontend dependencies
- `vite.config.ts` - Frontend bundler config
- `tsconfig.json` - TypeScript config
- `index.html` - Main HTML template
- `docker-compose.yml` - Docker orchestration
- `.env.local` - Your local secrets (DON'T COMMIT)

### Backend (`/backend`)
- `package.json` - Backend dependencies
- `src/index.ts` - Application entry point
- `src/routes/` - API endpoints
- `src/middleware/` - Express middleware
- `src/migrations/` - Database migrations
- `.env` - Backend configuration

### Frontend (`/`)
- `src/` - TypeScript + React code
- `components/` - React components
- `hooks/` - Custom React hooks
- `services/` - API client services
- `utils/` - Helper functions
- `contexts/` - React Context providers

---

## 🐳 Docker Services

### What Docker Containers Run:

1. **postgres** (Database)
   - Port: 5432
   - Volume: `postgres_data` (persistent)
   - Health check: Every 10 seconds

2. **backend** (API Server)
   - Port: 5000
   - Depends on: postgres
   - Auto-restart: on failure
   - Health check: Every 30 seconds

3. **frontend** (Web App)
   - Port: 3000
   - Depends on: backend
   - Auto-restart: on failure
   - Health check: Every 30 seconds

---

## 🔐 Security Features

### Built-in:
✅ JWT Authentication  
✅ Password Hashing (bcryptjs)  
✅ CORS Protection  
✅ Rate Limiting  
✅ SQL Injection Prevention  
✅ Environment Variables (no hardcoding)  
✅ HTTPS Ready  

### You Should Add:
⚠️ Strong JWT_SECRET in .env  
⚠️ Change default database password  
⚠️ SSL Certificate (Let's Encrypt)  
⚠️ Firewall rules  
⚠️ Regular backups  

---

## 📝 Important Files

### Do Not Commit:
```
.env                  ← Server secrets
.env.local           ← Local secrets
node_modules/        ← Dependencies (regenerated from package.json)
dist/                ← Build output
backend/dist/        ← Build output
```

### Always Commit:
```
.env.example         ← Template for others
.env.local.example   ← Template for others
package.json         ← Dependencies list
package-lock.json    ← Exact versions
src/                 ← Source code
backend/src/         ← Source code
```

---

## 🚀 Production Checklist

Before deploying to production:

- [ ] Update JWT_SECRET (use strong random key)
- [ ] Set GMAIL_USER and GMAIL_PASSWORD
- [ ] Change FRONTEND_URL to your domain
- [ ] Set NODE_ENV=production
- [ ] Generate SSL certificate (HTTPS)
- [ ] Setup database backups
- [ ] Monitor logs and errors
- [ ] Test email notifications
- [ ] Test all API endpoints
- [ ] Setup monitoring/alerting
- [ ] Document custom configurations
- [ ] Create admin account
- [ ] Test disaster recovery

---

## 🆘 Common Issues & Solutions

### Issue: "Port 5000 already in use"
```bash
# Find and kill the process
# Windows: netstat -ano | findstr ":5000" && taskkill /PID <PID> /F
# Linux: lsof -i :5000 && kill -9 <PID>
```

### Issue: "Database connection refused"
```bash
# Ensure PostgreSQL is running
docker-compose ps postgres
docker-compose logs postgres
```

### Issue: "Frontend can't reach API"
```bash
# Check VITE_API_URL in .env.local
# Must match backend FRONTEND_URL in backend/.env
```

### Issue: "Email not sending"
```bash
# Check Gmail App Password (16 chars, no spaces)
# Enable 2FA on Google Account first
# Generate new App Password if it's old
```

---

## 📊 Monitoring

### View Logs:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f postgres

# Follow live
docker-compose logs -f --tail=100
```

### Check Status:
```bash
# All containers
docker-compose ps

# Resource usage
docker stats

# Network
docker network ls
```

---

## 🔄 Update & Maintenance

### Update Application:
```bash
# Stop services
docker-compose down

# Pull latest code
git pull

# Rebuild containers
docker-compose build --no-cache

# Start again
docker-compose up -d
```

### Backup Database:
```bash
# Create backup
docker-compose exec postgres pg_dump -U postgres smart_room_manager > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore from backup
docker-compose exec -T postgres psql -U postgres smart_room_manager < backup.sql
```

### Restart Services:
```bash
# Restart all
docker-compose restart

# Restart specific
docker-compose restart backend
docker-compose restart postgres
```

---

## 📖 Documentation

- **[QUICK_SETUP.md](./QUICK_SETUP.md)** - Fast start guide
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Detailed deployment
- **[README.md](./README.md)** - Project overview

---

## ✨ What Makes This Self-Contained

### ✅ Complete:
- Database schema + migrations included
- Sample data pre-configured
- All dependencies declared in package.json
- Environment templates provided
- Setup automation included
- Docker containers included

### ✅ Portable:
- No hardcoded paths
- No absolute file references
- Configuration via environment variables
- Works on any OS (Windows/Linux/macOS)
- Can move folder anywhere and it works

### ✅ Production-Ready:
- Security best practices implemented
- Error handling and logging
- Database transactions
- Rate limiting
- CORS protection
- Health checks included

### ✅ Easy to Deploy:
- Single command setup script
- Docker Compose for orchestration
- Automatic database initialization
- Systemd service templates
- Nginx configuration examples

---

## 🎯 Next Steps

1. **Setup:** Run `./setup.ps1` (Windows) or `./setup.sh` (Linux/macOS)
2. **Configure:** Edit `.env` with your credentials
3. **Test:** Open http://localhost:3000
4. **Deploy:** Follow [DEPLOYMENT.md](./DEPLOYMENT.md) for production
5. **Monitor:** Check logs: `docker-compose logs -f`

---

## 💬 Support

**فارسی پشتیبانی دستیاب است!**

اگر سؤالی دارید:
1. ببینید [DEPLOYMENT.md](./DEPLOYMENT.md)
2. چک کنید logs: `docker-compose logs`
3. کمک بخواهید: Open GitHub issue

---

**Everything you need is in this folder.** 📦  
**جابجا کنید، کپی کنید، راه‌اندازی کنید!** 🚀

**Last Updated:** November 18, 2025  
**Status:** ✅ Production Ready
