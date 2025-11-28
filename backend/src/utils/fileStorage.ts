import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

// یقینی کریں کہ data ڈائریکٹری موجود ہے
const ensureDataDir = () => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
};

// فایل سے ڈیٹا پڑھیں
const readDataFile = (filename: string): any => {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    }
    console.warn(`⚠️ فایل نہیں ملی: ${filename}`);
    return null;
  } catch (error) {
    console.error(`❌ فایل پڑھنے میں خرابی: ${filename}`, error);
    return null;
  }
};

// فایل میں ڈیٹا لکھیں
const writeDataFile = (filename: string, data: any): boolean => {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`✅ ڈیٹا محفوظ ہو گیا: ${filename}`);
    return true;
  } catch (error) {
    console.error(`❌ ڈیٹا لکھنے میں خرابی: ${filename}`, error);
    return false;
  }
};

// Rooms ڈیٹا
export const getRooms = () => {
  const data = readDataFile('rooms.json');
  return data?.rooms || [];
};

export const saveRooms = (rooms: any[]) => {
  const data = readDataFile('rooms.json') || {};
  data.rooms = rooms;
  data.lastUpdated = new Date().toISOString();
  return writeDataFile('rooms.json', data);
};

// Users ڈیٹا
export const readRawUsers = () => {
  const data = readDataFile('users.json');
  return data || {};
};

export const getUsers = () => {
  const data = readDataFile('users.json') || {};
  return data.users || [];
};

export const saveUsers = (users: any[]) => {
  const data = readDataFile('users.json') || {};
  data.users = users;
  data.lastUpdated = new Date().toISOString();
  return writeDataFile('users.json', data);
};

// Settings ڈیٹا
export const getSettings = () => {
  const data = readDataFile('settings.json');
  return data || {};
};

export const saveSettings = (settings: any) => {
  settings.lastUpdated = new Date().toISOString();
  return writeDataFile('settings.json', settings);
};

// Bookings ڈیٹا
export const getBookings = () => {
  const rooms = getRooms();
  return rooms.flatMap((room: any) => 
    room.bookings.map((booking: any) => ({
      ...booking,
      roomId: room.id,
      roomName: room.name
    }))
  );
};

export const addBooking = (roomId: string, booking: any) => {
  const rooms = getRooms();
  const room = rooms.find((r: any) => r.id === roomId);
  
  if (!room) {
    throw new Error('اتاق نہیں ملا');
  }
  
  const newBooking = {
    ...booking,
    id: `book-${Date.now()}`
  };
  
  room.bookings.push(newBooking);
  saveRooms(rooms);
  return newBooking;
};

export const updateBooking = (roomId: string, bookingId: string, updates: any) => {
  const rooms = getRooms();
  const room = rooms.find((r: any) => r.id === roomId);
  
  if (!room) {
    throw new Error('اتاق نہیں ملا');
  }
  
  const booking = room.bookings.find((b: any) => b.id === bookingId);
  if (!booking) {
    throw new Error('بکنگ نہیں ملی');
  }
  
  Object.assign(booking, updates);
  saveRooms(rooms);
  return booking;
};

export const deleteBooking = (roomId: string, bookingId: string) => {
  const rooms = getRooms();
  const room = rooms.find((r: any) => r.id === roomId);
  
  if (!room) {
    throw new Error('اتاق نہیں ملا');
  }
  
  room.bookings = room.bookings.filter((b: any) => b.id !== bookingId);
  saveRooms(rooms);
  return true;
};
