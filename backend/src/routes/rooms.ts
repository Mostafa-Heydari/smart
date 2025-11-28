import { Router, Request, Response } from 'express';
import { query, transaction } from '../utils/queryHelper.js';
import logger from '../utils/logger.js';
import { verifyToken, checkAdmin } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

// ============================================================================
// GET /api/rooms - Get all rooms with equipment
// ============================================================================
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const { active } = req.query;

  try {
    let whereClause = '';
    const params: any[] = [];

    if (active === 'true') {
      whereClause = 'WHERE r.is_active = TRUE';
    }

    const result = await query(`
      SELECT 
        r.id,
        r.name,
        r.capacity,
        r.description,
        r.image_url,
        r.is_active,
        COALESCE(json_agg(json_build_object('id', e.id, 'name', e.name)) 
          FILTER (WHERE e.id IS NOT NULL), '[]'::json) as equipment,
        r.created_at,
        r.updated_at
      FROM rooms r
      LEFT JOIN equipment e ON r.id = e.room_id
      ${whereClause}
      GROUP BY r.id, r.name, r.capacity, r.description, r.image_url, r.is_active, r.created_at, r.updated_at
      ORDER BY r.created_at ASC
    `, params, requestId);

    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error: any) {
    logger.error('Error fetching rooms', { requestId, error: error.message });
    throw new ApiError(500, 'خطا در بازیابی اتاق‌ها');
  }
}));

// ============================================================================
// GET /api/rooms/:id - Get single room with equipment
// ============================================================================
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const { id } = req.params;

  try {
    const result = await query(`
      SELECT 
        r.id,
        r.name,
        r.capacity,
        r.description,
        r.image_url,
        r.is_active,
        COALESCE(json_agg(json_build_object('id', e.id, 'name', e.name)) 
          FILTER (WHERE e.id IS NOT NULL), '[]'::json) as equipment,
        r.created_at,
        r.updated_at
      FROM rooms r
      LEFT JOIN equipment e ON r.id = e.room_id
      WHERE r.id = $1
      GROUP BY r.id, r.name, r.capacity, r.description, r.image_url, r.is_active, r.created_at, r.updated_at
    `, [id], requestId);

    if (result.rows.length === 0) {
      throw new ApiError(404, 'اتاق یافت نشد');
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error: any) {
    if (error instanceof ApiError) throw error;
    logger.error('Error fetching room', { requestId, error: error.message, id });
    throw new ApiError(500, 'خطا در بازیابی اتاق');
  }
}));

// ============================================================================
// POST /api/rooms - Create new room (Admin only)
// ============================================================================
router.post('/', verifyToken, checkAdmin, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;
  const { name, capacity, description, image_url, equipment } = req.body;

  // Validation
  if (!name || !capacity) {
    throw new ApiError(400, 'نام و ظرفیت اتاق الزامی است');
  }

  if (capacity <= 0) {
    throw new ApiError(400, 'ظرفیت باید بیشتر از صفر باشد');
  }

  try {
    const roomResult = await transaction(async (client, txRequestId) => {
      // Create room
      const insertResult = await client.query(`
        INSERT INTO rooms (name, capacity, description, image_url, created_by)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, capacity, description, image_url, created_at
      `, [name, capacity, description || null, image_url || null, userId]);

      const roomId = insertResult.rows[0].id;

      // Add equipment if provided
      if (equipment && Array.isArray(equipment) && equipment.length > 0) {
        const equipmentValues = equipment.map((_, idx) => `($1, $${idx + 2})`).join(',');
        const equipmentParams = [roomId, ...equipment];

        await client.query(`
          INSERT INTO equipment (room_id, name)
          VALUES ${equipmentValues}
        `, equipmentParams);
      }

      return insertResult.rows[0];
    }, requestId);

    logger.info('Room created successfully', { requestId, roomId: roomResult.id, userId });

    res.status(201).json({
      success: true,
      message: 'اتاق با موفقیت ایجاد شد',
      data: roomResult
    });
  } catch (error: any) {
    logger.error('Error creating room', { requestId, error: error.message });
    if (error.code === '23505') {
      throw new ApiError(409, 'اتاقی با این نام قبلاً وجود دارد');
    }
    throw new ApiError(500, 'خطا در ایجاد اتاق');
  }
}));

// ============================================================================
// PUT /api/rooms/:id - Update room (Admin only)
// ============================================================================
router.put('/:id', verifyToken, checkAdmin, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;
  const { id } = req.params;
  const { name, capacity, description, image_url, equipment } = req.body;

  try {
    const updatedRoom = await transaction(async (client, txRequestId) => {
      // Update room
      const updateFields = [];
      const updateParams: any[] = [];
      let paramIndex = 1;

      if (name !== undefined) {
        updateFields.push(`name = $${paramIndex++}`);
        updateParams.push(name);
      }
      if (capacity !== undefined) {
        updateFields.push(`capacity = $${paramIndex++}`);
        updateParams.push(capacity);
      }
      if (description !== undefined) {
        updateFields.push(`description = $${paramIndex++}`);
        updateParams.push(description);
      }
      if (image_url !== undefined) {
        updateFields.push(`image_url = $${paramIndex++}`);
        updateParams.push(image_url);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateFields.push(`updated_by = $${paramIndex++}`);
      updateParams.push(userId);

      updateParams.push(id);

      const result = await client.query(`
        UPDATE rooms
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING *
      `, updateParams);

      if (result.rows.length === 0) {
        throw new ApiError(404, 'اتاق یافت نشد');
      }

      // Update equipment if provided
      if (equipment !== undefined && Array.isArray(equipment)) {
        await client.query('DELETE FROM equipment WHERE room_id = $1', [id]);

        if (equipment.length > 0) {
          const equipmentValues = equipment.map((_, idx) => `($1, $${idx + 2})`).join(',');
          const equipmentParams = [id, ...equipment];

          await client.query(`
            INSERT INTO equipment (room_id, name)
            VALUES ${equipmentParams}
          `, equipmentParams);
        }
      }

      return result.rows[0];
    }, requestId);

    logger.info('Room updated successfully', { requestId, roomId: id, userId });

    res.json({
      success: true,
      message: 'اتاق با موفقیت بروزرسانی شد',
      data: updatedRoom
    });
  } catch (error: any) {
    if (error instanceof ApiError) throw error;
    logger.error('Error updating room', { requestId, error: error.message, id });
    throw new ApiError(500, 'خطا در بروزرسانی اتاق');
  }
}));

// ============================================================================
// DELETE /api/rooms/:id - Delete room (Admin only)
// ============================================================================
router.delete('/:id', verifyToken, checkAdmin, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;
  const { id } = req.params;

  try {
    const result = await query(`
      DELETE FROM rooms WHERE id = $1 RETURNING id, name
    `, [id], requestId);

    if (result.rows.length === 0) {
      throw new ApiError(404, 'اتاق یافت نشد');
    }

    logger.info('Room deleted successfully', { requestId, roomId: id, userId });

    res.json({
      success: true,
      message: 'اتاق با موفقیت حذف شد',
      data: result.rows[0]
    });
  } catch (error: any) {
    if (error instanceof ApiError) throw error;
    logger.error('Error deleting room', { requestId, error: error.message, id });
    throw new ApiError(500, 'خطا در حذف اتاق');
  }
}));

export default router;

