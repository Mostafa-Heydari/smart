

export type EquipmentName = 'پروژکتور' | 'تخته سفید' | 'ویدئو کنفرانس';

// مدت‌های جلسه (ساعت)
export type SessionDuration = 1 | 1.5 | 2 | 2.5 | 3;

export const SESSION_DURATIONS: SessionDuration[] = [1, 1.5, 2, 2.5, 3];

export const ALL_TIME_SLOTS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
];

export interface Equipment {
  id: string;
  name: EquipmentName;
}

export interface Participant {
  id: string;
  name: string;
  email: string;
}

export interface Booking {
  id: string;
  timeSlot: string;
  duration: SessionDuration; // مدت جلسه (ساعت)
  purpose: string;
  date: string; // YYYY-MM-DD
  bookedBy: string;
  participants?: Participant[];
}

export interface Room {
  id: string;
  name: string;
  capacity: number;
  equipment: Equipment[];
  bookings: Booking[];
  description: string;
  imageUrl: string;
}

export interface Filters {
  capacity: number;
  equipment: EquipmentName[];
  showAvailableOnly: boolean;
  timeSlot: string;
  date: string; // YYYY-MM-DD
}

export type SortOption = 'default' | 'name-asc' | 'name-desc' | 'capacity-asc' | 'capacity-desc' | 'availability' | 'next-available';

// FIX: Centralize MainView type to be used across components.
export type MainView = 'dashboard' | 'my-bookings' | 'admin-panel' | 'room-detail';