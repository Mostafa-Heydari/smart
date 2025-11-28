import React, { useState } from 'react';
import { toJalaaliDate, toGregorianDate, getCurrentJalaaliYear } from '../utils/jalaaliDate';

interface JalaaliDatePickerProps {
  value: string; // YYYY-MM-DD format in Jalaali
  onChange: (date: string) => void;
  label?: string;
  className?: string;
}

const JalaaliDatePicker: React.FC<JalaaliDatePickerProps> = ({ value, onChange, label, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [displayValue, setDisplayValue] = useState(value);
  const [currentYear, setCurrentYear] = useState(() => {
    try {
      if (value && value.includes('-')) {
        return parseInt(value.split('-')[0]) || getCurrentJalaaliYear();
      }
      return getCurrentJalaaliYear();
    } catch {
      return getCurrentJalaaliYear();
    }
  });
  
  const [currentMonth, setCurrentMonth] = useState(() => {
    try {
      if (value && value.includes('-')) {
        const m = parseInt(value.split('-')[1]) || 1;
        return m >= 1 && m <= 12 ? m : 1;
      }
      return 1;
    } catch {
      return 1;
    }
  });

  const months = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const days = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

  const getDaysInMonth = (year: number, month: number): number => {
    if (month <= 6) return 31;
    if (month <= 11) return 30;
    // For month 12 (Esfand)
    const isLeap = (year + 1474) % 2820 > 474;
    return isLeap ? 30 : 29;
  };

  const getDayOfWeek = (year: number, month: number, day: number): number => {
    try {
      const jDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const gDate = toGregorianDate(jDate);
      const date = new Date(gDate);
      return (date.getDay() + 1) % 7; // 0 = شنبه
    } catch (e) {
      console.error('Error getting day of week:', e);
      return 0;
    }
  };

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const newDate = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onChange(newDate);
    setDisplayValue(newDate);
    setIsOpen(false);
  };

  const handleToday = () => {
    try {
      const today = new Date();
      const gDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const jDate = toJalaaliDate(gDate);
      onChange(jDate);
      setDisplayValue(jDate);
      const parts = jDate.split('-');
      setCurrentYear(parseInt(parts[0]) || getCurrentJalaaliYear());
      setCurrentMonth(parseInt(parts[1]) || 1);
    } catch (e) {
      console.error('handleToday error:', e);
    }
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayOfMonth = getDayOfWeek(currentYear, currentMonth, 1);
  const calendarDays: (number | null)[] = [];

  // Add empty cells for days before the first day of the month
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }

  // Add days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  const isSelected = (day: number | null) => {
    if (!day || !displayValue) return false;
    const parts = displayValue.split('-');
    if (parts.length < 3) return false;
    const vYear = parseInt(parts[0]);
    const vMonth = parseInt(parts[1]);
    const vDay = parseInt(parts[2]);
    return vYear === currentYear && vMonth === currentMonth && vDay === day;
  };

  return (
    <div className="relative z-40 w-full">
      {label && <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right bg-white hover:bg-gray-50 transition-colors ${className}`}
      >
        {displayValue || 'انتخاب تاریخ'}
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 bg-white border border-gray-300 rounded-lg shadow-2xl p-4 z-[9999] w-80 right-0 max-h-[420px] overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <button type="button" onClick={handlePrevMonth} className="text-lg font-bold px-2">◀</button>
            <span className="font-bold text-center flex-1">{months[currentMonth - 1]} {currentYear}</span>
            <button type="button" onClick={handleNextMonth} className="text-lg font-bold px-2">▶</button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-4">
            {days.map(d => <div key={d} className="text-center font-bold text-sm py-1">{d}</div>)}
            {calendarDays.map((day, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => day && handleSelectDay(day)}
                className={`p-2 text-sm rounded transition-colors ${
                  day 
                    ? (isSelected(day) 
                      ? 'bg-indigo-600 text-white font-bold' 
                      : 'hover:bg-gray-100')
                    : ''
                }`}
                disabled={!day}
              >
                {day}
              </button>
            ))}
          </div>

          <div className="flex gap-2 sticky bottom-0 bg-white pt-2 border-t mt-2">
            <button 
              type="button"
              onClick={handleToday} 
              className="flex-1 px-3 py-2 bg-indigo-500 text-white rounded text-sm hover:bg-indigo-600 transition-colors"
            >
              امروز
            </button>
            <button 
              type="button"
              onClick={() => setIsOpen(false)} 
              className="flex-1 px-3 py-2 bg-gray-300 text-gray-700 rounded text-sm hover:bg-gray-400 transition-colors"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default JalaaliDatePicker;
