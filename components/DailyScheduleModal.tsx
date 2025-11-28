import React from 'react';
import type { Room } from '../types';
import { ALL_TIME_SLOTS } from '../types';
import Icon from './Icon';

interface DailyScheduleModalProps {
  room: Room | null;
  date: string;
  onClose: () => void;
}

const DailyScheduleModal: React.FC<DailyScheduleModalProps> = ({ room, date, onClose }) => {
  if (!room) return null;

  const bookingsForDate = room.bookings.filter(b => b.date === date);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md m-4 p-6 transform transition-all" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
            <div>
                <h2 className="text-xl font-bold text-gray-800">برنامه روزانه: {room.name}</h2>
                <p className="text-sm text-gray-500">{new Date(date).toLocaleDateString('fa-IR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
            <button onClick={onClose} className="p-2 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto pr-2">
            <ul className="space-y-3">
                {ALL_TIME_SLOTS.map(slot => {
                    const booking = bookingsForDate.find(b => b.timeSlot === slot);
                    const isBooked = !!booking;

                    return (
                        <li key={slot} className={`flex items-center p-3 rounded-lg border ${isBooked ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'}`}>
                            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center me-4 ${isBooked ? 'bg-rose-200 text-rose-700' : 'bg-emerald-200 text-emerald-700'}`}>
                                <Icon name="clock" className="w-5 h-5" />
                            </div>
                            <div className="flex-grow">
                                <p className="font-semibold text-gray-700">{slot}</p>
                                {isBooked ? (
                                    <>
                                        <p className="text-sm text-rose-800">{booking.purpose}</p>
                                        <p className="text-xs text-rose-600 mt-1">توسط: {booking.bookedBy}</p>
                                    </>
                                ) : (
                                    <p className="text-sm text-emerald-800">در دسترس</p>
                                )}
                            </div>
                        </li>
                    )
                })}
            </ul>
        </div>
        
        <div className="flex justify-end mt-6">
          <button onClick={onClose} className="px-5 py-2 text-base font-medium text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyScheduleModal;