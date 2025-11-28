import express from 'express';
import nodemailer from 'nodemailer';

const router = express.Router();

// Gmail Configuration — استفاده از environment variables
// Optional: if credentials not provided, email service will be disabled
let transporter: any = null;

if (process.env.GMAIL_USER && process.env.GMAIL_PASSWORD) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASSWORD, // App Password
    },
  });
} else {
  console.warn('⚠️  GMAIL_USER و GMAIL_PASSWORD تنظیم نشده‌اند - ایمیل غیرفعال است');
}

interface EmailRequest {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  cc?: string[];
  bcc?: string[];
}

/**
 * POST /api/email/send
 * ارسال ایمیل (خدمتی درونی - احراز‌هویت اختیاری)
 */
router.post('/send', async (req, res) => {
  try {
    // Check if Gmail is configured
    if (!transporter) {
      return res.status(503).json({
        success: false,
        message: 'سرویس ایمیل در حال حاضر آماده نیست. لطفا با مدیر سیستم تماس بگیرید.',
        error: 'Email service not configured',
      });
    }

    const { to, subject, html, text, cc, bcc } = req.body as EmailRequest;

    if (!to || !subject || !html) {
      return res.status(400).json({
        success: false,
        message: 'لطفا to, subject و html را ارائه دهید',
      });
    }

    const mailOptions = {
      from: 'Smart Meeting Room <mytechhubpro24@gmail.com>',
      to: Array.isArray(to) ? to.join(', ') : to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
      cc: cc ? (Array.isArray(cc) ? cc.join(', ') : cc) : undefined,
      bcc: bcc ? (Array.isArray(bcc) ? bcc.join(', ') : bcc) : undefined,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('✅ ایمیل ارسال شد:', info.messageId);

    res.json({
      success: true,
      message: 'ایمیل با موفقیت ارسال شد',
      messageId: info.messageId,
    });
  } catch (error: any) {
    console.error('❌ خطا در ارسال ایمیل:', error.message);
    res.status(500).json({
      success: false,
      message: 'خطا در ارسال ایمیل',
      error: error.message,
    });
  }
});

/**
 * GET /api/email/test
 * تست اتصال Gmail
 */
router.get('/test', async (req, res) => {
  try {
    await transporter.verify();
    res.json({
      success: true,
      message: 'اتصال Gmail موفق است',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'خطا در اتصال Gmail',
      error: error.message,
    });
  }
});

export default router;

