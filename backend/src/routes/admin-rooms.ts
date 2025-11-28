import { Router, Request, Response } from 'express';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { verifyAdmin, verifyToken } from '../middleware/auth.js';
import { recordAuditLog } from './admin-audit-logs.js';
import logger from '../utils/logger.js';

const router = Router();
const dataDir = join(process.cwd(), 'backend', 'data');
const roomsFilePath = join(dataDir, 'rooms.json');

interface Room {
  id: string;
  name: string;
  capacity: number;
  floor: number;
  location: string;
  imageUrl: string;
  equipment: string[];
  amenities: string[];
  description: string;
  isActive: boolean;
  hourlyRate: number;
  maxDailyBookings: number;
  bookings: any[];
  createdAt: string;
  updatedAt: string;
}

interface RoomsData {
  rooms: Room[];
  lastUpdated: string;
}

// Helper: خواندن اتاق‌ها
const getRoomsData = (): RoomsData => {
  try {
    const data = readFileSync(roomsFilePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    logger.error('Error reading rooms file:', error);
    return { rooms: [], lastUpdated: new Date().toISOString() };
  }
};

// Helper: ذخیره اتاق‌ها
const saveRoomsData = (data: RoomsData): void => {
  try {
    writeFileSync(roomsFilePath, JSON.stringify(data, null, 2), 'utf-8');
    logger.info('Rooms data saved successfully');
  } catch (error) {
    logger.error('Error writing rooms file:', error);
    throw new Error('Failed to save rooms data');
  }
};

// GET /api/admin/rooms - تمام اتاق‌ها
router.get('/', verifyAdmin, async (req: Request, res: Response) => {
  try {
    const roomsData = getRoomsData();
    
    // لاگ ریکارد
    recordAuditLog(
      (req as any).user?.id || 'unknown',
      (req as any).user?.name || 'Admin',
      (req as any).user?.email || '',
      'VIEW_ROOMS_LIST',
      'ROOM',
      'all',
      { count: roomsData.rooms.length },
      req.ip || '',
      'success'
    );

    res.json({
      success: true,
      data: roomsData.rooms,
      count: roomsData.rooms.length
    });
  } catch (error) {
    logger.error('Error fetching rooms:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در بازیابی اتاق‌ها'
    });
  }
});

// GET /api/admin/rooms/:id - جزئیات یک اتاق
router.get('/:id', verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const roomsData = getRoomsData();
    const room = roomsData.rooms.find(r => r.id === id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'اتاق یافت نشد'
      });
    }

    recordAuditLog(
      (req as any).user?.id || 'unknown',
      (req as any).user?.name || 'Admin',
      (req as any).user?.email || '',
      'VIEW_ROOM_DETAILS',
      'ROOM',
      id,
      { roomName: room.name },
      req.ip || '',
      'success'
    );

    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    logger.error('Error fetching room:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در بازیابی اتاق'
    });
  }
});

// POST /api/admin/rooms - اتاق جدید
router.post('/', verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { name, capacity, floor, location, equipment, amenities, description, hourlyRate, maxDailyBookings } = req.body;

    // اعتبارسنجی
    if (!name || !capacity || !floor || !location) {
      return res.status(400).json({
        success: false,
        message: 'نام، ظرفیت، طبقه و مکان ضروری هستند'
      });
    }

    const roomsData = getRoomsData();
    
    // تولید ID
    const newId = `room-${Date.now()}`;
    
    const newRoom: Room = {
      id: newId,
      name,
      capacity: Number(capacity),
      floor: Number(floor),
      location,
      imageUrl: 'https://via.placeholder.com/400x300?text=' + encodeURIComponent(name),
      equipment: Array.isArray(equipment) ? equipment : [],
      amenities: Array.isArray(amenities) ? amenities : [],
      description: description || '',
      isActive: true,
      hourlyRate: Number(hourlyRate) || 100000,
      maxDailyBookings: Number(maxDailyBookings) || 5,
      bookings: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    roomsData.rooms.push(newRoom);
    roomsData.lastUpdated = new Date().toISOString();
    saveRoomsData(roomsData);

    recordAuditLog(
      (req as any).user?.id || 'unknown',
      (req as any).user?.name || 'Admin',
      (req as any).user?.email || '',
      'CREATE_ROOM',
      'ROOM',
      newId,
      { roomName: name },
      req.ip || '',
      'success'
    );

    res.status(201).json({
      success: true,
      message: 'اتاق با موفقیت ایجاد شد',
      data: newRoom
    });
  } catch (error) {
    logger.error('Error creating room:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ایجاد اتاق'
    });
  }
});

