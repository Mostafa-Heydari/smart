# 🚀 راهنمای اجرا - با و بدون Docker

> **حالت موجود:** نرم‌افزار **خود‌مختار و داخل‌پوشه‌ای** است ✅

---

## ✨ دو راه برای اجرا

### 🐳 **راه اول: Docker (توصیه شده)**

**پیش‌نیاز:**
- Docker Desktop نصب شده ([دانلود](https://www.docker.com/products/docker-desktop))

**دستورات:**
```bash
# شروع تمام سرویس‌ها
docker-compose up -d

# مشاهده لاگ‌ها
docker-compose logs -f

# متوقف کردن
docker-compose down
```

**مزایا:**
✅ خودکار و سریع  
✅ محیط یکپارچه  
✅ بدون نصب سیستمی  

---

### 💻 **راه دوم: اجرای مستقیم (Local)**

اگر Docker Desktop ندارید، می‌توانید مستقیم اجرا کنید:

#### **1️⃣ PostgreSQL نصب و شروع**

```bash
# PostgreSQL باید روی سیستم نصب شده باشد
# نیویورک
```

یا از پروژه داخل **scripts** استفاده کنید:

```bash
# شروع PostgreSQL سرویس
net start postgresql-x64-17

# یا با اسکریپت
powershell -ExecutionPolicy Bypass -File .\start-postgres-direct.ps1

# Setup Database
powershell -ExecutionPolicy Bypass -File .\setup-database.ps1
```

#### **2️⃣ Backend شروع کنید**

```bash
cd backend

# نصب dependencies
npm install

# Build
npm run build

# اجرا
npm run dev
```

**Backend شروع می‌شود روی:** `http://localhost:5000`

#### **3️⃣ Frontend شروع کنید** (ترمینال جدید)

```bash
# در پوشه ریشه پروژه
npm install
npm run dev
```

**Frontend شروع می‌شود روی:** `http://localhost:3000`

---

## 🔗 دسترسی

| بخش | آدرس | وضعیت |
|------|------|--------|
| **Fron tend** | http://localhost:3000 | ✅ |
| **Backend** | http://localhost:5000 | ✅ |
| **API Health** | http://localhost:5000/api/health | ✅ |
| **Database** | localhost:5432 | ✅ |

---

## 🔐 اطلاعات ورود

```
ایمیل: admin@smartroom.local
رمز: admin123
```

---

## 📁 مهم‌ترین پوشه‌ها

```
project/
├── backend/              # 🔧 کد Node.js + Express
├── database/             # 📊 فایل‌های Migration + داده PostgreSQL
├── src/                  # 🎨 کد React TypeScript
├── components/           # 📦 کامپوننت‌های React
├── docker-compose.yml    # 🐳 Docker config
└── .env                  # ⚙️ تنظیمات (نمی‌فرستید!)
```

---

## ✅ چک‌لیست اجرا

- [ ] PostgreSQL شروع شده
- [ ] Backend شروع شده (پورت 5000)
- [ ] Frontend شروع شده (پورت 3000)
- [ ] ورود به `admin@smartroom.local / admin123`
- [ ] داشبورد ادمین نمایان است

---

## 🚀 انتقال به سرور دیگر

**تنها کاری که نیاز است:**

1. پوشه کامل پروژه را کپی کنید
2. `docker-compose up -d` را اجرا کنید
3. پایان!

**همه چیز داخل پوشه است - کاملاً خود‌مختار** ✅

---

## 📞 تماس‌گیری سریع

**Docker برخی خطاهای رایج:**

```bash
# Port already in use
# حل: تغییر PORT در .env

# Database خراب شده
docker-compose down -v  # (داده‌ها حذف می‌شود)
docker-compose up -d

# Container‌ها شروع نمی‌شوند
docker-compose logs      # مشاهده خطاها
docker-compose rebuild   # بازسازی
```

---

**ساخته شده با ❤️ برای شرکت‌های بزرگ**
