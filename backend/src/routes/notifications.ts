import express, { Request, Response } from 'express';
import { verifyToken } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Simple notification endpoint (supports GET for quick debug and POST for real use)
router.get('/', verifyToken, async (req: Request, res: Response) => {
  try {
    const { user_id, message } = req.query as any;
    if (!user_id || !message) return res.status(400).json({ success: false, error: 'user_id و message لازم است' });

    // For now we just log and return success (real delivery via email/SMS not implemented here)
    logger.info('Notification request', { context: { user_id, message } });
    res.json({ success: true, message: 'Notification queued', data: { user_id, message } });
  } catch (error: any) {
    logger.error('Failed to handle notification', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در ارسال اعلان' });
  }
});

router.post('/send', verifyToken, async (req: Request, res: Response) => {
  try {
    const { userId, message, type } = req.body;
    if (!userId || !message) return res.status(400).json({ success: false, error: 'userId و message لازم است' });

    logger.info('Notification send', { context: { userId, message, type } });
    // TODO: enqueue or send via emailService/notificationService
    res.json({ success: true, message: 'Notification accepted', data: { userId, message, type } });
  } catch (error: any) {
    logger.error('Failed to send notification', { context: { error: String(error) } });
    res.status(500).json({ success: false, error: 'خطا در ارسال اعلان' });
  }
});

export default router;
