import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query } from '../utils/queryHelper.js';
import { registerSchema, loginSchema } from '../validators/schemas.js';
import { validateRequest } from '../middleware/validation.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth, verifyToken } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';
import { sendEmail } from '../utils/emailSender.js';

const router = Router();

// JWT_SECRET کو validate کریں
if (!process.env.JWT_SECRET) {
  console.error('❌ خطا: JWT_SECRET در .env تنظیم نشده است');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRY = process.env.JWT_EXPIRY || '7d';

// Rate limit config
const authRateLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 5 }); // 5 درخواست در ۱۵ دقیقه

// Register with validation و rate limiting
router.post('/register', authRateLimiter, validateRequest(registerSchema), asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, phone, department } = req.body;

  // Check if email already exists
  const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingUser.rows.length > 0) {
    throw new ApiError(409, 'این ایمیل قبلا ثبت شده است', { email });
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create user
  const result = await query(
    `INSERT INTO users (name, email, password_hash, phone, department, role, is_active) 
     VALUES ($1, $2, $3, $4, $5, $6, true) 
     RETURNING id, name, email, role, department, created_at`,
    [name, email, hashedPassword, phone || null, department || null, 'user']
  );

  const user = result.rows[0];

  // Generate JWT token
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || (() => { throw new Error('JWT_SECRET در .env تنظیم نشد'); })(),
    { expiresIn: process.env.JWT_EXPIRY || '7d' } as any
  );

  res.status(201).json({
    success: true,
    message: 'ثبت‌نام موفق',
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
      },
      token,
    },
    timestamp: new Date().toISOString(),
  });
}));

// ورود کاربر
router.post('/login', authRateLimiter, validateRequest(loginSchema), asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // جستجوی کاربر
  const result = await query('SELECT * FROM users WHERE email = $1', [email]);

  if (result.rows.length === 0) {
    throw new ApiError(401, 'ایمیل یا رمز عبور نادرست است');
  }

  const user = result.rows[0];

  // بررسی رمز عبور
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    throw new ApiError(401, 'ایمیل یا رمز عبور نادرست است');
  }

  // بررسی فعال بودن حساب
  if (!user.is_active) {
    throw new ApiError(403, 'این حساب کاربری غیرفعال است');
  }

  // ایجاد توکن JWT
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || (() => { throw new Error('JWT_SECRET در .env تنظیم نشد'); })(),
    { expiresIn: process.env.JWT_EXPIRY || '7d' } as any
  );

  res.json({
    success: true,
    message: 'ورود موفق',
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        is_active: user.is_active,
      },
      token,
    },
    timestamp: new Date().toISOString(),
  });
}));

// درخواست رمز عبور گم شده
router.post('/forgot-password', asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email || !email.trim()) {
    throw new ApiError(400, 'ایمیل الزامی است');
  }

  // جستجوی کاربر
  const result = await query('SELECT id, email, name FROM users WHERE email = $1', [email.toLowerCase()]);

  if (result.rows.length === 0) {
    // برای امنیت، پیام یکسانی برگردانید
    return res.json({
      success: true,
      message: 'اگر این ایمیل در سامانه موجود باشد، لینک تنظیم مجدد برای شما ارسال خواهد شد',
    });
  }

  const user = result.rows[0];

  // Generate a reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  // Save the token in the database with an expiration time
  await query(
    'INSERT INTO password_resets (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL \'1 hour\')',
    [user.id, hashedToken]
  );

  // Send the reset email
  await sendEmail({
    to: user.email,
    subject: 'Password Reset Request',
    text: `You requested a password reset. Use the following token: ${resetToken}`,
  });

  res.json({
    success: true,
    message: 'اگر این ایمیل در سامانه موجود باشد، لینک تنظیم مجدد برای شما ارسال خواهد شد',
  });
}));

// دریافت کاربر فعلی (نیازمند احراز هویت)
router.get('/me', verifyToken, async (req: Request, res: Response, next) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      throw new ApiError(401, 'عدم دسترسی');
    }

    const result = await query(
      'SELECT id, name, email, phone, department, role, is_active, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'کاربر پیدا نشد');
    }

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

export default router;

