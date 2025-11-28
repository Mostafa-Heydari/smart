# 🚀 راهنمای اجرا با Docker

> **نکته مهم:** تمام داده‌های پروژه **داخل پوشه `database/`** ذخیره می‌شود. این پروژه **خود‌مختار و قابل انتقال** است.

## ✅ پیش‌نیاز‌ها

- **Docker Desktop** نصب شده باشد ([دانلود](https://www.docker.com/products/docker-desktop))
- **docker-compose** درون Docker گنجانده شده است

## 🎯 شروع سریع

### 1️⃣ اجرا با Docker (توصیه می‌شود)

```bash
# در پوشه اصلی پروژه:
docker-compose up -d

# منتظر 30 ثانیه تا تمام سرویس‌ها شروع شوند...
```

### 2️⃣ دسترسی به برنامه

| بخش | آدرس | توضیح |
|------|------|--------|
| **فرانت‌اند** | http://localhost:3000 | رابط کاربری |
| **بک‌اند API** | http://localhost:5000 | سرویس‌های API |
| **Database** | localhost:5432 | PostgreSQL |

### 3️⃣ ورود به سیستم

```
ایمیل: admin@smartroom.local
رمز: admin123
```

---

## 🛠️ دستورات مفید

```bash
# ✅ شروع تمام سرویس‌ها
docker-compose up -d

# 🔍 دیدن لاگ‌ها
docker-compose logs -f

# 📊 دیدن لاگ بک‌اند فقط
docker-compose logs -f backend

# ⏹️ متوقف کردن تمام سرویس‌ها
docker-compose down

# 🔄 شروع مجدد
docker-compose restart

# 🗑️ حذف تمام داده‌ها (احتیاط!)
docker-compose down -v

# 🏗️ بازسازی containers
docker-compose build --no-cache

# 📝 اجرای دستور در backend container
docker-compose exec backend npm run build

# 🔐 دسترسی به PostgreSQL
docker-compose exec postgres psql -U postgres -d smart_room_manager
```

---

## 📁 ساختار داده‌ها

```
database/
├── postgres_data/              # 📊 داده‌های PostgreSQL (خودکار ایجاد)
├── 001_initial_schema.sql     # ✅ ساختار اولیه
├── 002_audit_system.sql       # ✅ سیستم audit
├── 003_add_booking_participants.sql  # ✅ شرکت‌کنندگان رزرو
├── 004_create_rooms_and_equipment_tables.sql # ✅ اتاق‌ها و تجهیزات
└── 005_init_data.sql          # ✅ داده‌های نمونه و کاربران

```

---

## 🚀 انتقال به سرور دیگر

### مرحله 1: بسته‌بندی پروژه
```bash
# همه فایل‌های پروژه + database/postgres_data
zip -r smart-meeting-room.zip . -x "node_modules/*" ".git/*"
```

### مرحله 2: انتقال و استخراج
```bash
# بر روی سرور جدید
unzip smart-meeting-room.zip
```

### مرحله 3: اجرا
```bash
# فقط اجرا کنید - همه چیز خودکار است!
docker-compose up -d
```

---

## 🔧 تنظیمات قابل تغییر

فایل `.env` را ویرایش کنید:

```env
# تغییر پورت‌ها
PORT=5000                          # پورت بک‌اند
FRONTEND_PORT=3000                 # پورت فرانت‌اند
DB_PORT=5432                       # پورت دیتابیس

# تغییر اطلاعات دیتابیس
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=smart_room_manager

# تنظیمات JWT
JWT_SECRET=your_secret_key_here
JWT_EXPIRY=7d

# ایمیل (اختیاری)
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-app-password
```

سپس restart کنید:
```bash
docker-compose down
docker-compose up -d
```

---

## ✅ بررسی سلامت سرویس‌ها

```bash
# بررسی کلی
docker-compose ps

# بررسی database
docker-compose exec postgres psql -U postgres -d smart_room_manager -c "SELECT version();"

# بررسی backend
curl http://localhost:5000/api/health

# بررسی frontend
curl http://localhost:3000
```

---

## 🐛 رفع مشکلات

### مشکل: Port already in use
```bash
# تغییر PORT در .env یا استفاده از port دیگر
PORT=5001  # یا هر port دیگری
docker-compose down
docker-compose up -d
```

### مشکل: Database خراب شده
```bash
# حذف database و شروع مجدد
docker-compose down -v
docker-compose up -d
# Database خودکار دوباره ایجاد می‌شود
```

### مشکل: Container‌ها شروع نمی‌شوند
```bash
# مشاهده لاگ‌ها
docker-compose logs

# بازسازی
docker-compose build --no-cache
docker-compose up -d
```

---

## 📞 اطلاعات تماس

- **فرانت‌اند API**: `http://localhost:5000`
- **وضعیت سرویس**: `http://localhost:5000/api/health`
- **رابط کاربری**: `http://localhost:3000`

---

## ✨ ویژگی‌ها

✅ **خود‌مختار** - تمام داده‌ها داخل پوشه پروژه  
✅ **قابل انتقال** - کپی و جابجایی ساده  
✅ **صنعتی** - برای شرکت‌های بزرگ آماده  
✅ **خودکار** - بدون راه‌اندازی دستی  
✅ **ایمن** - پسورد‌های رمزنگاری شده  

---

**نسخه**: 1.0  
**تاریخ ایجاد**: 1403/09/01  
**حالت**: ✅ تولیدی آماده
