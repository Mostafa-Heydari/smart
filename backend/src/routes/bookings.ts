import { Router, Request, Response } from 'express';
import { query, transaction, queryInTransaction, clearCache } from '../utils/queryHelper.js';
import logger from '../utils/logger.js';
import { verifyToken, checkAdmin } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { notifyBookingCreatedCorrectly, notifyBookingCancelledCorrectly } from '../services/notificationService.js';
import { verifyAndNotifyParticipants, checkNotificationStatus } from '../services/notificationCheckService.js';
import { sendUrgentParticipantNotifications } from '../services/participantNotificationService.js';
import { validateRequest } from '../middleware/validation.js';
import { 
  createBookingSchema, 
  updateBookingSchema,
  bookingIdSchema 
} from '../validators/schemas.js';

const router = Router();

// Get user's bookings
router.get('/', verifyToken, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;
  const { status, roomId, fromDate, toDate } = req.query;

  try {
    let whereClause = 'b.user_id = $1';
    const params: any[] = [userId];

    if (status && typeof status === 'string') {
      whereClause += ` AND b.status = $${params.length + 1}`;
      params.push(status);
    }

    if (roomId && typeof roomId === 'string') {
      whereClause += ` AND b.room_id = $${params.length + 1}`;
      params.push(roomId);
    }

    if (fromDate && typeof fromDate === 'string') {
      whereClause += ` AND b.date >= $${params.length + 1}`;
      params.push(fromDate);
    }

    if (toDate && typeof toDate === 'string') {
      whereClause += ` AND b.date <= $${params.length + 1}`;
      params.push(toDate);
    }

    const result = await query(`
      SELECT 
        b.id,
        b.room_id,
        b.user_id,
        b.title,
        b.description,
        b.date,
        b.time_slot,
        b.start_time,
        b.end_time,
        b.status,
        b.is_recurring,
        b.created_at,
        b.updated_at,
        r.name as room_name,
        r.capacity,
        u.name as organizer_name,
        u.email as organizer_email
      FROM bookings b
      JOIN rooms r ON b.room_id = r.id
      JOIN users u ON b.user_id = u.id
      WHERE ${whereClause}
      ORDER BY b.date DESC, b.time_slot DESC
      LIMIT 100
    `, params, requestId);

    logger.info('Retrieved user bookings', {
      requestId,
      context: { userId, count: result.rows.length },
    });

    res.json({
      success: true,
      data: result.rows,
      total: result.rows.length,
    });
  } catch (error: any) {
    logger.error('Error fetching bookings', {
      requestId,
      context: { userId, error: error.message },
      stack: error.stack,
    });
    throw error;
  }
}));

// Check room availability
router.get('/availability/:roomId', asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const { date, time_slot } = req.query;

  if (!date || !time_slot) {
    throw new ApiError(400, 'تاریخ و ساعت الزامی است', { 
      required: ['date', 'time_slot'] 
    });
  }

  const result = await query(`
    SELECT COUNT(*) as conflict_count
    FROM bookings
    WHERE room_id = $1
      AND date = $2
      AND time_slot = $3
      AND status IN ('pending', 'confirmed')
  `, [req.params.roomId, date, time_slot], requestId);

  const isAvailable = parseInt(result.rows[0].conflict_count) === 0;

  logger.info('Checked room availability', {
    requestId,
    context: { roomId: req.params.roomId, date, time_slot, isAvailable },
  });

  res.json({ 
    success: true,
    isAvailable, 
    conflicts: parseInt(result.rows[0].conflict_count) 
  });
}));

