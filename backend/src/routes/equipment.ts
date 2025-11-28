import { Router, Request, Response } from 'express';
import { query } from '../utils/queryHelper.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// Get equipment for a room
router.get('/room/:roomId', async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT * FROM equipment WHERE room_id = $1 ORDER BY name', [req.params.roomId]);
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Add equipment to room (admin only)
router.post('/', verifyToken, async (req: Request, res: Response) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can add equipment' });
      return;
    }

    const { room_id, name, quantity, condition } = req.body;

    if (!room_id || !name || quantity === undefined) {
      res.status(400).json({ error: 'Room ID, name, and quantity are required' });
      return;
    }

    const result = await query(`
      INSERT INTO equipment (room_id, name, quantity, condition)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [room_id, name, quantity, condition || 'good']);

    res.status(201).json({
      message: 'Equipment added successfully',
      equipment: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update equipment (admin only)
router.put('/:id', verifyToken, async (req: Request, res: Response) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can update equipment' });
      return;
    }

    const { name, quantity, condition } = req.body;

    const result = await query(`
      UPDATE equipment
      SET name = COALESCE($1, name),
          quantity = COALESCE($2, quantity),
          condition = COALESCE($3, condition),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING *
    `, [name || null, quantity || null, condition || null, req.params.id]);

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Equipment not found' });
      return;
    }

    res.json({
      message: 'Equipment updated successfully',
      equipment: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete equipment (admin only)
router.delete('/:id', verifyToken, async (req: Request, res: Response) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can delete equipment' });
      return;
    }

    const result = await query('DELETE FROM equipment WHERE id = $1 RETURNING id, name', [req.params.id]);

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Equipment not found' });
      return;
    }

    res.json({
      message: 'Equipment deleted successfully',
      equipment: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

