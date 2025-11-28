/**
 * گزارشات و آمار - Reports & Analytics
 * تحلیل دیتا از فایل‌های JSON
 */

import express, { Request, Response } from 'express';
import * as fileStorage from '../utils/fileStorage.js';
import logger from '../utils/logger.js';
import { verifyToken, verifyManager } from '../middleware/auth.js';

const router = express.Router();

// ============ GET: خلاصه‌ای بوردینگ‌ها ============
router.get('/bookings/summary', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const { days = 30, status = 'all' } = req.query;
    const daysNum = parseInt(days as string) || 30;

    const rooms = await fileStorage.getRooms();
    const now = new Date();
    const startDate = new Date(now.getTime() - daysNum * 24 * 60 * 60 * 1000);

    let allBookings: any[] = [];

    for (const room of rooms) {
      if (room.bookings && Array.isArray(room.bookings)) {
        allBookings = allBookings.concat(
          room.bookings.map((b: any) => ({
            ...b,
            roomId: room.id,
            roomName: room.name,
          }))
        );
      }
    }

    // فیلتر کردن بر اساس تاریخ و وضعیت
    let filtered = allBookings.filter((b: any) => {
      const bookingDate = new Date(b.date);
      return bookingDate >= startDate;
    });

    if (status !== 'all') {
      filtered = filtered.filter((b: any) => b.status === status);
    }

    // آمار
    const stats = {
      totalBookings: filtered.length,
      approvedBookings: filtered.filter((b: any) => b.status === 'approved').length,
      pendingBookings: filtered.filter((b: any) => b.status === 'pending').length,
      rejectedBookings: filtered.filter((b: any) => b.status === 'rejected').length,
      cancelledBookings: filtered.filter((b: any) => b.status === 'cancelled').length,
      bookingsByRoom: {} as Record<string, number>,
      bookingsByStatus: {} as Record<string, number>,
      dailyBookings: {} as Record<string, number>,
      totalDuration: 0,
    };

    for (const booking of filtered) {
      // توسط اتاق
      const roomKey = booking.roomName;
      stats.bookingsByRoom[roomKey] = (stats.bookingsByRoom[roomKey] || 0) + 1;

      // توسط وضعیت
      const statusKey = booking.status || 'unknown';
      stats.bookingsByStatus[statusKey] = (stats.bookingsByStatus[statusKey] || 0) + 1;

      // روزانه
      const date = booking.date as string;
      stats.dailyBookings[date] = (stats.dailyBookings[date] || 0) + 1;

      // کل مدت
      stats.totalDuration += booking.duration || 0;
    }

    res.json({
      success: true,
      data: stats,
      period: `${daysNum} روز گذشته`,
      bookingCount: filtered.length,
    });

    logger.info('Booking summary generated', {
      context: { days: daysNum, totalBookings: stats.totalBookings }
    });
  } catch (error) {
    logger.error('Failed to generate booking summary', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تولید خلاصه‌ی بکنگ‌ها'
    });
  }
});

// ============ GET: آمار اتاق‌ها ============
router.get('/rooms/summary', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const rooms = await fileStorage.getRooms();

    const stats = {
      totalRooms: rooms.length,
      roomsByCapacity: {} as Record<string, number>,
      roomsByEquipment: {} as Record<string, number>,
      occupancyRate: {} as Record<string, number>,
    };

    // اتاق‌های فعال
    const activeRooms = rooms.filter((r: any) => r.isActive !== false);
    stats.totalRooms = activeRooms.length;

    for (const room of activeRooms) {
      // توسط ظرفیت
      const capacityKey = `${room.capacity} نفر`;
      stats.roomsByCapacity[capacityKey] = (stats.roomsByCapacity[capacityKey] || 0) + 1;

      // توسط تجهیزات
      if (room.equipment && Array.isArray(room.equipment)) {
        for (const eq of room.equipment) {
          stats.roomsByEquipment[eq] = (stats.roomsByEquipment[eq] || 0) + 1;
        }
      }

      // نرخ استفاده
      const bookingCount = room.bookings ? room.bookings.length : 0;
      const occupancyPercentage = Math.round((bookingCount / 30) * 100); // فرض: 30 روز
      stats.occupancyRate[room.name] = Math.min(occupancyPercentage, 100);
    }

    res.json({
      success: true,
      data: stats,
      totalRooms: activeRooms.length,
    });

    logger.info('Room summary generated', {
      context: { totalRooms: activeRooms.length }
    });
  } catch (error) {
    logger.error('Failed to generate room summary', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تولید خلاصه‌ی اتاق‌ها'
    });
  }
});

