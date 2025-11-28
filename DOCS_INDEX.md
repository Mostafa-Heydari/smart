# 📚 راهنمای انتخاب فایل‌های مستندات

> **سریع‌ترین راه برای آغاز**

---

## 🎯 بر اساس نیاز خود انتخاب کنید:

### 1️⃣ **می‌خواهم فوراً شروع کنم**
👉 **شروع با:** [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md)

```bash
# دنبال کنید:
npm install
npm run dev              # Frontend
# (ترمینال 2)
cd backend && npm run dev # Backend
```

---

### 2️⃣ **می‌خواهم از Docker استفاده کنم**
👉 **شروع با:** [`DOCKER_SETUP.md`](./DOCKER_SETUP.md)

```bash
docker-compose up -d
# بیش‌تر!
```

---

### 3️⃣ **می‌خواهم برای شرکت دیگری انتقال دهم**
👉 **شروع با:** [`FINAL_DELIVERY.md`](./FINAL_DELIVERY.md)

```bash
# مراحل انتقال کامل
```

---

### 4️⃣ **می‌خواهم API مستندات ببینم**
👉 **شروع با:** [`backend/API_DOCUMENTATION.md`](./backend/API_DOCUMENTATION.md)

```
تمام endpoints API + examples
```

---

### 5️⃣ **می‌خواهم وضعیت پروژه را ببینم**
👉 **شروع با:** [`DELIVERY_SUMMARY.md`](./DELIVERY_SUMMARY.md)

```
خلاصه کامل + معیارهای کیفیت
```

---

### 6️⃣ **می‌خواهم معماری را فهمم**
👉 **شروع با:** [`README.md`](./README.md)

```
معماری کامل + Features + نحوه کار
```

---

## 📖 تمام فایل‌های مستندات

| فایل | مخاطب | زمان مطالعه |
|------|-------|-----------|
| **[QUICK_START.md](./QUICK_START.md)** | نیایندگان جدید | 5 دقیقه ⚡ |
| **[DEPLOYMENT_LOCAL.md](./DEPLOYMENT_LOCAL.md)** | توسعه‌دهندگان | 10 دقیقه 💻 |
| **[DOCKER_SETUP.md](./DOCKER_SETUP.md)** | DevOps / SRE | 15 دقیقه 🐳 |
| **[FINAL_DELIVERY.md](./FINAL_DELIVERY.md)** | مدیران پروژه | 20 دقیقه 📦 |
| **[DELIVERY_SUMMARY.md](./DELIVERY_SUMMARY.md)** | ذی‌نفعان | 10 دقیقه 📊 |
| **[README.md](./README.md)** | همه | 30 دقیقه 📚 |
| **[backend/API_DOCUMENTATION.md](./backend/API_DOCUMENTATION.md)** | توسعه‌دهندگان | 45 دقیقه 🔌 |

---

## 🚀 مسیرهای سریع

### **مسیر 1: من تازه‌کار هستم**
```
DEPLOYMENT_LOCAL.md → npm run dev → مشاهده UI
```
⏱️ **زمان:** 5-10 دقیقه

---

### **مسیر 2: من DevOps هستم**
```
DOCKER_SETUP.md → docker-compose up → بررسی services
```
⏱️ **زمان:** 10-15 دقیقه

---

### **مسیر 3: من API Developer هستم**
```
API_DOCUMENTATION.md → curl testing → Frontend Integration
```
⏱️ **زمان:** 15-30 دقیقه

---

### **مسیر 4: من مدیر پروژه هستم**
```
DELIVERY_SUMMARY.md → FINAL_DELIVERY.md → Transfer preparation
```
⏱️ **زمان:** 20-30 دقیقه

---

## 🔍 جستجو بر اساس سؤال

**"چطور می‌شود شروع کرد؟"**
→ [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md) - بخش "شروع سریع"

**"چطور Docker استفاده کنم؟"**
→ [`DOCKER_SETUP.md`](./DOCKER_SETUP.md) - تمام بخش

**"کدام API ها در دسترس هستند؟"**
→ [`backend/API_DOCUMENTATION.md`](./backend/API_DOCUMENTATION.md)

**"چطور برای انتقال آماده شوم؟"**
→ [`FINAL_DELIVERY.md`](./FINAL_DELIVERY.md) - بخش "مراحل انتقال"

**"وضعیت تحویل چیست؟"**
→ [`DELIVERY_SUMMARY.md`](./DELIVERY_SUMMARY.md)

**"ویژگی‌های کامل چیه؟"**
→ [`README.md`](./README.md)

---

## 💡 نکات مهمّ

### ✅ قبل از شروع:
- [ ] Python/Node.js نصب کردید؟
- [ ] Docker نصب کردید؟ (اختیاری)
- [ ] PostgreSQL نصب کردید؟ (اختیاری)

### ✅ حین اجرا:
- [ ] Frontend روی 3000 شروع شد؟
- [ ] Backend روی 5000 شروع شد؟
- [ ] Database متصل شد؟
- [ ] ورود ادمین کار می‌کند؟

### ✅ بعد از استقرار:
- [ ] تمام سرویس‌ها فعال‌اند؟
- [ ] Database Backup گرفتید؟
- [ ] رمز ادمین تغییر داد؟
- [ ] HTTPS فعال کردید؟

---

## 📞 سؤالات متداول

**Q: کجا باید شروع کنم؟**  
A: [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md) - "شروع سریع"

**Q: Docker لازم است؟**  
A: خیر! می‌توانید محلی اجرا کنید. [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md) را ببینید.

**Q: چطور برای انتقال آماده شوم؟**  
A: [`FINAL_DELIVERY.md`](./FINAL_DELIVERY.md) را دنبال کنید

**Q: کدام رمزها نیاز است؟**  
A: [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md) - "اطلاعات ورود"

**Q: کدام فایل‌های اهمیتی دارند؟**  
A: [`FINAL_DELIVERY.md`](./FINAL_DELIVERY.md) - "فایل‌های ضروری"

---

## 🎯 نتیجه

**انتخاب کنید:**

- 👉 **بگذار شروع کنم**: [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md)
- 👉 **بگذار Docker استفاده کنم**: [`DOCKER_SETUP.md`](./DOCKER_SETUP.md)
- 👉 **بگذار برای انتقال آماده شوم**: [`FINAL_DELIVERY.md`](./FINAL_DELIVERY.md)
- 👉 **بگذار کل پروژه را فهمم**: [`README.md`](./README.md)

---

**آماده برای شروع؟ بگو کدام مسیر انتخاب می‌کنی!** 🚀
