import React from 'react';
import type { Room, Booking } from '../types';
import { ALL_TIME_SLOTS } from '../types';
import Icon from './Icon';
import { useAuth } from '../contexts/AuthContext';

interface TimelineViewProps {
  rooms: Room[];
  selectedDate: string;
  onBook: (room: Room, timeSlot: string) => void;
  onDeleteBooking: (bookingId: string) => void;
  onEditBooking: (booking: Booking, room: Room) => void;
}

const TimelineView: React.FC<TimelineViewProps> = ({ rooms, selectedDate, onBook, onDeleteBooking, onEditBooking }) => {
  const { currentUser, isAdmin } = useAuth();

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-x-auto">
      <div className="min-w-[800px]">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-50">
              <th className="sticky start-0 bg-gray-50 p-3 text-sm font-semibold text-gray-700 border-b border-e w-48 text-start">اتاق</th>
              {ALL_TIME_SLOTS.map(slot => (
                <th key={slot} className="p-3 text-sm font-semibold text-gray-700 border-b text-center">
                  {slot}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map(room => {
              const bookingsForDate = room.bookings.filter(b => b.date === selectedDate);
              return (
                <tr key={room.id} className="group hover:bg-gray-50">
                  <td className="sticky start-0 bg-white group-hover:bg-gray-50 p-3 text-sm font-bold text-gray-800 border-b border-e w-48">
                    {room.name}
                    <div className="text-xs font-normal text-gray-500">ظرفیت: {room.capacity} نفر</div>
                  </td>
                  {ALL_TIME_SLOTS.map(slot => {
                    const booking = bookingsForDate.find(b => b.timeSlot === slot);
                    if (booking) {
                      const canManage = (currentUser?.name === booking.bookedBy || currentUser?.email === booking.bookedBy) || isAdmin;
                      return (
                        <td
                          key={slot}
                          className="border-b p-2 text-center align-middle"
                          title={`${booking.purpose} - توسط: ${booking.bookedBy}`}
                        >
                          <div className="bg-rose-100 text-rose-800 text-xs p-2 rounded-md truncate relative group/booking">
                            <p className="font-semibold">{booking.purpose}</p>
                            <p className="text-rose-700 text-[10px]">{booking.bookedBy}</p>
                            {canManage && (
                                <div className="absolute top-1 end-1 flex items-center opacity-0 group-hover/booking:opacity-100 transition-opacity">
                                   <button 
                                     onClick={() => onEditBooking(booking, room)}
                                     className="p-1 rounded-full bg-rose-200 text-rose-700 hover:bg-rose-300"
                                     title="ویرایش رزرو"
                                   >
                                      <Icon name="edit" className="w-3 h-3" />
                                   </button>
                                   <button 
                                    onClick={() => onDeleteBooking(booking.id)}
                                    className="p-1 rounded-full bg-rose-200 text-rose-700 hover:bg-rose-300"
                                    title="حذف رزرو"
                                   >
                                      <Icon name="trash" className="w-3 h-3" />
                                   </button>
                                </div>
                            )}
                          </div>
                        </td>
                      );
                    }
                    return (
                      <td key={slot} className="border-b p-2 text-center align-middle">
                        <button
                          onClick={() => onBook(room, slot)}
                          className="w-full h-full bg-emerald-50 text-emerald-50 rounded-md hover:bg-emerald-200 hover:text-emerald-700 transition-all duration-200 flex items-center justify-center group/cell"
                          aria-label={`رزرو اتاق ${room.name} در ساعت ${slot}`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 opacity-0 group-hover/cell:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                          </svg>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TimelineView;