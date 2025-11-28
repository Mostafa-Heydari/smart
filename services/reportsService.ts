/**
 * Reports & Analytics Service
 * Generate comprehensive reports and analytics from booking data
 */

import type { Room, Booking } from '../types';
import { toJalaaliDate } from '../utils/jalaaliDate';

export interface BookingReport {
  totalBookings: number;
  uniqueUsers: number;
  uniqueRooms: number;
  averageBookingDuration: number;
  bookingsByUser: { user: string; count: number; percentage: number }[];
  bookingsByRoom: { room: string; count: number; percentage: number }[];
  bookingsByDay: { day: string; count: number }[];
  bookingsByTimeSlot: { timeSlot: string; count: number }[];
  peakHours: string[];
  peakDays: string[];
  equipmentUsage: { equipment: string; usageCount: number }[];
}

export interface DateRangeReport {
  startDate: string;
  endDate: string;
  totalBookings: number;
  bookingsPerDay: number;
  trends: { date: string; count: number }[];
}

export interface RoomAnalytics {
  roomName: string;
  totalBookings: number;
  occupancyPercentage: number;
  averageUsersPerBooking: number;
  peakTimeSlots: string[];
  averageBookingDuration: number;
}

export interface UserAnalytics {
  userName: string;
  totalBookings: number;
  averageBookingsPerMonth: number;
  favoriteRooms: { room: string; count: number }[];
  favoriteTimeSlots: string[];
}

/**
 * Generate comprehensive booking report
 */
export function generateBookingReport(rooms: Room[]): BookingReport {
  const allBookings = rooms.flatMap(room =>
    room.bookings.map(booking => ({ ...booking, roomName: room.name }))
  );

  const totalBookings = allBookings.length;

  // Unique users
  const uniqueUsers = new Set(allBookings.map(b => b.bookedBy)).size;

  // Unique rooms
  const uniqueRooms = rooms.length;

  // Calculate average duration (simplified - assuming each slot is 1 hour)
  const averageBookingDuration = allBookings.length > 0 ? 1 : 0;

  // Bookings by user
  const userBookings: { [key: string]: number } = {};
  allBookings.forEach(b => {
    userBookings[b.bookedBy] = (userBookings[b.bookedBy] || 0) + 1;
  });
  const bookingsByUser = Object.entries(userBookings)
    .map(([user, count]) => ({
      user,
      count,
      percentage: (count / totalBookings) * 100,
    }))
    .sort((a, b) => b.count - a.count);

  // Bookings by room
  const roomBookings: { [key: string]: number } = {};
  allBookings.forEach(b => {
    roomBookings[b.roomName] = (roomBookings[b.roomName] || 0) + 1;
  });
  const bookingsByRoom = Object.entries(roomBookings)
    .map(([room, count]) => ({
      room,
      count,
      percentage: (count / totalBookings) * 100,
    }))
    .sort((a, b) => b.count - a.count);

  // Bookings by day of week
  const dayNames = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
  const dayBookings: { [key: string]: number } = {};
  allBookings.forEach(b => {
    const day = new Date(b.date).getDay();
    const dayName = dayNames[day];
    dayBookings[dayName] = (dayBookings[dayName] || 0) + 1;
  });
  const bookingsByDay = dayNames.map(day => ({
    day,
    count: dayBookings[day] || 0,
  }));

  // Bookings by time slot
  const timeSlotBookings: { [key: string]: number } = {};
  allBookings.forEach(b => {
    timeSlotBookings[b.timeSlot] = (timeSlotBookings[b.timeSlot] || 0) + 1;
  });
  const bookingsByTimeSlot = Object.entries(timeSlotBookings)
    .map(([timeSlot, count]) => ({ timeSlot, count }))
    .sort((a, b) => b.count - a.count);

  // Peak hours (top 3 time slots)
  const peakHours = bookingsByTimeSlot.slice(0, 3).map(b => b.timeSlot);

  // Peak days (top 2 days)
  const peakDays = Object.entries(dayBookings)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([day]) => day);

  // Equipment usage
  const equipmentUsage: { [key: string]: number } = {};
  // Note: Equipment field may not be available in all bookings
  const equipmentUsageList: { equipment: string; usageCount: number }[] = [];

  return {
    totalBookings,
    uniqueUsers,
    uniqueRooms,
    averageBookingDuration,
    bookingsByUser: bookingsByUser.slice(0, 10),
    bookingsByRoom: bookingsByRoom.slice(0, 10),
    bookingsByDay,
    bookingsByTimeSlot: bookingsByTimeSlot.slice(0, 10),
    peakHours,
    peakDays,
    equipmentUsage: equipmentUsageList.slice(0, 5),
  };
}

/**
 * Generate report for date range
 */
