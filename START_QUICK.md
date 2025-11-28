# 🎉 **شروع سریع - Smart Meeting Room Manager**

---

## ⚡ 3 مرحله برای شروع فوری

### **1️⃣ Backend شروع کنید**
```bash
cd backend
npm install
npm run dev
# ✅ Backend شروع شد: http://localhost:5000
```

### **2️⃣ Frontend شروع کنید** (ترمینال دوم)
```bash
npm install
npm run dev
# ✅ Frontend شروع شد: http://localhost:3000
```

### **3️⃣ ورود کنید**
```
📧 ایمیل: admin@smartroom.local
🔑 رمز: admin123
```

---

## 🐳 یا استفاده از Docker

```bash
docker-compose up -d
# تمام! سرویس‌ها اجرا شدند

# مشاهده
http://localhost:3000  # Frontend
http://localhost:5000  # Backend
```

---

## 📚 دسترسی سریع

| نیاز | فایل | زمان |
|------|------|------|
| شروع فوری | این صفحه | 2 دقیقه |
| تنظیمات محلی | [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md) | 10 دقیقه |
| راهنمای Docker | [`DOCKER_SETUP.md`](./DOCKER_SETUP.md) | 15 دقیقه |
| آماده سازی انتقال | [`FINAL_DELIVERY.md`](./FINAL_DELIVERY.md) | 20 دقیقه |
| API مستندات | [`backend/API_DOCUMENTATION.md`](./backend/API_DOCUMENTATION.md) | 30 دقیقه |
| خلاصه تحویل | [`DELIVERY_SUMMARY.md`](./DELIVERY_SUMMARY.md) | 10 دقیقه |

---

## ✅ چک‌ لیست

- [ ] `npm install` کردید؟
- [ ] Backend روی 5000؟ (`curl http://localhost:5000/api/health`)
- [ ] Frontend روی 3000؟ (http://localhost:3000)
- [ ] Database متصل؟
- [ ] ورود ادمین کار کرد؟

---

## 🆘 مشکل دارید؟

| مشکل | راه حل |
|------|--------|
| Port مشغول | `PORT=5001 npm run dev` |
| Database خراب | `docker-compose down -v && docker-compose up -d` |
| Dependencies خراب | `rm -rf node_modules && npm install` |
| Build error | `npm run build` دوباره |

---

## 🎯 بعدی

1. [`DEPLOYMENT_LOCAL.md`](./DEPLOYMENT_LOCAL.md) را بخوانید
2. تمام features را اسپلور کنید
3. API مستندات را ببینید
4. برای انتقال آماده شوید

---

**🚀 حالا آماده هستید! شروع کنید!**
