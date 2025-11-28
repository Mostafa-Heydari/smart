/**
 * Audit Logs - گزارشات فعالیت کاربران
 * ردیابی تمام عملیات مهم در سیستم
 */

import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';
import { verifyToken, verifyAdmin, verifyManager } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir = path.join(__dirname, '../../logs');

// تأکید از وجود دایرکتوری
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

interface AuditLog {
  timestamp: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, any>;
  ipAddress: string;
  status: 'success' | 'failed';
}

const router = express.Router();

// ============ ثبت فعالیت (Audit Log) ============
export const recordAuditLog = (
  userId: string,
  userName: string,
  userEmail: string,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, any>,
  ipAddress: string,
  status: 'success' | 'failed' = 'success'
): void => {
  try {
    const auditLog: AuditLog = {
      timestamp: new Date().toISOString(),
      userId,
      userName,
      userEmail,
      action,
      entityType,
      entityId,
      details,
      ipAddress,
      status,
    };

    const date = new Date();
    const dateStr = date.toISOString().split('T')[0];
    const logFile = path.join(logsDir, `audit-${dateStr}.log`);

    fs.appendFileSync(logFile, JSON.stringify(auditLog) + '\n', 'utf8');
  } catch (error) {
    logger.error('Failed to record audit log', {
      context: { error: String(error) }
    });
  }
};

// ============ GET: دریافت تمام لاگ‌های Audit ============
router.get('/', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const { days = 7, action, userId, entityType } = req.query;
    const daysNum = parseInt(days as string) || 7;

    // دریافت تمام فایل‌های لاگ
    const files = fs.readdirSync(logsDir)
      .filter(f => f.startsWith('audit-') && f.endsWith('.log'))
      .sort()
      .reverse();

    let allLogs: AuditLog[] = [];

    // خواندن فایل‌های لاگ
    for (const file of files) {
      const filePath = path.join(logsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(l => l.trim());

      for (const line of lines) {
        try {
          const log = JSON.parse(line) as AuditLog;
          allLogs.push(log);
        } catch (e) {
          // نادیده بگیر لاگ‌های معیوب
        }
      }
    }

    // فیلتر کردن
    const now = new Date();
    const cutoffDate = new Date(now.getTime() - daysNum * 24 * 60 * 60 * 1000);

    let filtered = allLogs.filter(log => new Date(log.timestamp) >= cutoffDate);

    if (action) {
      filtered = filtered.filter(log => log.action === action);
    }

    if (userId) {
      filtered = filtered.filter(log => log.userId === userId);
    }

    if (entityType) {
      filtered = filtered.filter(log => log.entityType === entityType);
    }

    // مرتب‌سازی برعکس (جدیدترین اول)
    filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json({
      success: true,
      data: filtered,
      total: filtered.length,
      filters: { days: daysNum, action, userId, entityType }
    });

    logger.info('Audit logs retrieved', {
      context: { count: filtered.length, days: daysNum }
    });
  } catch (error) {
    logger.error('Failed to fetch audit logs', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در دریافت لاگ‌ها'
    });
  }
});

// ============ GET: آمار فعالیت‌ها ============
router.get('/stats/summary', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const { days = 7 } = req.query;
    const daysNum = parseInt(days as string) || 7;

    const files = fs.readdirSync(logsDir)
      .filter(f => f.startsWith('audit-') && f.endsWith('.log'))
      .sort()
      .reverse();

    let allLogs: AuditLog[] = [];

    for (const file of files) {
      const filePath = path.join(logsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(l => l.trim());

      for (const line of lines) {
        try {
          const log = JSON.parse(line) as AuditLog;
          allLogs.push(log);
        } catch (e) {
          // نادیده بگیر
        }
      }
    }

    const now = new Date();
    const cutoffDate = new Date(now.getTime() - daysNum * 24 * 60 * 60 * 1000);
    const filtered = allLogs.filter(log => new Date(log.timestamp) >= cutoffDate);

    // آمارها
    const stats = {
      totalActions: filtered.length,
      successCount: filtered.filter(l => l.status === 'success').length,
      failedCount: filtered.filter(l => l.status === 'failed').length,
      actionBreakdown: {} as Record<string, number>,
      entityTypeBreakdown: {} as Record<string, number>,
      topUsers: {} as Record<string, number>,
      dailyActivity: {} as Record<string, number>,
    };

    for (const log of filtered) {
      // Action breakdown
      stats.actionBreakdown[log.action] = (stats.actionBreakdown[log.action] || 0) + 1;

      // Entity type breakdown
      stats.entityTypeBreakdown[log.entityType] = (stats.entityTypeBreakdown[log.entityType] || 0) + 1;

      // Top users
      const userKey = `${log.userName} (${log.userEmail})`;
      stats.topUsers[userKey] = (stats.topUsers[userKey] || 0) + 1;

      // Daily activity
      const date = new Date(log.timestamp).toISOString().split('T')[0];
      stats.dailyActivity[date] = (stats.dailyActivity[date] || 0) + 1;
    }

    res.json({
      success: true,
      data: stats,
      period: `${daysNum} روز گذشته`
    });

    logger.info('Audit stats generated', {
      context: { days: daysNum, totalActions: stats.totalActions }
    });
  } catch (error) {
    logger.error('Failed to generate audit stats', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تولید آمار'
    });
  }
});