// ============ GET: آمار کاربران ============
router.get('/users/summary', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const usersData = await fileStorage.getUsers();
    const users = usersData.users;

    const stats = {
      totalUsers: users.length,
      activeUsers: users.filter((u: any) => u.isActive).length,
      lockedUsers: users.filter((u: any) => u.isLocked).length,
      usersByRole: {} as Record<string, number>,
      usersCreatedThisMonth: 0,
    };

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    for (const user of users) {
      // توسط نقش
      const roleKey = user.role || 'unknown';
      stats.usersByRole[roleKey] = (stats.usersByRole[roleKey] || 0) + 1;

      // ایجاد شده این ماه
      if (new Date(user.createdAt) >= monthStart) {
        stats.usersCreatedThisMonth++;
      }
    }

    res.json({
      success: true,
      data: stats,
      totalUsers: users.length,
    });

    logger.info('User summary generated', {
      context: { totalUsers: users.length }
    });
  } catch (error) {
    logger.error('Failed to generate user summary', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تولید خلاصه‌ی کاربران'
    });
  }
});

// ============ GET: گزارش جامع (Dashboard) ============
router.get('/dashboard', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const { days = 30 } = req.query;
    const daysNum = parseInt(days as string) || 30;

    const rooms = await fileStorage.getRooms();
    const usersData = await fileStorage.getUsers();
    const now = new Date();
    const startDate = new Date(now.getTime() - daysNum * 24 * 60 * 60 * 1000);

    // بکنگ‌ها
    let allBookings: any[] = [];
    for (const room of rooms) {
      if (room.bookings && Array.isArray(room.bookings)) {
        allBookings = allBookings.concat(
          room.bookings.map((b: any) => ({
            ...b,
            roomId: room.id,
            roomName: room.name,
          }))
        );
      }
    }

    const recentBookings = allBookings.filter((b: any) => {
      const bookingDate = new Date(b.date);
      return bookingDate >= startDate;
    });

    // آمار امروز
    const today = new Date().toISOString().split('T')[0];
    const todayBookings = allBookings.filter((b: any) => b.date === today);

    // بکنگ‌های آینده (۳۰ دقیقه بعد)
    const thirtyMinutesLater = new Date(now.getTime() + 30 * 60 * 1000);
    const upcomingBookings = allBookings.filter((b: any) => {
      const bookingDate = new Date(b.date + ' ' + b.time);
      return bookingDate >= now && bookingDate <= thirtyMinutesLater;
    });

    // KPI
    const dashboard = {
      summary: {
        totalRooms: rooms.filter((r: any) => r.isActive !== false).length,
        totalUsers: usersData.users.length,
        totalBookings: allBookings.length,
        bookingsThisPeriod: recentBookings.length,
      },
      today: {
        bookings: todayBookings.length,
        activeRooms: new Set(todayBookings.map((b: any) => b.roomId)).size,
      },
      upcoming: {
        count: upcomingBookings.length,
        meetings: upcomingBookings.slice(0, 5).map((b: any) => ({
          roomName: b.roomName,
          time: b.time,
          organizer: b.organizer,
        })),
      },
      stats: {
        approvedRate: recentBookings.length > 0 
          ? Math.round((recentBookings.filter((b: any) => b.status === 'approved').length / recentBookings.length) * 100)
          : 0,
        averageBookingDuration: recentBookings.length > 0
          ? Math.round(recentBookings.reduce((sum: number, b: any) => sum + (b.duration || 0), 0) / recentBookings.length)
          : 0,
        mostUsedRoom: rooms.reduce((prev: any, current: any) => 
          ((current.bookings?.length || 0) > (prev.bookings?.length || 0) ? current : prev),
          rooms[0]
        )?.name || 'N/A',
      },
    };

    res.json({
      success: true,
      data: dashboard,
      timestamp: now.toISOString(),
    });

    logger.info('Dashboard generated', {
      context: { period: daysNum }
    });
  } catch (error) {
    logger.error('Failed to generate dashboard', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تولید داشبورد'
    });
  }
});

