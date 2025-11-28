import React, { useState } from 'react';
import type { Room, Booking } from '../types';
import { ALL_TIME_SLOTS } from '../types';
import Icon from './Icon';
import { useAuth } from '../contexts/AuthContext';
import { formatJalaaliDate, getJalaaliDayName } from '../utils/jalaaliDate';

interface RoomCardProps {
  room: Room;
  onBook: (room: Room) => void;
  onQuickBook: (roomId: string) => void;
  onDeleteBooking: (bookingId: string) => void;
  onEditBooking: (booking: Booking, room: Room) => void;
  onViewSchedule: (room: Room) => void;
  onViewDetails: (room: Room) => void;
  isRecommended?: boolean;
  selectedDate: string;
}

const RoomCard: React.FC<RoomCardProps> = ({ room, onBook, onQuickBook, onDeleteBooking, onEditBooking, onViewSchedule, onViewDetails, isRecommended = false, selectedDate }) => {
  const { currentUser, isAdmin } = useAuth();
  const bookingsForSelectedDate = room.bookings.filter(b => b.date === selectedDate);
  const isAvailableToday = bookingsForSelectedDate.length === 0;
  const isFullyBookedToday = bookingsForSelectedDate.length === ALL_TIME_SLOTS.length;

  const [isCopied, setIsCopied] = useState(false);
  const [isQuickBooked, setIsQuickBooked] = useState(false);

  const getStatus = () => {
    if (isAvailableToday) {
      return { text: 'در دسترس', className: 'bg-emerald-100 text-emerald-800' };
    }
    if (isFullyBookedToday) {
      return { text: 'ظرفیت تکمیل', className: 'bg-rose-100 text-rose-800' };
    }
    return { text: 'رزرو جزئی', className: 'bg-amber-100 text-amber-800' };
  };
  const status = getStatus();

  const handleShare = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?roomId=${room.id}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        setIsCopied(true);
        setTimeout(() => {
          setIsCopied(false);
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy link: ', err);
      });
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setIsCopied(true);
        setTimeout(() => {
          setIsCopied(false);
        }, 2000);
      } catch (err) {
        console.error('Failed to copy link: ', err);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleQuickBookClick = () => {
    onQuickBook(room.id);
    setIsQuickBooked(true);
    setTimeout(() => {
      setIsQuickBooked(false);
    }, 2500);
  };

  const nextAvailableSlot = ALL_TIME_SLOTS.find(slot => !bookingsForSelectedDate.some(b => b.timeSlot === slot));

  const firstBooking = bookingsForSelectedDate[0];
  const canManageFirstBooking = currentUser && firstBooking && ((currentUser.name === firstBooking.bookedBy || currentUser.email === firstBooking.bookedBy) || isAdmin);

  return (
    <div className={`
      bg-white rounded-xl shadow-lg overflow-hidden transition-all duration-300 ease-in-out
      hover:shadow-2xl hover:-translate-y-1
      ${isRecommended ? 'ring-4 ring-offset-2 ring-indigo-500' : 'border border-gray-200'}
    `}>
      <div className="p-6">
        <div className="flex justify-between items-start">
          <h3 className="text-xl font-bold text-gray-800">{room.name}</h3>
          <span className={`px-3 py-1 text-xs font-semibold rounded-full ${status.className}`}>
            {status.text}
          </span>
        </div>

        <div className="mt-4 flex items-center text-gray-600">
          <Icon name="users" className="w-5 h-5 text-gray-400 me-2" />
          <span>ظرفیت: {room.capacity} نفر</span>
        </div>

        <div className="mt-3">
          <h4 className="text-sm font-semibold text-gray-500">تجهیزات:</h4>
          <div className="flex flex-wrap gap-2 mt-2">
            {room.equipment.map(eq => (
              <div key={eq.id} className="flex items-center bg-gray-100 rounded-full px-3 py-1 text-sm text-gray-700">
                <Icon name={eq.name} className="w-4 h-4 me-1.5 text-gray-500" />
                {eq.name}
              </div>
            ))}
          </div>
        </div>
        
        {firstBooking && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-start justify-between text-gray-800">
                    <div className="flex items-center">
                        <Icon name="clock" className="w-5 h-5 me-2 flex-shrink-0 text-gray-500" />
                        <div className="text-sm">
                            <p className="font-semibold">اولین جلسه امروز:</p>
                            <p>{firstBooking.purpose} ({firstBooking.timeSlot})</p>
                            <p className="text-xs text-gray-500 mt-1">توسط: {firstBooking.bookedBy}</p>
                        </div>
                    </div>
                    {canManageFirstBooking && (
                        <div className="flex items-center flex-shrink-0">
                            <button
                                onClick={() => onEditBooking(firstBooking, room)}
                                title="ویرایش این رزرو"
                                className="p-1.5 rounded-full text-gray-400 hover:bg-blue-100 hover:text-blue-600 transition-colors"
                            >
                                <Icon name="edit" className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => onDeleteBooking(firstBooking.id)}
                                title="حذف این رزرو"
                                className="p-1.5 rounded-full text-gray-400 hover:bg-red-100 hover:text-red-600 transition-colors"
                            >
                                <Icon name="trash" className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>
                {bookingsForSelectedDate.length > 0 && (
                  <>
                    <hr className="my-2 border-gray-200" />
                    <p className="text-xs text-center font-medium text-gray-600">
                      {`تعداد جلسات امروز: ${bookingsForSelectedDate.length}`}
                    </p>
                  </>
                )}
            </div>
        )}
      </div>

      <div className="bg-gray-50 p-4 grid grid-cols-2 gap-3">
        <button
          onClick={() => onBook(room)}
          disabled={isFullyBookedToday}
          className={`col-span-2 px-4 py-2 text-base font-semibold text-white rounded-lg shadow-md
            focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors duration-200
            ${!isFullyBookedToday
              ? 'bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500'
              : 'bg-gray-400 cursor-not-allowed'
            }
          `}>
          {isFullyBookedToday ? 'ظرفیت امروز تکمیل' : 'رزرو اتاق'}
        </button>

        {nextAvailableSlot && (
          <button
            onClick={handleQuickBookClick}
            disabled={isQuickBooked}
            className={`col-span-2 px-4 py-2 text-base font-semibold text-white rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-200
              ${isQuickBooked
                ? 'bg-emerald-500 focus:ring-emerald-400'
                : 'bg-teal-600 hover:bg-teal-700 focus:ring-teal-500'
              }
            `}
          >
            {isQuickBooked ? 'رزرو شد!' : `رزرو سریع (${nextAvailableSlot.split(' ')[0]})`}
          </button>
        )}

        <button
          onClick={() => onViewSchedule(room)}
          className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg shadow-md bg-gray-200 text-gray-700 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition-all duration-200"
        >
          <Icon name="list-bullet" className="w-5 h-5" />
          <span>برنامه</span>
        </button>

        <button
          onClick={() => onViewDetails(room)}
          className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg shadow-md bg-gray-200 text-gray-700 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition-all duration-200"
        >
          <Icon name="info-circle" className="w-5 h-5" />
          <span>جزئیات</span>
        </button>

        <button
          onClick={handleShare}
          className={`col-span-2 flex items-center justify-center gap-2 px-4 py-2 text-base font-semibold rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-200
            ${isCopied
              ? 'bg-emerald-500 text-white focus:ring-emerald-400'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300 focus:ring-gray-400'
            }
          `}
        >
          {isCopied ? 'کپی شد!' : 'اشتراک‌گذاری لینک اتاق'}
        </button>
      </div>
    </div>
  );
};

export default React.memo(RoomCard);