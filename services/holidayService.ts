/**
 * Holiday Service - مدیریت روزهای تعطیل
 */

export interface Holiday {
  id: string;
  date: string; // YYYY-MM-DD format (Jalaali)
  name: string;
  description?: string;
  isOff: boolean; // آیا این روز تعطیل است؟
}

const HOLIDAYS_STORAGE_KEY = 'meetingRoomHolidays';

/**
 * دریافت تمام تعطیلات
 */
export const getHolidays = (): Holiday[] => {
  try {
    const data = localStorage.getItem(HOLIDAYS_STORAGE_KEY);
    return data ? JSON.parse(data) : getDefaultHolidays();
  } catch (error) {
    console.error('خطا در دریافت تعطیلات:', error);
    return getDefaultHolidays();
  }
};

/**
 * تعطیلات پیشفرض ایران (سال 1403)
 */
export const getDefaultHolidays = (): Holiday[] => {
  return [
    {
      id: 'holiday-1',
      date: '1403-01-01',
      name: 'سال نو',
      description: 'روز اول فروردین - آغاز سال نو',
      isOff: true,
    },
    {
      id: 'holiday-2',
      date: '1403-01-02',
      name: 'دوم فروردین',
      description: 'تعطیل رسمی',
      isOff: true,
    },
    {
      id: 'holiday-3',
      date: '1403-01-03',
      name: 'سوم فروردین',
      description: 'تعطیل رسمی',
      isOff: true,
    },
    {
      id: 'holiday-4',
      date: '1403-01-11',
      name: 'جمهوری اسلامی',
      description: 'روز جمهوری اسلامی',
      isOff: true,
    },
    {
      id: 'holiday-5',
      date: '1403-01-12',
      name: 'تعطیل جمهوری اسلامی',
      description: 'تعطیل مرتبط',
      isOff: true,
    },
    {
      id: 'holiday-6',
      date: '1403-03-20',
      name: 'بهار',
      description: 'روز اول بهار (تقریبی)',
      isOff: true,
    },
    {
      id: 'holiday-7',
      date: '1403-05-01',
      name: 'روز کارگر',
      description: 'روز کارگر',
      isOff: true,
    },
  ];
};

/**
 * بررسی آیا تاریخ تعطیل است
 */
export const isHoliday = (date: string): boolean => {
  const holidays = getHolidays();
  const holiday = holidays.find(h => h.date === date && h.isOff);
  return !!holiday;
};

/**
 * دریافت نام تعطیل
 */
export const getHolidayName = (date: string): string | null => {
  const holidays = getHolidays();
  const holiday = holidays.find(h => h.date === date && h.isOff);
  return holiday?.name || null;
};

/**
 * اضافه کردن تعطیل
 */
export const addHoliday = (date: string, name: string, description?: string): Holiday => {
  try {
    const holidays = getHolidays();
    
    // بررسی تکراری نبودن
    if (holidays.some(h => h.date === date)) {
      throw new Error('این تاریخ قبلاً اضافه شده است');
    }

    const newHoliday: Holiday = {
      id: `holiday-${Date.now()}`,
      date,
      name,
      description,
      isOff: true,
    };

    holidays.push(newHoliday);
    localStorage.setItem(HOLIDAYS_STORAGE_KEY, JSON.stringify(holidays));
    
    console.log('✅ تعطیل اضافه شد:', newHoliday);
    return newHoliday;
  } catch (error) {
    console.error('خطا در اضافه کردن تعطیل:', error);
    throw error;
  }
};

/**
 * ویرایش تعطیل
 */
export const updateHoliday = (id: string, updates: Partial<Omit<Holiday, 'id'>>): Holiday | null => {
  try {
    const holidays = getHolidays();
    const index = holidays.findIndex(h => h.id === id);

    if (index === -1) {
      throw new Error('تعطیل یافت نشد');
    }

    const updatedHoliday = { ...holidays[index], ...updates };
    holidays[index] = updatedHoliday;
    localStorage.setItem(HOLIDAYS_STORAGE_KEY, JSON.stringify(holidays));
    
    console.log('✅ تعطیل ویرایش شد:', updatedHoliday);
    return updatedHoliday;
  } catch (error) {
    console.error('خطا در ویرایش تعطیل:', error);
    return null;
  }
};

/**
 * حذف تعطیل
 */
export const deleteHoliday = (id: string): boolean => {
  try {
    const holidays = getHolidays();
    const filtered = holidays.filter(h => h.id !== id);
    
    if (filtered.length === holidays.length) {
      throw new Error('تعطیل یافت نشد');
    }

    localStorage.setItem(HOLIDAYS_STORAGE_KEY, JSON.stringify(filtered));
    console.log('✅ تعطیل حذف شد:', id);
    return true;
  } catch (error) {
    console.error('خطا در حذف تعطیل:', error);
    return false;
  }
};

/**
 * دریافت تعطیلات یک ماه
 */
export const getHolidaysInMonth = (year: number, month: number): Holiday[] => {
  const holidays = getHolidays();
  const monthStr = String(month).padStart(2, '0');
  return holidays.filter(
    h => h.isOff && h.date.startsWith(`${year}-${monthStr}`)
  );
};

/**
 * دریافت تعطیلات آینده
 */
export const getUpcomingHolidays = (days: number = 30): Holiday[] => {
  const holidays = getHolidays().filter(h => h.isOff);
  const today = new Date();
  const futureDate = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
  
  return holidays.filter(h => {
    const [year, month, day] = h.date.split('-').map(Number);
    const holidayDate = new Date(year, month - 1, day);
    return holidayDate >= today && holidayDate <= futureDate;
  });
};
