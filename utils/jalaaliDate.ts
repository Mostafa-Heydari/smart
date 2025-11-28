import jalaali from 'jalaali-js';

const pad = (n: number) => String(n).padStart(2, '0');

export const toJalaaliDate = (gregorianDate: string): string => {
  try {
    const [gy, gm, gd] = gregorianDate.split('-').map(Number);
    const { jy, jm, jd } = jalaali.toJalaali(gy, gm, gd);
    return `${jy}-${pad(jm)}-${pad(jd)}`;
  } catch (e) {
    console.error('toJalaaliDate error:', e);
    return gregorianDate;
  }
};

export const toGregorianDate = (jalaaliDate: string): string => {
  try {
    const [jy, jm, jd] = jalaaliDate.split('-').map(Number);
    const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
    return `${gy}-${pad(gm)}-${pad(gd)}`;
  } catch (e) {
    console.error('toGregorianDate error:', e);
    return jalaaliDate;
  }
};

export const getCurrentJalaaliYear = (): number => {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const day = today.getDate();
  const { jy } = jalaali.toJalaali(year, month, day);
  return jy;
};

export const getTodayJalaaliDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = pad(today.getMonth() + 1);
  const day = pad(today.getDate());
  const gDate = `${year}-${month}-${day}`;
  return toJalaaliDate(gDate);
};

export const formatJalaaliDate = (jalaaliDate: string): string => {
  try {
    const [year, month, day] = jalaaliDate.split('-');
    const months = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
    const monthName = months[parseInt(month) - 1] || 'نامعلوم';
    return `${day} ${monthName} ${year}`;
  } catch (error) {
    console.error('Error formatting Jalaali date:', error);
    return jalaaliDate;
  }
};

export const getJalaaliDayName = (dateString: string): string => {
  try {
    const gregorianDate = toGregorianDate(dateString);
    const date = new Date(gregorianDate);
    const days = ['یکشنبه', 'دوشنبه', 'سهشنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
    return days[date.getDay()];
  } catch (error) {
    console.error('Error getting Jalaali day name:', error);
    return '';
  }
};

export const formatJalaaliDateWithDay = (jalaaliDate: string): string => {
  try {
    const dayName = getJalaaliDayName(jalaaliDate);
    const formatted = formatJalaaliDate(jalaaliDate);
    return `${dayName} ${formatted}`;
  } catch (error) {
    console.error('Error formatting Jalaali date with day:', error);
    return jalaaliDate;
  }
};
