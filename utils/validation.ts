/**
 * Validation Utilities
 * فارسی validation و sanitization
 */

/**
 * ایمیل کی تصدیق
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

/**
 * فارسی نام کی تصدیق (حروف اور space)
 */
export const isValidName = (name: string): boolean => {
  if (!name || name.trim().length === 0) return false;
  if (name.length > 100) return false;
  
  // اردو، فارسی، انگریزی حروف کی اجازت
  const nameRegex = /^[\u0600-\u06FF\u0750-\u077F\sa-zA-Z0-9\s'-]+$/;
  return nameRegex.test(name.trim());
};

/**
 * Trim اور sanitize
 */
export const sanitizeInput = (input: string): string => {
  return input.trim().replace(/\s+/g, ' ');
};

/**
 * Password strength check - ساده شده
 * صرف حداقل 6 کاراکتر
 */
export const isStrongPassword = (password: string): {
  isStrong: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  
  if (password.length < 6) {
    errors.push('رمز ورود باید حداقل 6 کاراکتر باشد');
  }
  
  // بیشتر کچھ نہیں - سادہ رکھا ہے
  
  return {
    isStrong: errors.length === 0,
    errors
  };
};

/**
 * Purpose/note validation
 */
export const isValidPurpose = (purpose: string): boolean => {
  const sanitized = sanitizeInput(purpose);
  return sanitized.length > 0 && sanitized.length <= 500;
};

/**
 * Phone number validation (Iran)
 */
export const isValidIranianPhoneNumber = (phone: string): boolean => {
  const phoneRegex = /^(\+98|0)?9\d{9}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

/**
 * URL validation
 */
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * HTML escape برائے XSS prevention
 */
export const escapeHtml = (text: string): string => {
  const map: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, char => map[char]);
};

/**
 * Date range validation
 */
export const isValidDateRange = (startDate: string, endDate: string): boolean => {
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return start <= end;
  } catch {
    return false;
  }
};

/**
 * Participant list validation
 */
export const isValidParticipantList = (participants: any[]): boolean => {
  if (!Array.isArray(participants)) return false;
  
  return participants.every(p => 
    p && 
    typeof p.email === 'string' &&
    typeof p.name === 'string' &&
    isValidEmail(p.email) &&
    isValidName(p.name)
  );
};

/**
 * Room booking validation
 */
export const isValidBooking = (booking: {
  roomId: string;
  timeSlot: string;
  duration: number;
  date: string;
  purpose: string;
  participants?: any[];
}): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!booking.roomId || booking.roomId.trim().length === 0) {
    errors.push('اتاق انتخاب شده معتبر نیست');
  }

  if (!booking.timeSlot || booking.timeSlot.trim().length === 0) {
    errors.push('زمان انتخاب شده معتبر نیست');
  }

  if (!booking.date || booking.date.trim().length === 0) {
    errors.push('تاریخ انتخاب شده معتبر نیست');
  }

  if (booking.duration < 1 || booking.duration > 3) {
    errors.push('مدت زمان باید بین 1 تا 3 ساعت باشد');
  }

  if (!isValidPurpose(booking.purpose)) {
    errors.push('موضوع باید بین 1 تا 500 کاراکتر باشد');
  }

  if (booking.participants && !isValidParticipantList(booking.participants)) {
    errors.push('برخی از شرکت‌کنندگان اطلاعات نامعتبری دارند');
  }

  return {
    valid: errors.length === 0,
    errors
  };
};