// Create booking
router.post('/', verifyToken, validateRequest(createBookingSchema), asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;
  const { room_id, date, time_slot, title, description, is_recurring, recurrence_pattern } = req.body;

  const result = await transaction(async (client, txId) => {
    // بررسی وجود room
    const roomCheck = await queryInTransaction(
      client,
      'SELECT id FROM rooms WHERE id = $1 AND is_deleted = false',
      [room_id],
      txId
    );

    if (roomCheck.rows.length === 0) {
      throw new ApiError(404, 'اتاق یافت نشد');
    }

    // بررسی دسترسی کاربر
    const userCheck = await queryInTransaction(
      client,
      'SELECT is_active FROM users WHERE id = $1',
      [userId],
      txId
    );

    if (userCheck.rows.length === 0 || !userCheck.rows[0].is_active) {
      throw new ApiError(403, 'کاربر غیرفعال است');
    }

    // بررسی conflict
    const conflictCheck = await queryInTransaction(
      client,
      `SELECT COUNT(*) as count FROM bookings 
       WHERE room_id = $1 AND date = $2 AND time_slot = $3 
       AND status IN ('pending', 'confirmed')`,
      [room_id, date, time_slot],
      txId
    );

    if (parseInt(conflictCheck.rows[0].count) > 0) {
      throw new ApiError(409, 'این ساعت برای اتاق رزرو شده است');
    }

    // ایجاد booking
    const bookingResult = await queryInTransaction(
      client,
      `INSERT INTO bookings 
       (room_id, user_id, title, description, date, time_slot, status, is_recurring, recurrence_pattern) 
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8)
       RETURNING *`,
      [room_id, userId, title, description || null, date, time_slot, is_recurring || false, recurrence_pattern || null],
      txId
    );

    return bookingResult.rows[0];
  }, requestId);

  // Clear cache
  clearCache('bookings');
  clearCache(`user-bookings-${userId}`);

  logger.logAudit(requestId, userId, 'CREATE_BOOKING', 'booking', result.id, {
    room_id,
    date,
    time_slot,
  });

  // 🔔 ارسال اعلان‌های درست رزرو
  const organizerResult = await query(
    'SELECT id, name, email FROM users WHERE id = $1',
    [userId],
    requestId
  );
  const organizer = organizerResult.rows[0];

  const roomResult = await query(
    'SELECT id, name, capacity FROM rooms WHERE id = $1',
    [room_id],
    requestId
  );
  const room = roomResult.rows[0];

  if (organizer && room) {
    // ارسال بدون انتظار (fire and forget)
    notifyBookingCreatedCorrectly(
      {
        bookingId: result.id,
        organizerId: organizer.id,
        organizerName: organizer.name,
        organizerEmail: organizer.email,
        roomName: room.name,
        roomId: room.id,
        date: result.date,
        timeSlot: result.time_slot,
        title: result.title,
        description: result.description,
        participantIds: [],
        participantEmails: [],
        participantNames: [],
      },
      requestId
    ).catch((error: any) => {
      logger.error('خطا در ارسال اعلان رزرو', {
        requestId,
        context: { bookingId: result.id, error: error.message },
      });
    });
  }

  res.status(201).json({
    success: true,
    message: 'رزرو با موفقیت ایجاد شد',
    data: result,
  });
}));

// Get booking details
router.get('/:id', verifyToken, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;

  const result = await query(`
    SELECT 
      b.*,
      r.name as room_name,
      r.capacity,
      u.name as organizer_name,
      u.email as organizer_email
    FROM bookings b
    JOIN rooms r ON b.room_id = r.id
    JOIN users u ON b.user_id = u.id
    WHERE b.id = $1 AND (b.user_id = $2 OR $2::uuid IS NULL)
  `, [req.params.id, userId], requestId);

  if (result.rows.length === 0) {
    throw new ApiError(404, 'رزرو یافت نشد');
  }

  res.json({
    success: true,
    data: result.rows[0],
  });
}));

