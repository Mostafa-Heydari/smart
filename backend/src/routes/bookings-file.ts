import { Router, Request, Response } from 'express';
import { getRooms, saveRooms, addBooking as fileAddBooking, deleteBooking as fileDeleteBooking, updateBooking as fileUpdateBooking } from '../utils/fileStorage.js';
import logger from '../utils/logger.js';
import { notifyBookingCreatedCorrectly, notifyBookingCancelledCorrectly } from '../services/notificationService.js';

const router = Router();

// تمام bookings حاصل کریں
router.get('/', (req: Request, res: Response) => {
  try {
    const rooms = getRooms();
    const bookings = rooms.flatMap((room: any) =>
      room.bookings.map((booking: any) => ({
        ...booking,
        roomId: room.id,
        roomName: room.name
      }))
    );

    res.json({
      success: true,
      data: bookings,
    });
  } catch (error: any) {
    logger.error('خطا در بدست آوردن bookings:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در بدست آوردن bookings',
      error: error.message,
    });
  }
});

// room کی availability چیک کریں
router.get('/check-availability/:roomId', (req: Request, res: Response) => {
  try {
    const { date, timeSlot } = req.query;

    if (!date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'تاریخ اور وقت ضروری ہے',
      });
    }

    const rooms = getRooms();
    const room = rooms.find((r: any) => r.id === req.params.roomId);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'اتاق نہیں ملا',
      });
    }

    const conflict = room.bookings.find(
      (b: any) => b.date === date && b.timeSlot === timeSlot
    );

    res.json({
      success: true,
      isAvailable: !conflict,
      conflicts: conflict ? 1 : 0,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'خطا',
      error: error.message,
    });
  }
});

// نیا booking بنائیں
router.post('/', (req: Request, res: Response) => {
  try {
    const { roomId, booking, bookedBy } = req.body;

    if (!roomId || !booking) {
      return res.status(400).json({
        success: false,
        message: 'Room ID اور booking ڈیٹا ضروری ہے',
      });
    }

    const newBooking = fileAddBooking(roomId, {
      ...booking,
      bookedBy: bookedBy || 'Unknown'
    });

    // ای‌میل بھیجیں
    try {
      notifyBookingCreatedCorrectly(
        {
          bookingId: newBooking.id,
          organizerId: 'user-1',
          organizerName: bookedBy || 'صارف',
          organizerEmail: 'user@company.com',
          roomName: 'اتاق',
          roomId: roomId,
          date: newBooking.date,
          timeSlot: newBooking.timeSlot,
          title: newBooking.purpose,
          description: '',
          participantIds: [],
          participantEmails: [],
          participantNames: [],
        },
        'request-1'
      ).catch((error: any) => {
        logger.error('ای‌میل بھیجنے میں خرابی:', error);
      });
    } catch (emailError: any) {
      logger.warn('ای‌میل نوٹیفکیشن ناکام (غیر اہم):', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'بکنگ بنائی گئی',
      data: newBooking,
    });
  } catch (error: any) {
    logger.error('بکنگ بنانے میں خرابی:', error);
    res.status(500).json({
      success: false,
      message: 'بکنگ بنانے میں خرابی',
      error: error.message,
    });
  }
});

// بکنگ حاصل کریں
router.get('/:id', (req: Request, res: Response) => {
  try {
    const rooms = getRooms();

    for (const room of rooms) {
      const booking = room.bookings.find((b: any) => b.id === req.params.id);
      if (booking) {
        return res.json({
          success: true,
          data: {
            ...booking,
            roomId: room.id,
            roomName: room.name,
          },
        });
      }
    }

    res.status(404).json({
      success: false,
      message: 'بکنگ نہیں ملی',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'خرابی',
      error: error.message,
    });
  }
});

// بکنگ کو اپڈیٹ کریں
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { roomId, updates } = req.body;

    if (!roomId) {
      return res.status(400).json({
        success: false,
        message: 'Room ID ضروری ہے',
      });
    }

    const updatedBooking = fileUpdateBooking(roomId, req.params.id, updates);

    res.json({
      success: true,
      message: 'بکنگ اپڈیٹ ہو گئی',
      data: updatedBooking,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'اپڈیٹ میں خرابی',
      error: error.message,
    });
  }
});

// بکنگ حذف کریں
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const { roomId } = req.query;

    if (!roomId) {
      return res.status(400).json({
        success: false,
        message: 'Room ID ضروری ہے',
      });
    }

    fileDeleteBooking(roomId as string, req.params.id);

    res.json({
      success: true,
      message: 'بکنگ حذف ہو گئی',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'حذف میں خرابی',
      error: error.message,
    });
  }
});

export default router;