// ============ GET: لاگ‌های کاربر خاص ============
router.get('/user/:userId', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { days = 30 } = req.query;
    const daysNum = parseInt(days as string) || 30;

    const files = fs.readdirSync(logsDir)
      .filter(f => f.startsWith('audit-') && f.endsWith('.log'))
      .sort()
      .reverse();

    let allLogs: AuditLog[] = [];

    for (const file of files) {
      const filePath = path.join(logsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(l => l.trim());

      for (const line of lines) {
        try {
          const log = JSON.parse(line) as AuditLog;
          if (log.userId === userId) {
            allLogs.push(log);
          }
        } catch (e) {
          // نادیده بگیر
        }
      }
    }

    const now = new Date();
    const cutoffDate = new Date(now.getTime() - daysNum * 24 * 60 * 60 * 1000);
    const filtered = allLogs.filter(log => new Date(log.timestamp) >= cutoffDate);

    filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json({
      success: true,
      data: filtered,
      total: filtered.length,
      userId,
      days: daysNum
    });

    logger.info('User audit logs retrieved', {
      context: { userId, count: filtered.length }
    });
  } catch (error) {
    logger.error('Failed to fetch user audit logs', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در دریافت لاگ‌های کاربر'
    });
  }
});

// ============ GET: لاگ‌های موجودیت خاص ============
router.get('/entity/:entityType/:entityId', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const { entityType, entityId } = req.params;

    const files = fs.readdirSync(logsDir)
      .filter(f => f.startsWith('audit-') && f.endsWith('.log'))
      .sort()
      .reverse();

    let allLogs: AuditLog[] = [];

    for (const file of files) {
      const filePath = path.join(logsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(l => l.trim());

      for (const line of lines) {
        try {
          const log = JSON.parse(line) as AuditLog;
          if (log.entityType === entityType && log.entityId === entityId) {
            allLogs.push(log);
          }
        } catch (e) {
          // نادیده بگیر
        }
      }
    }

    allLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json({
      success: true,
      data: allLogs,
      total: allLogs.length,
      entity: { type: entityType, id: entityId }
    });

    logger.info('Entity audit logs retrieved', {
      context: { entityType, entityId, count: allLogs.length }
    });
  } catch (error) {
    logger.error('Failed to fetch entity audit logs', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در دریافت لاگ‌های موجودیت'
    });
  }
});

// ============ DELETE: حذف لاگ‌های قدیمی ============
router.delete('/cleanup/old', verifyToken, verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { daysToKeep = 90 } = req.body;

    const files = fs.readdirSync(logsDir)
      .filter(f => f.startsWith('audit-') && f.endsWith('.log'));

    const now = new Date();
    const cutoffDate = new Date(now.getTime() - daysToKeep * 24 * 60 * 60 * 1000);

    let deletedCount = 0;

    for (const file of files) {
      const match = file.match(/audit-(\d{4}-\d{2}-\d{2})\.log/);
      if (match) {
        const fileDate = new Date(match[1]);
        if (fileDate < cutoffDate) {
          const filePath = path.join(logsDir, file);
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      }
    }

    res.json({
      success: true,
      message: `${deletedCount} فایل لاگ حذف شد`,
      daysKept: daysToKeep
    });

    logger.info('Old audit logs cleaned up', {
      context: { deletedCount, daysToKeep }
    });
  } catch (error) {
    logger.error('Failed to cleanup audit logs', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در حذف لاگ‌های قدیمی'
    });
  }
});

export default router;