// ============ GET: تمایل زمانی بکنگ‌ها ============
router.get('/trends/bookings', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const { days = 30 } = req.query;
    const daysNum = parseInt(days as string) || 30;

    const rooms = await fileStorage.getRooms();
    let allBookings: any[] = [];

    for (const room of rooms) {
      if (room.bookings && Array.isArray(room.bookings)) {
        allBookings = allBookings.concat(room.bookings);
      }
    }

    const now = new Date();
    const startDate = new Date(now.getTime() - daysNum * 24 * 60 * 60 * 1000);

    const filtered = allBookings.filter((b: any) => {
      const bookingDate = new Date(b.date);
      return bookingDate >= startDate;
    });

    // سازماندهی بر اساس روز
    const dailyData: Record<string, number> = {};
    for (let i = 0; i < daysNum; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dailyData[dateStr] = 0;
    }

    for (const booking of filtered) {
      const dateStr = booking.date as string;
      if (dailyData.hasOwnProperty(dateStr)) {
        dailyData[dateStr]++;
      }
    }

    // روزهای ہفته (هفته‌شناسی)
    const weeklyTrend: Record<string, number> = {
      'شنبه': 0,
      'یکشنبه': 0,
      'دوشنبه': 0,
      'سه‌شنبه': 0,
      'چهارشنبه': 0,
      'پنج‌شنبه': 0,
      'جمعه': 0,
    };

    const weekdayNames = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

    for (const booking of filtered) {
      const bookingDate = new Date(booking.date);
      const dayOfWeek = bookingDate.getDay();
      weeklyTrend[weekdayNames[dayOfWeek]]++;
    }

    res.json({
      success: true,
      data: {
        daily: dailyData,
        weekly: weeklyTrend,
        total: filtered.length,
        period: `${daysNum} روز`,
      },
    });

    logger.info('Booking trends generated', {
      context: { days: daysNum, total: filtered.length }
    });
  } catch (error) {
    logger.error('Failed to generate booking trends', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تولید تمایل'
    });
  }
});

// ============ GET: ساعات پیک ============
router.get('/analytics/peak-hours', verifyToken, verifyManager, async (req: Request, res: Response) => {
  try {
    const rooms = await fileStorage.getRooms();
    let allBookings: any[] = [];

    for (const room of rooms) {
      if (room.bookings && Array.isArray(room.bookings)) {
        allBookings = allBookings.concat(room.bookings);
      }
    }

    // سازماندهی بر اساس ساعت
    const hourlyData: Record<number, number> = {};
    for (let i = 0; i < 24; i++) {
      hourlyData[i] = 0;
    }

    for (const booking of allBookings) {
      if (booking.time) {
        const hour = parseInt(booking.time.split(':')[0]) || 0;
        hourlyData[hour]++;
      }
    }

    // پیدا کردن ساعات پیک
    const peakHours = Object.entries(hourlyData)
      .map(([hour, count]) => ({ hour: parseInt(hour), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    res.json({
      success: true,
      data: {
        hourly: hourlyData,
        peakHours: peakHours.map(ph => ({
          hour: `${String(ph.hour).padStart(2, '0')}:00`,
          bookings: ph.count,
        })),
      },
    });

    logger.info('Peak hours analysis generated');
  } catch (error) {
    logger.error('Failed to generate peak hours analysis', {
      context: { error: String(error) }
    });
    res.status(500).json({
      success: false,
      error: 'خطا در تولید تحلیل ساعات پیک'
    });
  }
});

export default router;
