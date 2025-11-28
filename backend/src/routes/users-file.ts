import { Router, Request, Response } from 'express';
import { getUsers, saveUsers } from '../utils/fileStorage.js';
import logger from '../utils/logger.js';

const router = Router();

// تمام صارفین حاصل کریں
router.get('/', (req: Request, res: Response) => {
  try {
    const users = getUsers();
    const safeUsers = users.map((u: any) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role || 'user',
      createdAt: u.createdAt
    }));

    res.json({
      success: true,
      data: safeUsers,
      total: safeUsers.length
    });
  } catch (error: any) {
    logger.error('صارفین حاصل کرنے میں خرابی:', error);
    res.status(500).json({
      success: false,
      error: 'سرور میں خرابی'
    });
  }
});

// ایک صارف حاصل کریں
router.get('/:id', (req: Request, res: Response) => {
  try {
    const users = getUsers();
    const user = users.find((u: any) => u.id === req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'صارف نہیں ملا'
      });
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role || 'user'
      }
    });
  } catch (error: any) {
    logger.error('صارف حاصل کرنے میں خرابی:', error);
    res.status(500).json({
      success: false,
      error: 'سرور میں خرابی'
    });
  }
});

// صارف کو اپڈیٹ کریں
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { name, email } = req.body;
    const users = getUsers();
    const userIndex = users.findIndex((u: any) => u.id === req.params.id);

    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'صارف نہیں ملا'
      });
    }

    if (name) users[userIndex].name = name;
    if (email) users[userIndex].email = email;

    saveUsers(users);

    res.json({
      success: true,
      data: users[userIndex]
    });
  } catch (error: any) {
    logger.error('صارف اپڈیٹ میں خرابی:', error);
    res.status(500).json({
      success: false,
      error: 'سرور میں خرابی'
    });
  }
});

// صارف کو حذف کریں
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const users = getUsers();
    const userIndex = users.findIndex((u: any) => u.id === req.params.id);

    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'صارف نہیں ملا'
      });
    }

    const deletedUser = users[userIndex];
    users.splice(userIndex, 1);
    saveUsers(users);

    res.json({
      success: true,
      message: 'صارف حذف ہو گیا',
      data: deletedUser
    });
  } catch (error: any) {
    logger.error('صارف حذف میں خرابی:', error);
    res.status(500).json({
      success: false,
      error: 'سرور میں خرابی'
    });
  }
});

export default router;
