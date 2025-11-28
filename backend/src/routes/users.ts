import { Router, Request, Response } from 'express';
import { query } from '../utils/queryHelper.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// Get all users (admin only)
router.get('/', verifyToken, async (req: Request, res: Response) => {
  try {
    // Check if user is admin
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can view all users' });
      return;
    }

    const result = await query('SELECT id, name, email, phone, department, role, is_active, created_at FROM users ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get current user profile
router.get('/profile', verifyToken, async (req: Request, res: Response) => {
  try {
    const result = await query(
      'SELECT id, name, email, phone, department, role, is_active, created_at FROM users WHERE id = $1',
      [(req as any).userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update user profile
router.put('/profile', verifyToken, async (req: Request, res: Response) => {
  try {
    const { name, phone, department } = req.body;
    const userId = (req as any).userId;

    const result = await query(
      'UPDATE users SET name = COALESCE($1, name), phone = COALESCE($2, phone), department = COALESCE($3, department), updated_at = CURRENT_TIMESTAMP WHERE id = $4 RETURNING id, name, email, phone, department, role',
      [name || null, phone || null, department || null, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      message: 'Profile updated successfully',
      user: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user (admin only)
router.delete('/:id', verifyToken, async (req: Request, res: Response) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can delete users' });
      return;
    }

    const result = await query('DELETE FROM users WHERE id = $1 RETURNING id, name', [req.params.id]);

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      message: 'User deleted successfully',
      user: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

