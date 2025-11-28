import { Router, Request, Response } from 'express';
import { query } from '../utils/queryHelper.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// Get all holidays
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT * FROM holidays ORDER BY date DESC');
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get holidays in a date range
router.get('/range', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      res.status(400).json({ error: 'Start date and end date are required' });
      return;
    }

    const result = await query(`
      SELECT * FROM holidays
      WHERE date BETWEEN $1 AND $2
      ORDER BY date
    `, [startDate, endDate]);

    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Add holiday (admin only)
router.post('/', verifyToken, async (req: Request, res: Response) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can add holidays' });
      return;
    }

    const { date, name, description, is_working_day } = req.body;

    if (!date || !name) {
      res.status(400).json({ error: 'Date and name are required' });
      return;
    }

    const result = await query(`
      INSERT INTO holidays (date, name, description, is_working_day)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [date, name, description || null, is_working_day || false]);

    res.status(201).json({
      message: 'Holiday added successfully',
      holiday: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update holiday (admin only)
router.put('/:id', verifyToken, async (req: Request, res: Response) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can update holidays' });
      return;
    }

    const { date, name, description, is_working_day } = req.body;

    const result = await query(`
      UPDATE holidays
      SET date = COALESCE($1, date),
          name = COALESCE($2, name),
          description = COALESCE($3, description),
          is_working_day = COALESCE($4, is_working_day),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING *
    `, [date || null, name || null, description || null, is_working_day, req.params.id]);

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Holiday not found' });
      return;
    }

    res.json({
      message: 'Holiday updated successfully',
      holiday: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete holiday (admin only)
router.delete('/:id', verifyToken, async (req: Request, res: Response) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [(req as any).userId]);
    if (userResult.rows[0]?.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can delete holidays' });
      return;
    }

    const result = await query('DELETE FROM holidays WHERE id = $1 RETURNING id, name', [req.params.id]);

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Holiday not found' });
      return;
    }

    res.json({
      message: 'Holiday deleted successfully',
      holiday: result.rows[0]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

