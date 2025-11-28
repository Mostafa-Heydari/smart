// Types برای پایگاه داده

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  phone?: string;
  department?: string;
  role: 'admin' | 'manager' | 'user';
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Room {
  id: string;
  name: string;
  description: string;
  capacity: number;
  location: string;
  image_url: string;
  created_at: Date;
  updated_at: Date;
}

export interface Equipment {
  id: string;
  room_id: string;
  name: 'پروژکتور' | 'تخته سفید' | 'ویدئو کنفرانس' | 'دوربین' | 'میکروفون' | 'اسپیکر';
  quantity: number;
  created_at: Date;
}

export interface Booking {
  id: string;
  room_id: string;
  user_id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD (Jalali)
  time_slot: string; // HH:MM - HH:MM
  start_time: Date; // Gregorian DateTime
  end_time: Date; // Gregorian DateTime
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  is_recurring: boolean;
  recurrence_pattern?: string; // JSON
  created_at: Date;
  updated_at: Date;
}

export interface Holiday {
  id: string;
  date: string; // YYYY-MM-DD (Jalali)
  name: string;
  is_active: boolean;
  created_at: Date;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  entity_type: 'booking' | 'room' | 'user' | 'equipment';
  entity_id: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  created_at: Date;
}

export interface Notification {
  id: string;
  user_id: string;
  booking_id: string;
  type: 'email' | 'sms' | 'push';
  status: 'pending' | 'sent' | 'failed';
  recipient: string;
  subject?: string;
  message: string;
  sent_at?: Date;
  failed_reason?: string;
  created_at: Date;
}

export interface Settings {
  id: string;
  key: string;
  value: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