export function generateDateRangeReport(
  rooms: Room[],
  startDate: string,
  endDate: string
): DateRangeReport {
  const allBookings = rooms.flatMap(room => room.bookings);

  const bookingsInRange = allBookings.filter(
    b => b.date >= startDate && b.date <= endDate
  );

  const totalBookings = bookingsInRange.length;

  // Calculate days in range
  const start = new Date(startDate);
  const end = new Date(endDate);
  const daysInRange = Math.ceil(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  ) + 1;

  const bookingsPerDay =
    daysInRange > 0 ? parseFloat((totalBookings / daysInRange).toFixed(2)) : 0;

  // Daily trends
  const trends: { [key: string]: number } = {};
  bookingsInRange.forEach(b => {
    trends[b.date] = (trends[b.date] || 0) + 1;
  });

  const trendArray = Object.entries(trends)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    startDate,
    endDate,
    totalBookings,
    bookingsPerDay,
    trends: trendArray,
  };
}

/**
 * Get analytics for specific room
 */
export function getRoomAnalytics(rooms: Room[], roomId: string): RoomAnalytics | null {
  const room = rooms.find(r => r.id === roomId);
  if (!room) return null;

  const bookings = room.bookings;
  const totalBookings = bookings.length;

  // Occupancy percentage (bookings / total possible slots)
  const MAX_SLOTS_PER_DAY = 10; // Assuming 10 time slots per day
  const AVERAGE_DAYS = 180; // Average half year
  const occupancyPercentage =
    (totalBookings / (MAX_SLOTS_PER_DAY * AVERAGE_DAYS)) * 100;

  // Average users per booking
  // Count attendees by splitting participants (if available)
  const averageUsersPerBooking = 1;

  // Peak time slots
  const timeSlotCounts: { [key: string]: number } = {};
  bookings.forEach(b => {
    timeSlotCounts[b.timeSlot] = (timeSlotCounts[b.timeSlot] || 0) + 1;
  });
  const peakTimeSlots = Object.entries(timeSlotCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([slot]) => slot);

  return {
    roomName: room.name,
    totalBookings,
    occupancyPercentage: parseFloat(occupancyPercentage.toFixed(1)),
    averageUsersPerBooking,
    peakTimeSlots,
    averageBookingDuration: 1, // Assuming 1 hour per slot
  };
}

/**
 * Get analytics for specific user
 */
export function getUserAnalytics(rooms: Room[], userName: string): UserAnalytics | null {
  const allBookings = rooms
    .flatMap(room =>
      room.bookings.map(booking => ({ ...booking, roomName: room.name }))
    )
    .filter(b => b.bookedBy === userName);

  if (allBookings.length === 0) return null;

  // Total bookings
  const totalBookings = allBookings.length;

  // Average bookings per month (assuming bookings span 12 months)
  const averageBookingsPerMonth = parseFloat((totalBookings / 12).toFixed(1));

  // Favorite rooms
  const roomCounts: { [key: string]: number } = {};
  allBookings.forEach(b => {
    roomCounts[b.roomName] = (roomCounts[b.roomName] || 0) + 1;
  });
  const favoriteRooms = Object.entries(roomCounts)
    .map(([room, count]) => ({ room, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  // Favorite time slots
  const slotCounts: { [key: string]: number } = {};
  allBookings.forEach(b => {
    slotCounts[b.timeSlot] = (slotCounts[b.timeSlot] || 0) + 1;
  });
  const favoriteTimeSlots = Object.entries(slotCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([slot]) => slot);

  return {
    userName,
    totalBookings,
    averageBookingsPerMonth,
    favoriteRooms,
    favoriteTimeSlots,
  };
}

/**
 * Export report as CSV
 */
export function exportReportAsCSV(report: BookingReport): string {
  const lines: string[] = [];

  lines.push('📊 گزارش رزروهای اتاق‌های جلسه');
  lines.push('');
  lines.push(`کل رزروها,${report.totalBookings}`);
  lines.push(`کاربران منحصر به فرد,${report.uniqueUsers}`);
  lines.push(`اتاق‌های منحصر به فرد,${report.uniqueRooms}`);
  lines.push('');

  lines.push('رزروها بر حسب کاربر:');
  lines.push('کاربر,تعداد,درصد');
  report.bookingsByUser.forEach(b => {
    lines.push(`${b.user},${b.count},${b.percentage.toFixed(1)}%`);
  });
  lines.push('');

  lines.push('رزروها بر حسب اتاق:');
  lines.push('اتاق,تعداد,درصد');
  report.bookingsByRoom.forEach(b => {
    lines.push(`${b.room},${b.count},${b.percentage.toFixed(1)}%`);
  });
  lines.push('');

  lines.push('رزروها بر حسب روز:');
  lines.push('روز,تعداد');
  report.bookingsByDay.forEach(b => {
    lines.push(`${b.day},${b.count}`);
  });

  return lines.join('\n');
}

/**
 * Export report as JSON
 */
export function exportReportAsJSON(report: BookingReport): string {
  return JSON.stringify(report, null, 2);
}
