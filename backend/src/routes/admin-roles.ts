import express, { Request, Response } from 'express';
import { query } from '../utils/queryHelper.js';
import { verifyToken, checkAdmin } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = express.Router();

// List roles
router.get('/', verifyToken, checkAdmin, async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT id, name, description, created_at FROM roles ORDER BY name');
    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    logger.error('Failed to list roles', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در دریافت نقش‌ها' });
  }
});

// Create role
router.post('/', verifyToken, checkAdmin, async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'نام نقش ضروری است' });
    const insert = await query('INSERT INTO roles (name, description) VALUES ($1, $2) RETURNING id, name, description', [name, description]);
    res.status(201).json({ success: true, data: insert.rows[0] });
  } catch (error: any) {
    logger.error('Failed to create role', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در ایجاد نقش' });
  }
});

// Update role
router.put('/:id', verifyToken, checkAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const update = await query('UPDATE roles SET name = COALESCE($1, name), description = COALESCE($2, description) WHERE id = $3 RETURNING id, name, description', [name || null, description || null, id]);
    if (update.rows.length === 0) return res.status(404).json({ success: false, error: 'نقش یافت نشد' });
    res.json({ success: true, data: update.rows[0] });
  } catch (error: any) {
    logger.error('Failed to update role', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در بروزرسانی نقش' });
  }
});

// Delete role
router.delete('/:id', verifyToken, checkAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const del = await query('DELETE FROM roles WHERE id = $1 RETURNING id, name', [id]);
    if (del.rows.length === 0) return res.status(404).json({ success: false, error: 'نقش یافت نشد' });
    res.json({ success: true, message: 'نقش حذف شد', data: del.rows[0] });
  } catch (error: any) {
    logger.error('Failed to delete role', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در حذف نقش' });
  }
});

// Get role permissions
router.get('/:id/permissions', verifyToken, checkAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT p.id, p.name, p.description FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       WHERE rp.role_id = $1`,
      [id]
    );
    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    logger.error('Failed to get role permissions', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در دریافت دسترسی‌ها' });
  }
});

// Add permission to role
router.post('/:id/permissions', verifyToken, checkAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { permissionId } = req.body;
    if (!permissionId) return res.status(400).json({ success: false, error: 'permissionId لازم است' });
    await query('INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, permissionId]);
    res.status(201).json({ success: true, message: 'دسترسی افزوده شد' });
  } catch (error: any) {
    logger.error('Failed to add permission to role', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در افزودن دسترسی' });
  }
});

// Remove permission from role
router.delete('/:id/permissions/:permId', verifyToken, checkAdmin, async (req: Request, res: Response) => {
  try {
    const { id, permId } = req.params;
    await query('DELETE FROM role_permissions WHERE role_id = $1 AND permission_id = $2', [id, permId]);
    res.json({ success: true, message: 'دسترسی حذف شد' });
  } catch (error: any) {
    logger.error('Failed to remove permission from role', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در حذف دسترسی' });
  }
});

export default router;
