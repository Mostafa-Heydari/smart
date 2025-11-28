import React, { useMemo } from 'react';
import type { Room, Booking } from '../types';
import { useAuth } from '../contexts/AuthContext';
import Icon from './Icon';
import { generateICSFile } from '../utils/calendar';
import { useFeedback } from '../contexts/FeedbackContext';
import { formatJalaaliDate, toGregorianDate } from '../utils/jalaaliDate';
import { calculateEndTime } from '../utils/bookingUtils';

interface MyBookingsViewProps {
  rooms: Room[];
  onEditBooking: (booking: Booking, room: Room) => void;
  onDeleteBooking: (bookingId: string) => void;
}

const MyBookingsView: React.FC<MyBookingsViewProps> = ({ rooms, onEditBooking, onDeleteBooking }) => {
  const { currentUser } = useAuth();
  const { showFeedback } = useFeedback();

  const handleAddToCalendar = (booking: Booking, roomName: string) => {
    try {
        generateICSFile(booking, roomName);
    } catch (error: any) {
        showFeedback({ type: 'error', message: error.message });
    }
  };

  const { upcomingBookings, pastBookings } = useMemo(() => {
    if (!currentUser) {
      return { upcomingBookings: [], pastBookings: [] };
    }

    const allUserBookings = rooms
      .flatMap(room => room.bookings.map(booking => ({ ...booking, roomName: room.name, roomId: room.id })))
      .filter(booking => {
        const bookedByNormalized = (booking.bookedBy || '').trim().toLowerCase();
        const currentUserNormalized = (currentUser?.name || currentUser?.email || '').trim().toLowerCase();
        return bookedByNormalized === currentUserNormalized;
      });

    allUserBookings.sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.timeSlot}`);
      const dateB = new Date(`${b.date}T${b.timeSlot}`);
      return dateA.getTime() - dateB.getTime();
    });

    const now = new Date();
    
    const endTimeA = (booking: any) => {
      const duration = booking.duration || 1;
      const endTime = calculateEndTime(booking.timeSlot, duration);
      const [hours, minutes] = endTime.split(':').map(Number);
      return {
        date: booking.date,
        time: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
      };
    };

    // مقایسه بر اساس ISO format (میلادی تبدیل شده از Jalali)
    const upcoming = allUserBookings.filter(b => {
      const end = endTimeA(b);
      try {
        // Jalali را به میلادی تبدیل کنید
        const bookingDateIso = toGregorianDate(end.date);
        const bookingDateTime = new Date(`${bookingDateIso}T${end.time}`);
        
        if (bookingDateTime >= now) {
          return true;
        }
      } catch (error) {
        console.warn('تاریخ تبدیل نشد:', b.date);
      }
      return false;
    });
    const past = allUserBookings.filter(b => !upcoming.includes(b));

    return { upcomingBookings: upcoming, pastBookings: past.reverse() };
  }, [rooms, currentUser]);

  if (!currentUser) {
    return (
      <div className="text-center py-16 px-6 bg-white rounded-xl shadow-lg border border-gray-200">
        <h3 className="text-xl font-semibold text-gray-700">صفحه رزروهای من</h3>
        <p className="text-gray-500 mt-2">برای مشاهده و مدیریت رزروهای خود، لطفا ابتدا وارد سیستم شوید.</p>
      </div>
    );
  }

  const BookingRow: React.FC<{ booking: any, isUpcoming: boolean }> = ({ booking, isUpcoming }) => {
    const originalRoom = rooms.find(r => r.id === booking.roomId);
    if (!originalRoom) return null;

    // محاسبہ کریں end time
    const duration = booking.duration || 1;
    const endTime = calculateEndTime(booking.timeSlot, duration);
    const displayTimeSlot = `${booking.timeSlot} - ${endTime}`;

    return (
      <li className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="flex-grow">
          <p className="font-bold text-gray-800">{booking.purpose}</p>
          <div className="text-sm text-gray-600 mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <span><strong>اتاق:</strong> {booking.roomName}</span>
            <span><strong>تاریخ:</strong> {formatJalaaliDate(booking.date)}</span>
            <span><strong>ساعت:</strong> {displayTimeSlot}</span>
            <span><strong>مدت:</strong> {booking.duration || 1} ساعت</span>
          </div>
        </div>
        {isUpcoming && (
          <div className="flex items-center gap-2 flex-shrink-0">
             <button
              onClick={() => handleAddToCalendar(booking, booking.roomName)}
              className="px-3 py-1.5 text-sm font-semibold text-emerald-700 bg-emerald-100 rounded-lg hover:bg-emerald-200 transition-colors flex items-center gap-1"
              title="افزودن به تقویم"
            >
              <Icon name="calendar" className="w-4 h-4" />
              تقویم
            </button>
            <button
              onClick={() => onEditBooking(booking, originalRoom)}
              className="px-3 py-1.5 text-sm font-semibold text-blue-700 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors flex items-center gap-1"
            >
              <Icon name="edit" className="w-4 h-4" />
              ویرایش
            </button>
            <button
              onClick={() => onDeleteBooking(booking.id)}
              className="px-3 py-1.5 text-sm font-semibold text-red-700 bg-red-100 rounded-lg hover:bg-red-200 transition-colors flex items-center gap-1"
            >
              <Icon name="trash" className="w-4 h-4" />
              حذف
            </button>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-12">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-indigo-500">جلسات آینده</h2>
        {upcomingBookings.length > 0 ? (
          <ul className="space-y-4">
            {upcomingBookings.map(booking => <BookingRow key={booking.id} booking={booking} isUpcoming={true} />)}
          </ul>
        ) : (
          <p className="text-gray-500 bg-white p-6 rounded-lg border">شما هیچ جلسه رزرو شده‌ای برای آینده ندارید.</p>
        )}
      </div>
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-gray-300">جلسات گذشته</h2>
        {pastBookings.length > 0 ? (
          <ul className="space-y-4">
            {pastBookings.map(booking => <BookingRow key={booking.id} booking={booking} isUpcoming={false} />)}
          </ul>
        ) : (
          <p className="text-gray-500 bg-white p-6 rounded-lg border">شما هیچ جلسه گذشته‌ای ندارید.</p>
        )}
      </div>
    </div>
  );
};

export default MyBookingsView;