// Update booking
router.put('/:id', verifyToken, validateRequest(updateBookingSchema), asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;
  const { date, time_slot, title, description } = req.body;

  const result = await transaction(async (client, txId) => {
    // گرفتن booking موجود
    const bookingCheck = await queryInTransaction(
      client,
      'SELECT * FROM bookings WHERE id = $1',
      [req.params.id],
      txId
    );

    if (bookingCheck.rows.length === 0) {
      throw new ApiError(404, 'رزرو یافت نشد');
    }

    const booking = bookingCheck.rows[0];

    // بررسی صاحب یا admin
    if (booking.user_id !== userId) {
      const userRole = (req as any).userRole;
      if (userRole !== 'admin' && userRole !== 'manager') {
        throw new ApiError(403, 'شما فقط می‌توانید رزروی خود را تغییر دهید');
      }
    }

    // بررسی وضعیت
    if (booking.status !== 'pending') {
      throw new ApiError(400, 'فقط رزروهای pending قابل تغییر هستند');
    }

    // بررسی conflict اگر تاریخ/ساعت تغییر کرد
    if (date !== booking.date || time_slot !== booking.time_slot) {
      const conflictCheck = await queryInTransaction(
        client,
        `SELECT COUNT(*) as count FROM bookings 
         WHERE room_id = $1 AND date = $2 AND time_slot = $3 
         AND id != $4 AND status IN ('pending', 'confirmed')`,
        [booking.room_id, date || booking.date, time_slot || booking.time_slot, req.params.id],
        txId
      );

      if (parseInt(conflictCheck.rows[0].count) > 0) {
        throw new ApiError(409, 'این ساعت برای اتاق رزرو شده است');
      }
    }

    // بروزرسانی
    const updateResult = await queryInTransaction(
      client,
      `UPDATE bookings
       SET date = COALESCE($1, date),
           time_slot = COALESCE($2, time_slot),
           title = COALESCE($3, title),
           description = COALESCE($4, description),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING *`,
      [date || null, time_slot || null, title || null, description || null, req.params.id],
      txId
    );

    return updateResult.rows[0];
  }, requestId);

  clearCache('bookings');
  clearCache(`user-bookings-${userId}`);

  logger.logAudit(requestId, userId, 'UPDATE_BOOKING', 'booking', req.params.id, {
    date,
    time_slot,
  });

  res.json({
    success: true,
    message: 'رزرو بروزرسانی شد',
    data: result,
  });
}));

