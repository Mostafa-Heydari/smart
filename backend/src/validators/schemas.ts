import { z } from 'zod';

/**
 * Validation Schemas for API Endpoints
 * Using Zod for runtime type validation and safety
 */

// ============ AUTH SCHEMAS ============

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, 'نام باید حداقل 2 حرف باشد')
    .max(100, 'نام نمی‌تواند بیشتر از 100 حرف باشد')
    .trim(),
  
  email: z
    .string()
    .email('ایمیل معتبر نیست')
    .toLowerCase()
    .trim(),
  
  password: z
    .string()
    .min(6, 'رمز عبور باید حداقل 6 کاراکتر باشد'),
  
  phone: z
    .string()
    .regex(/^09\d{9}$/, 'شماره تلفن باید در فرمت 09XXXXXXXXX باشد')
    .optional(),
  
  department: z
    .string()
    .max(100, 'بخش نمی‌تواند بیشتر از 100 حرف باشد')
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email('ایمیل معتبر نیست')
    .toLowerCase()
    .trim(),
  
  password: z
    .string()
    .min(1, 'رمز عبور الزامی است'),
});

export const passwordResetRequestSchema = z.object({
  email: z
    .string()
    .email('ایمیل معتبر نیست')
    .toLowerCase()
    .trim(),
});

export const passwordResetSchema = z.object({
  token: z.string().min(1, 'توکن الزامی است'),
  
  password: z
    .string()
    .min(8, 'رمز عبور باید حداقل 8 حرف باشد')
    .regex(/[A-Z]/, 'رمز عبور باید شامل حروف بزرگ باشد')
    .regex(/[a-z]/, 'رمز عبور باید شامل حروف کوچک باشد')
    .regex(/[0-9]/, 'رمز عبور باید شامل اعداد باشد'),
});

// ============ USER SCHEMAS ============

export const updateProfileSchema = z.object({
  name: z
    .string()
    .min(2, 'نام باید حداقل 2 حرف باشد')
    .max(100, 'نام نمی‌تواند بیشتر از 100 حرف باشد')
    .trim()
    .optional(),
  
  phone: z
    .string()
    .regex(/^09\d{9}$/, 'شماره تلفن باید در فرمت 09XXXXXXXXX باشد')
    .optional(),
  
  department: z
    .string()
    .max(100, 'بخش نمی‌تواند بیشتر از 100 حرف باشد')
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, 'رمز عبور فعلی الزامی است'),
  
  newPassword: z
    .string()
    .min(8, 'رمز عبور جدید باید حداقل 8 حرف باشد')
    .regex(/[A-Z]/, 'رمز عبور باید شامل حروف بزرگ باشد')
    .regex(/[a-z]/, 'رمز عبور باید شامل حروف کوچک باشد')
    .regex(/[0-9]/, 'رمز عبور باید شامل اعداد باشد'),
});

// ============ ROOM SCHEMAS ============

export const createRoomSchema = z.object({
  name: z
    .string()
    .min(2, 'نام اتاق باید حداقل 2 حرف باشد')
    .max(100, 'نام اتاق نمی‌تواند بیشتر از 100 حرف باشد')
    .trim(),
  
  location: z
    .string()
    .max(200, 'مکان نمی‌تواند بیشتر از 200 حرف باشد')
    .trim()
    .optional(),
  
  capacity: z
    .number()
    .int('ظرفیت باید عدد صحیح باشد')
    .min(1, 'ظرفیت باید حداقل 1 باشد')
    .max(1000, 'ظرفیت نمی‌تواند بیشتر از 1000 باشد'),
  
  hourly_rate: z
    .number()
    .min(0, 'نرخ ساعتی نمی‌تواند منفی باشد')
    .max(10000000, 'نرخ ساعتی خیلی زیاد است')
    .optional()
    .default(0),
  
  amenities: z
    .array(z.string().max(50))
    .optional()
    .default([]),
  
  description: z
    .string()
    .max(1000, 'توضیحات نمی‌تواند بیشتر از 1000 حرف باشد')
    .optional(),
});

export const updateRoomSchema = createRoomSchema.partial();

// ============ BOOKING SCHEMAS ============

