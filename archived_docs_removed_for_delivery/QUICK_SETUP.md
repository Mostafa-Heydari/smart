# ⚡ Quick Setup Guide

سامانه مدیریت هوشمند اتاق جلسات - شروع سریع

---

## 🎯 3 مرحله برای شروع

### مرحله 1️⃣: Clone Repository
```bash
git clone <repository-url>
cd smart-meeting-room-manager
```

### مرحله 2️⃣: Run Setup Script

**Windows (PowerShell):**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\setup.ps1
```

**Linux/macOS (Bash):**
```bash
chmod +x setup.sh
./setup.sh
```

### مرحله 3️⃣: Access Application
- 📱 **Frontend:** http://localhost:3000
- 🔌 **Backend API:** http://localhost:5000
- 🗄️ **Database:** localhost:5432

---

## 🔧 Configuration (Important!)

تا قبل از استفاده production، این موارد را تنظیم کنید:

### 1. Edit `.env` file
```bash
nano .env
```

**بروز رسانی این موارد:**
```env
JWT_SECRET=<generate-strong-key>  # عوض کنید!
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-app-password
```

### 2. Generate Strong JWT Secret
```bash
# macOS/Linux
openssl rand -base64 32

# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { [byte](Get-Random -Maximum 256) }))
```

### 3. Setup Gmail (برای ارسال ایمیل)
1. رفتن به: https://myaccount.google.com/apppasswords
2. 2FA فعال کنید
3. App Password بسازید
4. آن را در `.env` قرار دهید (بدون فاصله)

---

## 📝 Test User

**Email:** test@example.com  
**Password:** password

---

## 🆘 Troubleshooting

### ❌ Port Already in Use
```bash
# Windows
netstat -ano | findstr ":5000"
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :5000
kill -9 <PID>
```

### ❌ Database Connection Failed
```bash
# Check if Docker is running
docker ps

# Restart database
docker-compose restart postgres
```

### ❌ Email Not Sending
```bash
# Check logs
docker-compose logs backend | grep -i "خطا"

# Verify credentials
echo $GMAIL_USER
```

---

## 📚 More Information

- 📖 [Full Deployment Guide](./DEPLOYMENT.md)
- 🏗️ [Architecture Guide](./ARCHITECTURE.md)
- 🐛 [Troubleshooting Guide](./TROUBLESHOOTING.md)

---

## 🚀 Next Steps

- [ ] Configure `.env` with your credentials
- [ ] Test email sending
- [ ] Create admin user
- [ ] Add your API keys (Gemini, SMS, etc.)
- [ ] Deploy to production

---

**دوباره خواهیم دید!** 👋
