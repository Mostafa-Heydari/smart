/**
 * EMAIL TEMPLATES - قالب‌های ایمیل
 * تمام قالب‌ها شامل امضا ثابت هستند
 */

import { generateEmailSignature } from './emailSignature';

export const EMAIL_TEMPLATES = {
  /**
   * قالب تأیید ثبت‌نام
   */
  confirmRegistration: (userName: string, email: string, tempPassword: string): string => {
    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; }
          body {
            font-family: 'Tahoma', 'B Nazanin', serif;
            direction: rtl;
            background-color: #f5f5f5;
            line-height: 1.6;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #2563eb, #1e40af);
            color: white;
            padding: 30px 20px;
            text-align: center;
          }
          .header h1 {
            font-size: 28px;
            margin-bottom: 10px;
            font-weight: bold;
          }
          .content {
            padding: 30px 20px;
          }
          .greeting {
            font-size: 16px;
            color: #374151;
            margin-bottom: 20px;
          }
          .info-box {
            background-color: #f0f9ff;
            border-right: 4px solid #2563eb;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
          }
          .info-box p {
            margin: 8px 0;
            color: #1f2937;
          }
          .label {
            font-weight: bold;
            color: #1e40af;
          }
          .password {
            background-color: #fef3c7;
            padding: 10px 15px;
            border-radius: 5px;
            font-family: 'Courier New', monospace;
            direction: ltr;
            margin: 5px 0;
            word-break: break-all;
          }
          .action-button {
            display: inline-block;
            background: linear-gradient(135deg, #2563eb, #1e40af);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
            font-weight: bold;
          }
          .footer-notes {
            background-color: #f9fafb;
            padding: 15px;
            font-size: 13px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
          }
          .signature {
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>خوش آمدید! 🎉</h1>
            <p>حساب کاربری شما در سیستم مدیریت اتاق‌های جلسات ایجاد شد</p>
          </div>

          <div class="content">
            <p class="greeting">سلام <strong>${userName}</strong>!</p>
            
            <p>حساب کاربری شما با موفقیت در سیستم Smart Meeting Room Manager ایجاد شده است. اطلاعات ورود شما به شرح زیر است:</p>

            <div class="info-box">
              <p><span class="label">📧 ایمیل:</span> ${email}</p>
              <p><span class="label">🔑 رمز عبور موقت:</span></p>
              <div class="password">${tempPassword}</div>
              <p style="color: #dc2626; font-weight: bold; margin-top: 10px;">⚠️ لطفاً بعد از ورود، رمز عبور را تغییر دهید</p>
            </div>

            <p style="margin-top: 20px;">برای ورود به سیستم:</p>
            <a href="http://localhost:3000" class="action-button">ورود به سیستم</a>

            <div class="footer-notes">
              <p>✓ این ایمیل به صورت خودکار ارسال شده است</p>
              <p>✓ از این ایمیل پاسخ ندهید</p>
              <p>✓ اگر سوالی دارید، با مدیر سیستم تماس بگیرید</p>
            </div>

            <div class="signature">
              ${generateEmailSignature()}
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * قالب تأیید بکنگ
   */
  confirmBooking: (userName: string, roomName: string, date: string, time: string, duration: number): string => {
    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; }
          body {
            font-family: 'Tahoma', 'B Nazanin', serif;
            direction: rtl;
            background-color: #f5f5f5;
            line-height: 1.6;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #059669, #047857);
            color: white;
            padding: 30px 20px;
            text-align: center;
          }
          .header h1 {
            font-size: 28px;
            margin-bottom: 10px;
            font-weight: bold;
          }
          .content {
            padding: 30px 20px;
          }
          .booking-details {
            background-color: #ecfdf5;
            border-right: 4px solid #059669;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
          }
          .booking-details p {
            margin: 10px 0;
            color: #1f2937;
          }
          .label {
            font-weight: bold;
            color: #047857;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin: 15px 0;
          }
          .info-item {
            background: #f0fdf4;
            padding: 10px;
            border-radius: 5px;
          }
          .footer-notes {
            background-color: #f9fafb;
            padding: 15px;
            font-size: 13px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
          }
          .signature {
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>بکنگ تأیید شد! ✅</h1>
            <p>درخواست رزرو اتاق با موفقیت ثبت شد</p>
          </div>

          <div class="content">
            <p>سلام <strong>${userName}</strong>!</p>
            
            <p>بکنگ شما با موفقیت تأیید شد. جزئیات رزرو:</p>

            <div class="booking-details">
              <div class="info-grid">
                <div class="info-item">
                  <p><span class="label">🏢 اتاق:</span><br/>${roomName}</p>
                </div>
                <div class="info-item">
                  <p><span class="label">📅 تاریخ:</span><br/>${date}</p>
                </div>
                <div class="info-item">
                  <p><span class="label">🕐 ساعت:</span><br/>${time}</p>
                </div>
                <div class="info-item">
                  <p><span class="label">⏱️ مدت:</span><br/>${duration} دقیقه</p>
                </div>
              </div>
            </div>

            <p style="margin-top: 20px; color: #059669; font-weight: bold;">📝 لطفاً یادداشت کنید:</p>
            <ul style="margin: 10px 0 0 20px; color: #4b5563;">
              <li>لطفاً 5 دقیقه قبل از ساعت رزرو شده حاضر شوید</li>
              <li>اگر نتوانستید از رزرو خود استفاده کنید، آن را لغو کنید</li>
              <li>در صورت نیاز به تغییر، با مدیر تماس بگیرید</li>
            </ul>

            <div class="footer-notes">
              <p>✓ اطلاعات رزرو در سیستم ثبت شده است</p>
              <p>✓ می‌توانید به هر زمان رزرو خود را مشاهده کنید</p>
            </div>

            <div class="signature">
              ${generateEmailSignature()}
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * قالب رد بکنگ
   */
  rejectBooking: (userName: string, roomName: string, date: string, reason: string): string => {
    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; }
          body {
            font-family: 'Tahoma', 'B Nazanin', serif;
            direction: rtl;
            background-color: #f5f5f5;
            line-height: 1.6;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #dc2626, #991b1b);
            color: white;
            padding: 30px 20px;
            text-align: center;
          }
          .header h1 {
            font-size: 28px;
            margin-bottom: 10px;
            font-weight: bold;
          }
          .content {
            padding: 30px 20px;
          }
          .warning-box {
            background-color: #fef2f2;
            border-right: 4px solid #dc2626;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
          }
          .warning-box p {
            margin: 8px 0;
            color: #7f1d1d;
          }
          .label {
            font-weight: bold;
            color: #991b1b;
          }
          .reason-box {
            background-color: #fef3c7;
            border-right: 4px solid #f59e0b;
            padding: 15px;
            margin: 15px 0;
            border-radius: 5px;
          }
          .footer-notes {
            background-color: #f9fafb;
            padding: 15px;
            font-size: 13px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
          }
          .signature {
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>درخواست رد شد ❌</h1>
            <p>متأسفانه درخواست رزرو شما تأیید نشد</p>
          </div>

          <div class="content">
            <p>سلام <strong>${userName}</strong>!</p>
            
            <p>متأسفانه درخواست رزرو شما به دلایل زیر تأیید نشد:</p>

            <div class="warning-box">
              <p><span class="label">🏢 اتاق:</span> ${roomName}</p>
              <p><span class="label">📅 تاریخ:</span> ${date}</p>
              <p><span class="label">❌ دلیل رد:</span></p>
              <div class="reason-box">
                ${reason}
              </div>
            </div>

            <p style="margin-top: 20px;">می‌تواند موارد زیر را انجام دهید:</p>
            <ul style="margin: 10px 0 0 20px; color: #4b5563;">
              <li>تاریخ یا ساعت دیگری را برای رزرو انتخاب کنید</li>
              <li>اتاق دیگری را انتخاب کنید</li>
              <li>در صورت نیاز، با مدیر سیستم تماس بگیرید</li>
            </ul>

            <div class="footer-notes">
              <p>✓ برای درخواست مجدد، وارد سیستم شوید</p>
            </div>

            <div class="signature">
              ${generateEmailSignature()}
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * قالب یادآوری قبل از جلسه
   */
  reminderBooking: (userName: string, roomName: string, date: string, time: string): string => {
    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; }
          body {
            font-family: 'Tahoma', 'B Nazanin', serif;
            direction: rtl;
            background-color: #f5f5f5;
            line-height: 1.6;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #f59e0b, #d97706);
            color: white;
            padding: 30px 20px;
            text-align: center;
          }
          .header h1 {
            font-size: 28px;
            margin-bottom: 10px;
            font-weight: bold;
          }
          .content {
            padding: 30px 20px;
          }
          .reminder-box {
            background-color: #fffbeb;
            border-right: 4px solid #f59e0b;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
          }
          .reminder-box p {
            margin: 8px 0;
            color: #78350f;
          }
          .label {
            font-weight: bold;
            color: #d97706;
          }
          .footer-notes {
            background-color: #f9fafb;
            padding: 15px;
            font-size: 13px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
          }
          .signature {
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>یادآوری جلسه 🔔</h1>
            <p>جلسه شما فردا برگزار می‌شود</p>
          </div>

          <div class="content">
            <p>سلام <strong>${userName}</strong>!</p>
            
            <p>این یک یادآوری برای جلسه‌ای است که برای فردا رزرو کرده‌اید:</p>

            <div class="reminder-box">
              <p><span class="label">🏢 اتاق:</span> ${roomName}</p>
              <p><span class="label">📅 تاریخ:</span> ${date}</p>
              <p><span class="label">🕐 ساعت:</span> ${time}</p>
              <p style="margin-top: 15px; color: #dc2626; font-weight: bold;">⏰ لطفاً 5 دقیقه قبل از موعد حاضر شوید</p>
            </div>

            <p style="margin-top: 20px;">اگر نتوانستید شرکت کنید، رزرو را لغو کنید تا برای دیگران در دسترس باشد.</p>

            <div class="footer-notes">
              <p>✓ این ایمیل به صورت خودکار ارسال شده است</p>
            </div>

            <div class="signature">
              ${generateEmailSignature()}
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * قالب بازنشانی رمز عبور
   */
  resetPassword: (userName: string, resetLink: string, expiryTime: string): string => {
    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; }
          body {
            font-family: 'Tahoma', 'B Nazanin', serif;
            direction: rtl;
            background-color: #f5f5f5;
            line-height: 1.6;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #2563eb, #1e40af);
            color: white;
            padding: 30px 20px;
            text-align: center;
          }
          .header h1 {
            font-size: 28px;
            margin-bottom: 10px;
            font-weight: bold;
          }
          .content {
            padding: 30px 20px;
          }
          .warning-box {
            background-color: #fef2f2;
            border-right: 4px solid #dc2626;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
          }
          .action-button {
            display: inline-block;
            background: linear-gradient(135deg, #2563eb, #1e40af);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
            font-weight: bold;
          }
          .footer-notes {
            background-color: #f9fafb;
            padding: 15px;
            font-size: 13px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
          }
          .signature {
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>بازنشانی رمز عبور 🔐</h1>
            <p>درخواست بازنشانی رمز عبور شما</p>
          </div>

          <div class="content">
            <p>سلام <strong>${userName}</strong>!</p>
            
            <p>درخواستی برای بازنشانی رمز عبور شما دریافت کردیم. اگر این درخواست را مطرح نکرده‌اید، این ایمیل را نادیده بگیرید.</p>

            <div class="warning-box">
              <p>⚠️ این لینک تنها برای <strong>${expiryTime}</strong> معتبر است</p>
            </div>

            <p style="margin-top: 20px;">برای بازنشانی رمز عبور، روی دکمه زیر کلیک کنید:</p>
            <a href="${resetLink}" class="action-button">بازنشانی رمز عبور</a>

            <p style="margin-top: 15px; font-size: 13px;">یا از این لینک استفاده کنید:</p>
            <p style="font-size: 12px; word-break: break-all; background: #f3f4f6; padding: 10px; border-radius: 5px;">
              <a href="${resetLink}" style="color: #2563eb; text-decoration: none;">${resetLink}</a>
            </p>

            <div class="footer-notes">
              <p>✓ این ایمیل برای امنیت ارسال شده است</p>
              <p>✓ اگر این درخواست شما نبود، تنبیه دهید</p>
            </div>

            <div class="signature">
              ${generateEmailSignature()}
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }
};