// PUT /api/admin/rooms/:id - ویرایش اتاق
router.put('/:id', verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, capacity, floor, location, equipment, amenities, description, hourlyRate, maxDailyBookings, isActive } = req.body;

    const roomsData = getRoomsData();
    const roomIndex = roomsData.rooms.findIndex(r => r.id === id);

    if (roomIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'اتاق یافت نشد'
      });
    }

    const oldRoom = roomsData.rooms[roomIndex];
    
    // به‌روز‌رسانی فیلدها
    if (name) oldRoom.name = name;
    if (capacity) oldRoom.capacity = Number(capacity);
    if (floor) oldRoom.floor = Number(floor);
    if (location) oldRoom.location = location;
    if (equipment) oldRoom.equipment = Array.isArray(equipment) ? equipment : [];
    if (amenities) oldRoom.amenities = Array.isArray(amenities) ? amenities : [];
    if (description) oldRoom.description = description;
    if (hourlyRate) oldRoom.hourlyRate = Number(hourlyRate);
    if (maxDailyBookings) oldRoom.maxDailyBookings = Number(maxDailyBookings);
    if (isActive !== undefined) oldRoom.isActive = Boolean(isActive);
    
    oldRoom.updatedAt = new Date().toISOString();
    roomsData.lastUpdated = new Date().toISOString();

    saveRoomsData(roomsData);

    recordAuditLog(
      (req as any).user?.id || 'unknown',
      (req as any).user?.name || 'Admin',
      (req as any).user?.email || '',
      'UPDATE_ROOM',
      'ROOM',
      id,
      { roomName: name || oldRoom.name },
      req.ip || '',
      'success'
    );

    res.json({
      success: true,
      message: 'اتاق با موفقیت به‌روز شد',
      data: oldRoom
    });
  } catch (error) {
    logger.error('Error updating room:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در به‌روز‌رسانی اتاق'
    });
  }
});

// DELETE /api/admin/rooms/:id - حذف اتاق
router.delete('/:id', verifyAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const roomsData = getRoomsData();
    
    const roomIndex = roomsData.rooms.findIndex(r => r.id === id);
    if (roomIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'اتاق یافت نشد'
      });
    }

    const deletedRoom = roomsData.rooms[roomIndex];
    
    // اگر اتاق رزرو‌های فعال دارد، حذف نشود
    if (deletedRoom.bookings && deletedRoom.bookings.length > 0) {
      const activeBookings = deletedRoom.bookings.filter(b => b.status === 'confirmed' || b.status === 'pending');
      if (activeBookings.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'اتاق دارای رزرو فعال است و نمی‌تواند حذف شود'
        });
      }
    }

    roomsData.rooms.splice(roomIndex, 1);
    roomsData.lastUpdated = new Date().toISOString();
    saveRoomsData(roomsData);

    recordAuditLog(
      (req as any).user?.id || 'unknown',
      (req as any).user?.name || 'Admin',
      (req as any).user?.email || '',
      'DELETE_ROOM',
      'ROOM',
      id,
      { roomName: deletedRoom.name },
      req.ip || '',
      'success'
    );

    res.json({
      success: true,
      message: 'اتاق با موفقیت حذف شد'
    });
  } catch (error) {
    logger.error('Error deleting room:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در حذف اتاق'
    });
  }
});

// GET /api/admin/rooms/:id/availability - دسترسی‌پذیری اتاق
router.get('/:id/availability', verifyToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    const roomsData = getRoomsData();
    const room = roomsData.rooms.find(r => r.id === id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'اتاق یافت نشد'
      });
    }

    // رزرو‌های روز مشخص شده
    const bookingsForDate = room.bookings?.filter(b => {
      if (!date) return true;
      return b.date === date && (b.status === 'confirmed' || b.status === 'pending');
    }) || [];

    res.json({
      success: true,
      data: {
        roomId: id,
        roomName: room.name,
        isActive: room.isActive,
        bookingCount: bookingsForDate.length,
        maxBookings: room.maxDailyBookings,
        isAvailable: bookingsForDate.length < room.maxDailyBookings,
        bookings: bookingsForDate
      }
    });
  } catch (error) {
    logger.error('Error fetching availability:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در بازیابی دسترسی‌پذیری'
    });
  }
});

export default router;
