import { Router, Request, Response } from 'express';
import { getRooms } from '../utils/fileStorage.js';
import logger from '../utils/logger.js';

const router = Router();

// تمام rooms حاصل کریں
router.get('/', (req: Request, res: Response) => {
  try {
    const rooms = getRooms();
    logger.info('Fetching all rooms:', { count: rooms.length });

    res.json({
      success: true,
      data: rooms,
    });
  } catch (error: any) {
    logger.error('خطا rooms بھیجتے ہوئے:', error);
    res.status(500).json({
      success: false,
      message: 'خطا rooms حاصل کرتے ہوئے',
      error: error.message,
    });
  }
});

// ایک room حاصل کریں
router.get('/:id', (req: Request, res: Response) => {
  try {
    const rooms = getRooms();
    const room = rooms.find((r: any) => r.id === req.params.id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'اتاق نہیں ملا',
      });
    }

    res.json({
      success: true,
      data: room,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'خطا',
      error: error.message,
    });
  }
});

export default router;
