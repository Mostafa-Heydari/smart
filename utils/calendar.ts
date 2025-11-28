import type { Booking } from '../types.js';

// Function to format date for iCalendar standard (YYYYMMDDTHHMMSSZ)
const toICSDate = (date: Date): string => {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
};

export const generateICSFile = (booking: Booking, roomName: string): void => {
  const [startTimeStr, endTimeStr] = booking.timeSlot.split(' - ');
  
  // Handle cases where time might be just HH:MM
  const safeStartTime = startTimeStr.length === 5 ? startTimeStr + ':00' : startTimeStr;
  const safeEndTime = endTimeStr.length === 5 ? endTimeStr + ':00' : endTimeStr;

  const startDate = new Date(`${booking.date}T${safeStartTime}`);
  const endDate = new Date(`${booking.date}T${safeEndTime}`);

  // Basic validation
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    console.error("Invalid date created for ICS file", booking);
    throw new Error("خطا در ایجاد فایل تقویم به دلیل فرمت نامعتبر تاریخ.");
  }

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SmartRoomManager//EN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@smartroom.manager`,
    `DTSTAMP:${toICSDate(new Date())}`,
    `DTSTART:${toICSDate(startDate)}`,
    `DTEND:${toICSDate(endDate)}`,
    `SUMMARY:${booking.purpose}`,
    `LOCATION:${roomName}`,
    `DESCRIPTION:رزرو شده توسط: ${booking.bookedBy}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  try {
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `meeting-${booking.purpose.replace(/\s+/g, '_')}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href); // Clean up memory
  } catch (error) {
    console.error("Error creating ICS file blob:", error);
    throw new Error("خطا در ایجاد فایل تقویم.");
  }
};