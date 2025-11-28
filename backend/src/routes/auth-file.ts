import { Router, Request, Response } from 'express';
import { getUsers, saveUsers } from '../utils/fileStorage.js';
import logger from '../utils/logger.js';

const router = Router();

// لاگ ان کریں
router.post('/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'ای‌میل اور رمز ضروری ہے',
      });
    }

    const users = getUsers();
    const user = users.find((u: any) => u.email === email);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'صارف نہیں ملا',
      });
    }

    // سادہ password check (حقیقی میں hash ہونا چاہیے)
    if (user.password !== password) {
      return res.status(401).json({
        success: false,
        error: 'رمز غلط ہے',
      });
    }

    res.json({
      success: true,
      data: {
        token: `token-${Date.now()}`,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role || 'user'
        }
      }
    });
  } catch (error: any) {
    logger.error('لاگ ان میں خرابی:', error);
    res.status(500).json({
      success: false,
      error: 'سرور میں خرابی'
    });
  }
});

// رجسٹر کریں
router.post('/register', (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'نام، ای‌میل اور رمز ضروری ہے'
      });
    }

    const users = getUsers();
    
    // چیک کریں کہ صارف پہلے سے موجود ہے
    if (users.some((u: any) => u.email === email)) {
      return res.status(400).json({
        success: false,
        error: 'یہ ای‌میل پہلے سے رجسٹر ہے'
      });
    }

    // نیا صارف شامل کریں
    const newUser = {
      id: `user-${Date.now()}`,
      name,
      email,
      password, // حقیقی میں hash ہونا چاہیے
      role: 'user',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    res.status(201).json({
      success: true,
      data: {
        token: `token-${Date.now()}`,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role
        }
      }
    });
  } catch (error: any) {
    logger.error('رجسٹر میں خرابی:', error);
    res.status(500).json({
      success: false,
      error: 'سرور میں خرابی'
    });
  }
});

// رمز تبدیل کریں
router.post('/change-password', (req: Request, res: Response) => {
  try {
    const { email, oldPassword, newPassword } = req.body;

    if (!email || !oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'تمام فیلڈز ضروری ہیں'
      });
    }

    const users = getUsers();
    const userIndex = users.findIndex((u: any) => u.email === email);

    if (userIndex === -1) {
      return res.status(401).json({
        success: false,
        error: 'صارف نہیں ملا'
      });
    }

    if (users[userIndex].password !== oldPassword) {
      return res.status(401).json({
        success: false,
        error: 'پرانی رمز غلط ہے'
      });
    }

    users[userIndex].password = newPassword;
    saveUsers(users);

    res.json({
      success: true,
      message: 'رمز تبدیل ہو گئی'
    });
  } catch (error: any) {
    logger.error('رمز تبدیل میں خرابی:', error);
    res.status(500).json({
      success: false,
      error: 'سرور میں خرابی'
    });
  }
});

export default router;
