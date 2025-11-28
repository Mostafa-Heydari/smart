import React, { useMemo } from 'react';
import type { Room } from '../types';
import { ALL_TIME_SLOTS } from '../types';
import BarChart from './BarChart';
import { formatJalaaliDate, toJalaaliDate, getTodayJalaaliDate } from '../utils/jalaaliDate';
import { getHolidays } from '../services/holidayService';

interface AdminDashboardProps {
  rooms: Room[];
}

const WEEKDAY_NAMES_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];

const AdminDashboard: React.FC<AdminDashboardProps> = ({ rooms }) => {
  const dashboardData = useMemo(() => {
    const allBookings = rooms.flatMap(room => 
      room.bookings.map(booking => ({ ...booking, roomName: room.name, roomId: room.id }))
    );

    const now = new Date();
    const todayJalaali = getTodayJalaaliDate();
    
    // Total bookings
    const totalBookings = allBookings.length;
    const upcomingBookings = allBookings.filter(b => new Date(b.date) >= now).length;
    const pastBookings = allBookings.filter(b => new Date(b.date) < now).length;

    // Room usage
    const roomUsage = rooms.map(room => ({
      name: room.name,
      value: room.bookings.length,
    })).sort((a, b) => b.value - a.value);

    // Busiest days
    const dayUsage: { [key: string]: number } = {};
    allBookings.forEach(b => {
      const day = new Date(b.date).getDay();
      const dayName = WEEKDAY_NAMES_FA[day];
      dayUsage[dayName] = (dayUsage[dayName] || 0) + 1;
    });
    const busiestDays = Object.entries(dayUsage)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    // Busiest time slots
    const timeSlotUsage: { [key: string]: number } = {};
    ALL_TIME_SLOTS.forEach(slot => { timeSlotUsage[slot] = 0; });
    allBookings.forEach(b => {
      timeSlotUsage[b.timeSlot] = (timeSlotUsage[b.timeSlot] || 0) + 1;
    });
    const busiestSlots = Object.entries(timeSlotUsage)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // User statistics
    const userBookings: { [key: string]: number } = {};
    allBookings.forEach(b => {
      userBookings[b.bookedBy] = (userBookings[b.bookedBy] || 0) + 1;
    });
    const topUsers = Object.entries(userBookings)
      .map(([name, count]) => ({ name, value: count }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Equipment usage
    const equipmentUsage: { [key: string]: number } = {};
    allBookings.forEach(b => {
      if (b.equipment && b.equipment.length > 0) {
        b.equipment.forEach(eq => {
          equipmentUsage[eq] = (equipmentUsage[eq] || 0) + 1;
        });
      }
    });
    const topEquipment = Object.entries(equipmentUsage)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Occupancy rate
    const totalCapacity = ALL_TIME_SLOTS.length * rooms.length;
    const occupancyRate = totalBookings > 0 ? ((totalBookings / totalCapacity) * 100).toFixed(1) : '0';

    // Average bookings per room
    const avgBookingsPerRoom = rooms.length > 0 ? (totalBookings / rooms.length).toFixed(1) : '0';

    // Holidays overview
    const holidays = getHolidays();
    const upcomingHolidays = holidays.filter(h => h.date >= todayJalaali).slice(0, 5);

    return {
      totalBookings,
      upcomingBookings,
      pastBookings,
      totalRooms: rooms.length,
      occupancyRate: parseFloat(occupancyRate),
      avgBookingsPerRoom: parseFloat(avgBookingsPerRoom),
      roomUsage,
      busiestDays,
      busiestSlots,
      topUsers,
      topEquipment,
      upcomingHolidays,
    };
  }, [rooms]);

  const StatCard: React.FC<{title: string; value: string | number; unit?: string; color?: string;}> = 
    ({ title, value, unit = '', color = 'text-gray-800' }) => (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <p className="text-xs text-gray-500 font-medium uppercase">{title}</p>
      <div className="mt-2 flex items-baseline gap-1">
        <p className={`text-3xl font-bold ${color}`}>{value}</p>
        {unit && <p className="text-sm text-gray-500">{unit}</p>}
      </div>
    </div>
  );

  const ChartSection: React.FC<{title: string; children: React.ReactNode;}> = 
    ({ title, children }) => (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">{title}</h3>
      {children}
    </div>
  );

  const TopListItem: React.FC<{rank: number; label: string; value: number;}> = 
    ({ rank, label, value }) => (
    <div className="flex items-center justify-between py-2 px-3 hover:bg-white rounded-md transition-colors">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
          {rank}
        </span>
        <span className="text-sm text-gray-700">{label}</span>
      </div>
      <span className="text-sm font-semibold text-purple-600">{value}</span>
    </div>
  );

  const HolidayItem: React.FC<{date: string; name: string;}> = ({ date, name }) => (
    <div className="flex items-center justify-between py-2 px-3 hover:bg-red-50 rounded-md transition-colors border-l-3 border-red-400">
      <span className="text-sm text-gray-700">{name}</span>
      <span className="text-xs text-gray-500">{date}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Statistics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          title="کل رزروها" 
          value={dashboardData.totalBookings}
          color="text-blue-600"
        />
        <StatCard 
          title="رزروهای آینده" 
          value={dashboardData.upcomingBookings}
          color="text-green-600"
        />
        <StatCard 
          title="تعداد اتاق‌ها" 
          value={dashboardData.totalRooms}
          color="text-purple-600"
        />
        <StatCard 
          title="درصد اشغال" 
          value={dashboardData.occupancyRate.toFixed(1)}
          unit="%"
          color="text-orange-600"
        />
      </div>

      {/* Secondary Statistics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard 
          title="میانگین رزرو به ازای هر اتاق" 
          value={dashboardData.avgBookingsPerRoom}
          color="text-indigo-600"
        />
        <StatCard 
          title="رزروهای گذشته" 
          value={dashboardData.pastBookings}
          color="text-gray-600"
        />
      </div>

      {/* Charts and Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Room Usage Chart */}
        <ChartSection title="🏢 استفاده از اتاق‌ها">
          <BarChart data={dashboardData.roomUsage.slice(0, 6)} />
        </ChartSection>

        {/* Busiest Days Chart */}
        <ChartSection title="📅 پرتردد‌ترین روزهای هفته">
          <BarChart data={dashboardData.busiestDays} />
        </ChartSection>

        {/* Busiest Time Slots Chart */}
        <ChartSection title="⏰ پرتردد‌ترین ساعات روز">
          <BarChart data={dashboardData.busiestSlots} />
        </ChartSection>

        {/* Top Users */}
        <ChartSection title="👥 کاربران پر‌استفاده‌کننده">
          <div className="space-y-1">
            {dashboardData.topUsers.length > 0 ? (
              dashboardData.topUsers.map((user, idx) => (
                <TopListItem 
                  key={user.name}
                  rank={idx + 1} 
                  label={user.name} 
                  value={user.value}
                />
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">هیچ رزروی ثبت نشده است</p>
            )}
          </div>
        </ChartSection>

        {/* Equipment Usage */}
        <ChartSection title="🔧 تجهیزات پرمورد استفاده">
          <div className="space-y-1">
            {dashboardData.topEquipment.length > 0 ? (
              dashboardData.topEquipment.map((eq, idx) => (
                <TopListItem 
                  key={eq.name}
                  rank={idx + 1} 
                  label={eq.name} 
                  value={eq.value}
                />
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">تجهیزی استفاده نشده است</p>
            )}
          </div>
        </ChartSection>

        {/* Upcoming Holidays */}
        <ChartSection title="🗓️ تعطیلات آینده">
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {dashboardData.upcomingHolidays.length > 0 ? (
              dashboardData.upcomingHolidays.map((holiday) => (
                <HolidayItem 
                  key={holiday.id}
                  date={holiday.date} 
                  name={holiday.name}
                />
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">هیچ تعطیلی در آینده نیست</p>
            )}
          </div>
        </ChartSection>
      </div>

      {/* Summary Report */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200 shadow-sm">
        <h3 className="text-lg font-semibold text-blue-900 mb-4">📊 خلاصه وضعیت سیستم</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-blue-700 font-medium">وضعیت کلی</p>
            <p className="text-gray-700 mt-1">
              {dashboardData.totalBookings > 0 ? (
                <>
                  سیستم دارای <span className="font-bold">{dashboardData.totalBookings}</span> رزرو فعال است.
                  <br />
                  <span className="font-bold">{dashboardData.upcomingBookings}</span> رزرو برای آینده منتظر است.
                </>
              ) : (
                'هیچ رزروی در سیستم ثبت نشده است.'
              )}
            </p>
          </div>
          <div>
            <p className="text-blue-700 font-medium">کارایی فضاها</p>
            <p className="text-gray-700 mt-1">
              {dashboardData.roomUsage.length > 0 ? (
                <>
                  اتاق <span className="font-bold">{dashboardData.roomUsage[0].name}</span> پرتردد‌ترین است.
                  <br />
                  با <span className="font-bold">{dashboardData.roomUsage[0].value}</span> رزرو
                </>
              ) : (
                'داده‌ای برای نمایش وجود ندارد'
              )}
            </p>
          </div>
          <div>
            <p className="text-blue-700 font-medium">توصیه‌های سیستم</p>
            <p className="text-gray-700 mt-1">
              {dashboardData.occupancyRate > 75 ? (
                '⚠️ درصد اشغال بالاست. نیاز به بیشتر اتاق‌ها ممکن است.'
              ) : dashboardData.occupancyRate > 50 ? (
                '✅ درصد اشغال متوازن است.'
              ) : (
                '💡 ظرفیت‌های بیشتری در دسترس است.'
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
