import React, { useMemo, useState } from 'react';
import type { Room, Booking } from '../types';
import { ALL_TIME_SLOTS } from '../types';
import Icon from './Icon';
import BarChart from './BarChart';
import HolidayManagement from './HolidayManagement';
import AdminDashboard from './AdminDashboard';
import EquipmentManagement from './EquipmentManagement';
import ReportsView from './ReportsView';
import AdminManagement from './AdminManagement';
import RoomManagement from './RoomManagement';
import AdminRoomsPanel from './AdminRoomsPanel';
import { formatJalaaliDate, getJalaaliDayName, toJalaaliDate } from '../utils/jalaaliDate';

interface AdminViewProps {
  rooms: Room[];
  onEditBooking: (booking: Booking, room: Room) => void;
  onDeleteBooking: (bookingId: string) => void;
  onUpdateRoom: (room: Room) => void;
  onAddRoom?: (room: Omit<Room, 'id'>) => void;
  onDeleteRoom?: (roomId: string) => void;
  onBack?: () => void;
}

type AdminTab = 'list' | 'dashboard' | 'holidays' | 'equipment' | 'reports' | 'users' | 'rooms';

const WEEKDAY_NAMES_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];

const AdminView: React.FC<AdminViewProps> = ({ rooms, onEditBooking, onDeleteBooking, onUpdateRoom, onAddRoom, onDeleteRoom, onBack }) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('list');

  const analyticsData = useMemo(() => {
    const allBookings = rooms.flatMap(room => 
        room.bookings.map(booking => ({ ...booking, roomName: room.name }))
    );

    const roomUsage = rooms.map(room => ({
        name: room.name,
        value: room.bookings.length,
    })).sort((a, b) => b.value - a.value);

    const dayUsage: { [key: string]: number } = {};
    allBookings.forEach(b => {
      const day = new Date(b.date).getDay();
      const dayName = WEEKDAY_NAMES_FA[day];
      dayUsage[dayName] = (dayUsage[dayName] || 0) + 1;
    });
    const busiestDays = Object.entries(dayUsage).map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);


    const timeSlotUsage: { [key: string]: number } = {};
     ALL_TIME_SLOTS.forEach(slot => { timeSlotUsage[slot] = 0 });
    allBookings.forEach(b => {
        timeSlotUsage[b.timeSlot] = (timeSlotUsage[b.timeSlot] || 0) + 1;
    });
    const busiestSlots = Object.entries(timeSlotUsage).map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

    return {
        totalBookings: allBookings.length,
        totalRooms: rooms.length,
        occupancyRate: allBookings.length / (rooms.length * ALL_TIME_SLOTS.length) * 100, // Very basic rate
        roomUsage,
        busiestDays,
        busiestSlots
    };
  }, [rooms]);

  const allUpcomingBookings = useMemo(() => {
    const allBookings = rooms
      .flatMap(room => room.bookings.map(booking => ({ ...booking, roomName: room.name, roomId: room.id })));

    allBookings.sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.timeSlot.split(' - ')[0]}`);
      const dateB = new Date(`${b.date}T${b.timeSlot.split(' - ')[0]}`);
      return dateB.getTime() - dateA.getTime(); // نزولی: جدیدترین اول
    });

    return allBookings;
  }, [rooms]);

  interface BookingWithRoom extends Booking {
    roomName: string;
    roomId: string;
  }

  const BookingRow: React.FC<{ booking: BookingWithRoom }> = ({ booking }) => {
    const originalRoom = rooms.find(r => r.id === booking.roomId);
    if (!originalRoom) return null;

    return (
      <tr className="hover:bg-gray-50">
        <td className="p-3 text-sm text-gray-800">{booking.purpose}</td>
        <td className="p-3 text-sm text-gray-600">{booking.roomName}</td>
        <td className="p-3 text-sm text-gray-600">{formatJalaaliDate(toJalaaliDate(booking.date))}</td>
        <td className="p-3 text-sm text-gray-600">{booking.timeSlot}</td>
        <td className="p-3 text-sm text-gray-600">{booking.bookedBy}</td>
        <td className="p-3 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEditBooking(booking, originalRoom)}
              className="p-1.5 rounded-full text-blue-600 bg-blue-100 hover:bg-blue-200 transition-colors"
              title="ویرایش این رزرو"
            >
              <Icon name="edit" className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDeleteBooking(booking.id)}
              className="p-1.5 rounded-full text-red-600 bg-red-100 hover:bg-red-200 transition-colors"
              title="حذف این رزرو"
            >
              <Icon name="trash" className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>
    );
  };
  
  const StatCard: React.FC<{title: string; value: string | number;}> = ({ title, value }) => (
    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
        <p className="text-sm text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
      <div className="flex justify-between items-center mb-6 pb-4 border-b-2 border-purple-500">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-700 font-medium"
              title="بازگشت"
            >
              ◀ بازگشت
            </button>
          )}
          <h2 className="text-2xl font-bold text-gray-800">پنل مدیریت</h2>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 flex items-center gap-2 ${activeTab === 'list' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
              <Icon name="list-bullet" className="w-5 h-5" />
              <span>لیست رزروها</span>
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
             <Icon name="chart-pie" className="w-5 h-5" />
             <span>داشبورد تحلیلی</span>
            </button>
            <button
              onClick={() => setActiveTab('holidays')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 flex items-center gap-2 ${activeTab === 'holidays' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
             🗓️
             <span>تعطیلات</span>
            </button>
            <button
              onClick={() => setActiveTab('equipment')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 flex items-center gap-2 ${activeTab === 'equipment' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
             🔧
             <span>تجهیزات</span>
            </button>
            <button
              onClick={() => setActiveTab('rooms')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 flex items-center gap-2 ${activeTab === 'rooms' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
             🏠
             <span>اتاق‌ها</span>
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 flex items-center gap-2 ${activeTab === 'reports' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
             📊
             <span>گزارشات</span>
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 flex items-center gap-2 ${activeTab === 'users' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
             👥
             <span>کاربران</span>
            </button>
        </div>
      </div>
      
      {activeTab === 'list' && (
         <>
          <h3 className="text-lg font-semibold text-gray-700 mb-4">تمام رزروهای آینده</h3>
          {allUpcomingBookings.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-start">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-3 text-sm font-semibold text-gray-700 text-start">موضوع</th>
                    <th className="p-3 text-sm font-semibold text-gray-700 text-start">اتاق</th>
                    <th className="p-3 text-sm font-semibold text-gray-700 text-start">تاریخ</th>
                    <th className="p-3 text-sm font-semibold text-gray-700 text-start">ساعت</th>
                    <th className="p-3 text-sm font-semibold text-gray-700 text-start">رزرو کننده</th>
                    <th className="p-3 text-sm font-semibold text-gray-700 text-start">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {allUpcomingBookings.map(booking => (
                    <BookingRow key={booking.id} booking={booking} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 py-8 text-center">در حال حاضر هیچ رزروی برای آینده در سیستم ثبت نشده است.</p>
          )}
        </>
      )}

      {activeTab === 'holidays' && (
        <HolidayManagement />
      )}

      {activeTab === 'equipment' && (
        <EquipmentManagement />
      )}

      {activeTab === 'reports' && (
        <ReportsView rooms={rooms} />
      )}

      {activeTab === 'users' && (
        <AdminManagement />
      )}

      {activeTab === 'dashboard' && (
        <AdminDashboard rooms={rooms} />
      )}

      {activeTab === 'rooms' && (
        <AdminRoomsPanel />
      )}

    </div>
  );
};

export default AdminView;