export const createBookingSchema = z.object({
  room_id: z
    .string()
    .uuid('شناسه اتاق معتبر نیست'),
  
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ باید در فرمت YYYY-MM-DD باشد'),
  
  time_slot: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'ساعت باید در فرمت HH:MM باشد'),
  
  title: z
    .string()
    .min(2, 'عنوان باید حداقل 2 حرف باشد')
    .max(200, 'عنوان نمی‌تواند بیشتر از 200 حرف باشد')
    .trim(),
  
  description: z
    .string()
    .max(1000, 'توضیحات نمی‌تواند بیشتر از 1000 حرف باشد')
    .optional(),
  
  is_recurring: z
    .boolean()
    .optional()
    .default(false),
  
  recurrence_pattern: z
    .object({
      frequency: z.enum(['daily', 'weekly', 'monthly']),
      interval: z.number().int().min(1).max(365),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    })
    .optional(),
});

export const updateBookingSchema = createBookingSchema.partial().omit({ room_id: true });

export const bookingIdSchema = z.object({
  id: z.string().uuid('شناسه معتبر نیست'),
});

// ============ EQUIPMENT SCHEMAS ============

export const createEquipmentSchema = z.object({
  room_id: z
    .string()
    .uuid('شناسه اتاق معتبر نیست'),
  
  name: z
    .string()
    .min(2, 'نام تجهیز باید حداقل 2 حرف باشد')
    .max(100, 'نام تجهیز نمی‌تواند بیشتر از 100 حرف باشد')
    .trim(),
  
  quantity: z
    .number()
    .int('تعداد باید عدد صحیح باشد')
    .min(1, 'تعداد باید حداقل 1 باشد')
    .max(10000, 'تعداد خیلی زیاد است'),
  
  condition: z
    .enum(['good', 'fair', 'poor', 'maintenance'])
    .optional()
    .default('good'),
});

export const updateEquipmentSchema = createEquipmentSchema.partial();

// ============ HOLIDAY SCHEMAS ============

export const createHolidaySchema = z.object({
  date: z
    .string()
    .date('تاریخ باید در فرمت YYYY-MM-DD باشد'),
  
  name: z
    .string()
    .min(2, 'نام تعطیلی باید حداقل 2 حرف باشد')
    .max(100, 'نام تعطیلی نمی‌تواند بیشتر از 100 حرف باشد')
    .trim(),
  
  description: z
    .string()
    .max(500, 'توضیحات نمی‌تواند بیشتر از 500 حرف باشد')
    .optional(),
  
  is_working_day: z
    .boolean()
    .optional()
    .default(false),
});

export const updateHolidaySchema = createHolidaySchema.partial();

// ============ PAGINATION SCHEMAS ============

export const paginationSchema = z.object({
  page: z
    .number()
    .int('صفحه باید عدد صحیح باشد')
    .min(1, 'صفحه باید حداقل 1 باشد')
    .optional()
    .default(1),
  
  limit: z
    .number()
    .int('تعداد باید عدد صحیح باشد')
    .min(1, 'تعداد باید حداقل 1 باشد')
    .max(100, 'تعداد نمی‌تواند بیشتر از 100 باشد')
    .optional()
    .default(20),
  
  sort: z
    .string()
    .optional(),
  
  search: z
    .string()
    .max(200, 'جستجو نمی‌تواند بیشتر از 200 حرف باشد')
    .optional(),
});

// ============ VALIDATION FUNCTION ============

export function validateRequest<T>(schema: z.ZodSchema<T>, data: unknown): { valid: boolean; data?: T; errors?: Record<string, string> } {
  try {
    const validated = schema.parse(data);
    return { valid: true, data: validated };
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.issues.forEach((issue: any) => {
        const path = issue.path.join('.');
        errors[path] = issue.message;
      });
      return { valid: false, errors };
    }
    return { valid: false, errors: { general: 'خطای نامشخص در validation' } };
  }
}

// ============ TYPE EXPORTS ============

export type RegisterRequest = z.infer<typeof registerSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type UpdateProfileRequest = z.infer<typeof updateProfileSchema>;
export type CreateRoomRequest = z.infer<typeof createRoomSchema>;
export type CreateBookingRequest = z.infer<typeof createBookingSchema>;
export type CreateEquipmentRequest = z.infer<typeof createEquipmentSchema>;
export type CreateHolidayRequest = z.infer<typeof createHolidaySchema>;

