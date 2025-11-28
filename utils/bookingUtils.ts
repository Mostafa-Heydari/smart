/**
 * Booking Utilities
 * Helper functions for booking calculations
 */

import type { SessionDuration } from '../types';

/**
 * Calculate end time based on start time and duration
 * @param startTime - Start time in "HH:MM" format
 * @param duration - Duration in hours (1, 1.5, 2, 2.5, 3)
 * @returns End time in "HH:MM" format
 */
export const calculateEndTime = (startTime: string, duration: SessionDuration): string => {
  const [hours, minutes] = startTime.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + Math.round(duration * 60);
  
  const endHours = Math.floor(totalMinutes / 60);
  const endMinutes = totalMinutes % 60;
  
  return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
};

/**
 * Format time slot with duration
 * @param startTime - Start time in "HH:MM" format
 * @param duration - Duration in hours
 * @returns Formatted string like "09:00 - 10:30"
 */
export const formatTimeSlotWithDuration = (startTime: string, duration: SessionDuration): string => {
  const endTime = calculateEndTime(startTime, duration);
  return `${startTime} - ${endTime}`;
};

/**
 * Get duration label in Persian
 */
export const getDurationLabel = (duration: SessionDuration): string => {
  const labels: Record<SessionDuration, string> = {
    1: '۱ ساعت',
    1.5: '۱.۵ ساعت',
    2: '۲ ساعت',
    2.5: '۲.۵ ساعت',
    3: '۳ ساعت',
  };
  return labels[duration];
};

/**
 * Check if time slot is available considering duration
 * @param startTime - Start time
 * @param duration - Duration
 * @param bookedSlots - Array of booked time ranges
 * @returns true if available
 */
export const isTimeSlotAvailable = (
  startTime: string,
  duration: SessionDuration,
  bookedSlots: string[]
): boolean => {
  const requestedStart = convertTimeToMinutes(startTime);
  const requestedEnd = requestedStart + Math.round(duration * 60);

  for (const bookedSlot of bookedSlots) {
    const [start, end] = bookedSlot.split(' - ');
    const bookedStart = convertTimeToMinutes(start);
    const bookedEnd = convertTimeToMinutes(end);

    // Check for overlap
    if (!(requestedEnd <= bookedStart || requestedStart >= bookedEnd)) {
      return false;
    }
  }

  return true;
};

/**
 * Convert time string to minutes
 */
const convertTimeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Get available time slots for a duration
 */
export const getAvailableTimeSlots = (
  allTimeSlots: string[],
  duration: SessionDuration,
  bookedSlots: string[]
): string[] => {
  return allTimeSlots.filter(slot => isTimeSlotAvailable(slot, duration, bookedSlots));
};