// Cancel booking
router.delete('/:id', verifyToken, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const userId = (req as any).userId;

  const result = await transaction(async (client, txId) => {
    // گرفتن booking
    const bookingCheck = await queryInTransaction(
      client,
      'SELECT * FROM bookings WHERE id = $1',
      [req.params.id],
      txId
    );

    if (bookingCheck.rows.length === 0) {
      throw new ApiError(404, 'رزرو یافت نشد');
    }

    const booking = bookingCheck.rows[0];

    // بررسی صاحب
    if (booking.user_id !== userId) {
      const userRole = (req as any).userRole;
      if (userRole !== 'admin' && userRole !== 'manager') {
        throw new ApiError(403, 'شما فقط می‌توانید رزروی خود را لغو کنید');
      }
    }

    // بروزرسانی status
    const cancelResult = await queryInTransaction(
      client,
      `UPDATE bookings
       SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id],
      txId
    );

    return cancelResult.rows[0];
  }, requestId);

  clearCache('bookings');
  clearCache(`user-bookings-${userId}`);

  logger.logAudit(requestId, userId, 'CANCEL_BOOKING', 'booking', req.params.id);

  // 🔔 ارسال اعلان لغو به N8N
  const organizerResult = await query(
    'SELECT id, name, email FROM users WHERE id = $1',
    [result.user_id],
    requestId
  );
  const organizer = organizerResult.rows[0];

  const roomResult = await query(
    'SELECT id, name FROM rooms WHERE id = $1',
    [result.room_id],
    requestId
  );
  const room = roomResult.rows[0];

  if (organizer && room) {
    notifyBookingCancelledCorrectly(
      {
        bookingId: result.id,
        organizerId: organizer.id,
        organizerName: organizer.name,
        organizerEmail: organizer.email,
        roomName: room.name,
        date: result.date,
        timeSlot: result.time_slot,
        title: result.title,
        participantEmails: [],
      },
      requestId
    ).catch((error: any) => {
      logger.error('خطا در ارسال اعلان لغو', {
        requestId,
        context: { bookingId: result.id, error: error.message },
      });
    });
  }

  res.json({
    success: true,
    message: 'رزرو لغو شد',
    data: result,
  });
}));

// Send urgent reminder to participants
router.post('/:id/send-reminder', verifyToken, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const bookingId = req.params.id;
  const userId = (req as any).userId;

  try {
    // بررسی صاحب یا ادمین
    const bookingResult = await query(
      'SELECT user_id FROM bookings WHERE id = $1',
      [bookingId],
      requestId
    );

    if (bookingResult.rows.length === 0) {
      throw new ApiError(404, 'رزرو یافت نشد');
    }

    const booking = bookingResult.rows[0];
    const isOwner = booking.user_id === userId;
    const isAdmin = (req as any).userRole === 'admin';

    if (!isOwner && !isAdmin) {
      throw new ApiError(403, 'شما برای این رزرو دسترسی ندارید');
    }

    // ارسال یادآوری فوری
    const result = await sendUrgentParticipantNotifications(bookingId, requestId);

    res.json({
      success: result.success,
      message: result.message,
      data: {
        bookingId,
        emailsSent: result.emailsSent,
        smsSent: result.smsSent,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    logger.error('خطا در ارسال یادآوری', {
      requestId,
      context: { bookingId, error: error.message },
    });
    throw error;
  }
}));

// Check notification status for a booking
router.post('/:id/verify-notifications', verifyToken, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const bookingId = req.params.id;

  try {
    // Step 1: بررسی وضعیت اعلام‌رسانی
    const notificationStatus = await checkNotificationStatus(bookingId, requestId);

    // Step 2: اگر هیچ شرکت‌کننده‌ای وجود نداشت، دوباره اطلاع‌رسانی انجام دهید
    if (notificationStatus.participantCount > 0) {
      const verifyResult = await verifyAndNotifyParticipants(bookingId, requestId);
      
      logger.info('✅ اطلاع‌رسانی‌ها تأیید و دوباره ارسال شدند', {
        requestId,
        context: {
          bookingId,
          participantCount: verifyResult.participants.length,
        },
      });

      res.json({
        success: true,
        message: 'اطلاع‌رسانی‌ها تأیید شدند و دوباره ارسال شدند',
        data: {
          bookingId,
          bookingTitle: verifyResult.title,
          organizerEmail: verifyResult.organizerEmail,
          participantCount: verifyResult.participants.length,
          notificationChannels: ['email', 'sms', 'in-app'],
          notificationStatus: verifyResult.notificationStatus,
        },
      });
    } else {
      res.json({
        success: true,
        message: 'هیچ شرکت‌کننده‌ای برای این رزرو تعریف نشده',
        data: {
          bookingId,
          participantCount: 0,
        },
      });
    }
  } catch (error: any) {
    logger.error('خطا در بررسی اطلاع‌رسانی‌ها', {
      requestId,
      context: { bookingId, error: error.message },
    });
    throw error;
  }
}));

// Admin - Get all bookings
router.get('/admin/all', verifyToken, checkAdmin, asyncHandler(async (req: Request, res: Response) => {
  const requestId = (req as any).id;
  const { status, roomId, userId, fromDate, toDate } = req.query;

  let whereClause = 'WHERE b.status != \'cancelled\'';
  const params: any[] = [];

  if (status && typeof status === 'string') {
    whereClause += ` AND b.status = $${params.length + 1}`;
    params.push(status);
  }

  if (roomId && typeof roomId === 'string') {
    whereClause += ` AND b.room_id = $${params.length + 1}`;
    params.push(roomId);
  }

  if (userId && typeof userId === 'string') {
    whereClause += ` AND b.user_id = $${params.length + 1}`;
    params.push(userId);
  }

  if (fromDate && typeof fromDate === 'string') {
    whereClause += ` AND b.date >= $${params.length + 1}`;
    params.push(fromDate);
  }

  if (toDate && typeof toDate === 'string') {
    whereClause += ` AND b.date <= $${params.length + 1}`;
    params.push(toDate);
  }

  const result = await query(`
    SELECT 
      b.*,
      r.name as room_name,
      u.name as organizer_name,
      u.email as organizer_email
    FROM bookings b
    JOIN rooms r ON b.room_id = r.id
    JOIN users u ON b.user_id = u.id
    ${whereClause}
    ORDER BY b.date DESC, b.time_slot DESC
  `, params, requestId);

  logger.info('Admin retrieved all bookings', {
    requestId,
    context: { total: result.rows.length, filters: { status, roomId, userId } },
  });

  res.json({
    success: true,
    data: result.rows,
    total: result.rows.length,
  });
}));

export default router;

