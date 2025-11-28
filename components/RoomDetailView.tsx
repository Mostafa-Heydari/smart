import React, { useState, useMemo } from 'react';
import type { Room } from '../types';
import Icon from './Icon';
import { ALL_TIME_SLOTS } from '../types';
import { toGregorianDate } from '../utils/jalaaliDate';

interface RoomDetailViewProps {
  room: Room;
  onBack: () => void;
  onBookNow: (room: Room) => void;
}

const PERSIAN_MONTH_NAMES = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const PERSIAN_WEEKDAY_NAMES = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const RoomDetailView: React.FC<RoomDetailViewProps> = ({ room, onBack, onBookNow }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const changeMonth = (delta: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + delta);
      return newDate;
    });
  };

  const calendarData = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    let startDayOfWeek = firstDay.getDay(); // Sunday is 0

    // Adjust for Persian calendar (Saturday is start)
    startDayOfWeek = (startDayOfWeek + 1) % 7;
    
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    
    const dayStatuses = days.map(day => {
        const dateStr = new Date(year, month, day).toISOString().split('T')[0];
        const bookingsOnDay = room.bookings.filter(b => b.date === dateStr);
        const bookedCount = bookingsOnDay.length;

        if (bookedCount === 0) return 'free';
        if (bookedCount === ALL_TIME_SLOTS.length) return 'full';
        return 'partial';
    });

    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    const todayDate = isCurrentMonth ? today.getDate() : 0;

    const persianDate = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long' }).format(currentDate);

    return { days, startDayOfWeek, dayStatuses, todayDate, persianDate };
  }, [currentDate, room.bookings]);

  const upcomingBookings = useMemo(() => {
    const now = new Date();
    
    return room.bookings
      .filter(b => {
        try {
          // Jalali را به میلادی تبدیل کنید
          const bookingDateIso = toGregorianDate(b.date);
          const endSlot = b.timeSlot.includes(' - ') ? b.timeSlot.split(' - ')[1] : b.timeSlot;
          const bookingDateTime = new Date(`${bookingDateIso}T${endSlot}`);
          
          return bookingDateTime >= now;
        } catch (error) {
          console.warn('تاریخ تبدیل نشد:', b.date);
          return false;
        }
      })
      .sort((a, b) => new Date(`${a.date}T${a.timeSlot}`).getTime() - new Date(`${b.date}T${b.timeSlot}`).getTime());
  }, [room.bookings]);

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 animate-fade-in">
      <div className="flex items-center mb-6">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-600 hover:text-indigo-600 font-semibold transition-colors">
          <Icon name="arrow-left" className="w-5 h-5" />
          <span>بازگشت به لیست</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <img src={room.imageUrl} alt={room.name} className="w-full h-64 object-cover rounded-lg shadow-md mb-4" />
          <h1 className="text-3xl font-bold text-gray-800 mb-2">{room.name}</h1>
          <p className="text-gray-600 mb-6">{room.description}</p>
          
          <div className="flex items-center text-gray-700 mb-6">
            <Icon name="users" className="w-6 h-6 text-gray-500 me-3" />
            <span className="font-semibold">ظرفیت: {room.capacity} نفر</span>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-3">تجهیزات</h3>
            <div className="flex flex-wrap gap-3">
              {room.equipment.map(eq => (
                <div key={eq.id} className="flex items-center bg-gray-100 rounded-full px-4 py-2 text-base text-gray-800">
                  <Icon name={eq.name} className="w-5 h-5 me-2 text-gray-600" />
                  {eq.name}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-bold text-gray-800 mb-4 text-center">تقویم در دسترس بودن</h3>
          
          <div className="flex items-center justify-between mb-4">
              <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-gray-200"><Icon name="chevron-right" className="w-5 h-5" /></button>
              <span className="font-semibold">{calendarData.persianDate}</span>
              <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-gray-200"><Icon name="chevron-left" className="w-5 h-5" /></button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-sm text-gray-500 font-medium mb-2">
              {PERSIAN_WEEKDAY_NAMES.map(day => <div key={day}>{day}</div>)}
          </div>
          
          <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: calendarData.startDayOfWeek }).map((_, i) => <div key={`empty-${i}`}></div>)}
              {calendarData.days.map((day, i) => {
                  const status = calendarData.dayStatuses[i];
                  let bgColor = '';
                  switch(status) {
                      case 'free': bgColor = 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'; break;
                      case 'partial': bgColor = 'bg-amber-100 hover:bg-amber-200 text-amber-800'; break;
                      case 'full': bgColor = 'bg-rose-100 text-rose-800 cursor-not-allowed'; break;
                  }
                  const isToday = day === calendarData.todayDate;
                  
                  return (
                      <div 
                          key={day} 
                          className={`
                              w-full aspect-square flex items-center justify-center rounded-full font-semibold transition-colors
                              ${bgColor}
                              ${isToday ? 'ring-2 ring-indigo-500' : ''}
                          `}
                          title={status === 'free' ? 'آزاد' : (status === 'partial' ? 'رزرو جزئی' : 'ظرفیت تکمیل')}
                      >
                          {day}
                      </div>
                  );
              })}
          </div>
          <div className="mt-4 flex flex-col gap-2 text-xs text-gray-600">
              <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-emerald-100 me-2 border"></span>آزاد</div>
              <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-amber-100 me-2 border"></span>رزرو جزئی</div>
              <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-rose-100 me-2 border"></span>ظرفیت تکمیل</div>
          </div>
        </div>
      </div>
      
      <div className="mt-10">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-indigo-500">رزروهای آینده این اتاق</h2>
        {upcomingBookings.length > 0 ? (
          <ul className="space-y-3">
            {upcomingBookings.map(b => (
              <li key={b.id} className="p-3 bg-gray-50 border rounded-lg flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-800">{b.purpose}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(b.date).toLocaleDateString('fa-IR')} - ساعت {b.timeSlot} (توسط: {b.bookedBy})
                    </p>
                  </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-500 bg-gray-50 p-6 rounded-lg border">هیچ رزروی برای آینده در این اتاق ثبت نشده است.</p>
        )}
      </div>

       <div className="mt-8 flex justify-center">
            <button onClick={() => onBookNow(room)} className="px-8 py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg shadow-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform hover:scale-105">
                همین حالا رزرو کنید
            </button>
        </div>
    </div>
  );
};

export default RoomDetailView;