/**
 * مدیریت کاربران - نقش‌ها - سطح دسترسی
 * API برای Admin Panel
 */

import express, { Request, Response } from 'express';
import * as fileStorage from '../utils/fileStorage.js';
import logger from '../utils/logger.js';
import { verifyToken, verifyAdmin } from '../middleware/auth.js';

const router = express.Router();

// ============ GET: دریافت تمام کاربران ============
router.get('/', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
      const users = await fileStorage.getUsers();
      const usersSafe = users.map((user: any) => {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });

    res.json({
      success: true,
      data: users,
      total: users.length
    });

    logger.info('Users list fetched', {
      context: { count: users.length }
    });
  } catch (error) {
    logger.error('Failed to fetch users', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در دریافت لیست کاربران'
    });
  }
});

// ============ GET: دریافت کاربر خاص ============
router.get('/:id', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
      const users = await fileStorage.getUsers();
      const user = users.find((u: any) => u.id === id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'کاربر یافت نشد'
      });
    }

    const { password, ...userWithoutPassword } = user;
    res.json({
      success: true,
      data: userWithoutPassword
    });

    logger.info('User fetched', {
      context: { userId: id }
    });
  } catch (error) {
    logger.error('Failed to fetch user', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در دریافت اطلاعات کاربر'
    });
  }
});

// ============ POST: ایجاد کاربر جدید ============
router.post('/', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { email, name, role, password } = req.body;

    // بررسی اعتبار
    if (!email || !name || !role || !password) {
      return res.status(400).json({
        success: false,
        error: 'ایمیل، نام، نقش و رمز عبور ضروری است'
      });
    }

      const users = await fileStorage.getUsers();
    
    // بررسی تکراری
      if (users.some((u: any) => u.email === email)) {
      return res.status(409).json({
        success: false,
        error: 'این ایمیل قبلاً ثبت شده است'
      });
    }

    // نقش‌های معتبر
    const validRoles = ['admin', 'manager', 'user'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: 'نقش نامعتبر'
      });
    }

    // تعیین مجوزها بر اساس نقش
    let permissions: string[] = [];
    switch (role) {
      case 'admin':
        permissions = ['*'];
        break;
      case 'manager':
        permissions = ['view:all_bookings', 'approve:bookings', 'reject:bookings', 'view:users', 'view:reports'];
        break;
      case 'user':
        permissions = ['view:bookings', 'create:bookings', 'edit:own_bookings', 'delete:own_bookings'];
        break;
    }

    const newUser = {
      id: `user-${Date.now()}`,
      email,
      name,
      password, // در عمل باید hash شود
      role,
      permissions,
      isActive: true,
      isLocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

      users.push(newUser);
      await fileStorage.saveUsers(users);

    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json({
      success: true,
      message: 'کاربر با موفقیت ایجاد شد',
      data: userWithoutPassword
    });

    logger.info('User created', {
      context: { userId: newUser.id, email, role }
    });
  } catch (error) {
    logger.error('Failed to create user', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در ایجاد کاربر'
    });
  }
});

// ============ PUT: ویرایش کاربر ============
router.put('/:id', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { email, name, role, isActive, isLocked } = req.body;

      const users = await fileStorage.getUsers();
      const userIndex = users.findIndex((u: any) => u.id === id);

    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'کاربر یافت نشد'
      });
    }

      const user = users[userIndex];

    // بروز‌رسانی فیلدها
    if (email && email !== user.email) {
      if (users.some((u: any) => u.email === email && u.id !== id)) {
        return res.status(409).json({
          success: false,
          error: 'این ایمیل قبلاً استفاده شده است'
        });
      }
      user.email = email;
    }

    if (name) user.name = name;
    
    if (role) {
      const validRoles = ['admin', 'manager', 'user'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({
          success: false,
          error: 'نقش نامعتبر'
        });
      }
      user.role = role;
      
      // بروز‌رسانی مجوزها
      switch (role) {
        case 'admin':
          user.permissions = ['*'];
          break;
        case 'manager':
          user.permissions = ['view:all_bookings', 'approve:bookings', 'reject:bookings', 'view:users', 'view:reports'];
          break;
        case 'user':
          user.permissions = ['view:bookings', 'create:bookings', 'edit:own_bookings', 'delete:own_bookings'];
          break;
      }
    }

    if (isActive !== undefined) user.isActive = isActive;
    if (isLocked !== undefined) user.isLocked = isLocked;

    user.updatedAt = new Date().toISOString();
      await fileStorage.saveUsers(users);

    const { password: _, ...userWithoutPassword } = user;
    res.json({
      success: true,
      message: 'کاربر با موفقیت بروز‌رسانی شد',
      data: userWithoutPassword
    });

    logger.info('User updated', {
      context: { userId: id, changes: { email, name, role, isActive, isLocked } }
    });
  } catch (error) {
    logger.error('Failed to update user', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در بروز‌رسانی کاربر'
    });
  }
});

// ============ DELETE: حذف کاربر ============
router.delete('/:id', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // جلوگیری از حذف admin
    if (id === 'user-admin') {
      return res.status(403).json({
        success: false,
        error: 'نمی‌توان مدیر سیستم را حذف کرد'
      });
    }

      const users = await fileStorage.getUsers();
      const userIndex = users.findIndex((u: any) => u.id === id);

    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'کاربر یافت نشد'
      });
    }

      const deletedUser = users.splice(userIndex, 1)[0];
      await fileStorage.saveUsers(users);

    res.json({
      success: true,
      message: 'کاربر با موفقیت حذف شد',
      data: { id: deletedUser.id, email: deletedUser.email }
    });

    logger.info('User deleted', {
      context: { userId: id, email: deletedUser.email }
    });
  } catch (error) {
    logger.error('Failed to delete user', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در حذف کاربر'
    });
  }
});

// ============ PUT: تغییر وضعیت قفل شدن ============
router.put('/:id/lock', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isLocked } = req.body;

    const users = await fileStorage.getUsers();
    const user = users.find((u: any) => u.id === id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'کاربر یافت نشد'
      });
    }

    user.isLocked = isLocked;
    user.updatedAt = new Date().toISOString();

    await fileStorage.saveUsers(users);

    res.json({
      success: true,
      message: isLocked ? 'کاربر قفل شد' : 'کاربر آزاد شد',
      data: { id: user.id, isLocked: user.isLocked }
    });

    logger.info('User lock status changed', {
      context: { userId: id, isLocked }
    });
  } catch (error) {
    logger.error('Failed to change lock status', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تغییر وضعیت'
    });
  }
});

// ============ GET: دریافت نقش‌ها ============
router.get('/roles/list', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
      const users = await fileStorage.getUsers();
      const raw = fileStorage.readRawUsers ? fileStorage.readRawUsers() : null;
      const roles = raw?.roles || [];
    
    res.json({
      success: true,
        data: roles
    });

    logger.info('Roles list fetched');
  } catch (error) {
    logger.error('Failed to fetch roles', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در دریافت نقش‌ها'
    });
  }
});

export default router;
