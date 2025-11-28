import React, { useState, useMemo } from 'react';
import type { Room } from '../types';
import { generateBookingReport, generateDateRangeReport, getRoomAnalytics, getUserAnalytics, exportReportAsCSV, exportReportAsJSON } from '../services/reportsService';
import BarChart from './BarChart';
import JalaaliDatePicker from './JalaaliDatePicker';
import { getTodayJalaaliDate, toJalaaliDate } from '../utils/jalaaliDate';

interface ReportsViewProps {
  rooms: Room[];
}

type ReportTab = 'overview' | 'dateRange' | 'room' | 'user' | 'export';

const ReportsView: React.FC<ReportsViewProps> = ({ rooms }) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [selectedRoom, setSelectedRoom] = useState<string>(rooms[0]?.id || '');
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(getTodayJalaaliDate());
  const [endDate, setEndDate] = useState<string>(getTodayJalaaliDate());

  const bookingReport = useMemo(() => generateBookingReport(rooms), [rooms]);

  const allUsers = useMemo(() => {
    return Array.from(
      new Set(rooms.flatMap(r => r.bookings.map(b => b.bookedBy)))
    ).sort();
  }, [rooms]);

  const dateRangeReport = useMemo(() => {
    return generateDateRangeReport(rooms, startDate, endDate);
  }, [rooms, startDate, endDate]);

  const roomAnalytics = useMemo(() => {
    if (!selectedRoom) return null;
    return getRoomAnalytics(rooms, selectedRoom);
  }, [rooms, selectedRoom]);

  const userAnalytics = useMemo(() => {
    if (!selectedUser) return null;
    return getUserAnalytics(rooms, selectedUser);
  }, [rooms, selectedUser]);

  const handleExportCSV = () => {
    const csv = exportReportAsCSV(bookingReport);
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(csv));
    element.setAttribute('download', `گزارش-رزروها-${getTodayJalaaliDate()}.csv`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleExportJSON = () => {
    const json = exportReportAsJSON(bookingReport);
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(json));
    element.setAttribute('download', `گزارش-رزروها-${getTodayJalaaliDate()}.json`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const StatCard: React.FC<{title: string; value: string | number; color?: string;}> = 
    ({ title, value, color = 'text-gray-800' }) => (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 shadow-sm">
      <p className="text-xs text-gray-500 font-medium uppercase">{title}</p>
      <p className={`text-2xl font-bold mt-2 ${color}`}>{value}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all whitespace-nowrap ${activeTab === 'overview' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          📊 نمای کلی
        </button>
        <button
          onClick={() => setActiveTab('dateRange')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all whitespace-nowrap ${activeTab === 'dateRange' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          📅 بازه زمانی
        </button>
        <button
          onClick={() => setActiveTab('room')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all whitespace-nowrap ${activeTab === 'room' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          🏢 اتاق
        </button>
        <button
          onClick={() => setActiveTab('user')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all whitespace-nowrap ${activeTab === 'user' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          👤 کاربر
        </button>
        <button
          onClick={() => setActiveTab('export')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all whitespace-nowrap ${activeTab === 'export' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          💾 صادرات
        </button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="کل رزروها" value={bookingReport.totalBookings} color="text-blue-600" />
            <StatCard title="کاربران" value={bookingReport.uniqueUsers} color="text-green-600" />
            <StatCard title="اتاق‌ها" value={bookingReport.uniqueRooms} color="text-purple-600" />
            <StatCard title="میانگین مدت" value={`${bookingReport.averageBookingDuration} ساعت`} color="text-orange-600" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-50 p-4 rounded-lg border">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">📊 کاربران برتر</h3>
              <div className="space-y-2">
                {bookingReport.bookingsByUser.slice(0, 5).map((u, idx) => (
                  <div key={u.user} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-gray-700">{u.user}</span>
                    </div>
                    <span className="text-sm font-semibold text-purple-600">{u.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg border">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">🏢 اتاق‌های پرتردد</h3>
              <div className="space-y-2">
                {bookingReport.bookingsByRoom.slice(0, 5).map((r, idx) => (
                  <div key={r.room} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-gray-700">{r.room}</span>
                    </div>
                    <span className="text-sm font-semibold text-blue-600">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-50 p-4 rounded-lg border">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">📅 رزروها بر حسب روز</h3>
              <BarChart data={bookingReport.bookingsByDay} />
            </div>

            <div className="bg-gray-50 p-4 rounded-lg border">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">⏰ پرمصرف‌ترین ساعات</h3>
              <div className="space-y-2">
                {bookingReport.bookingsByTimeSlot.slice(0, 5).map((t) => (
                  <div key={t.timeSlot} className="flex items-center justify-between py-2">
                    <span className="text-sm text-gray-700">{t.timeSlot}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500"
                          style={{width: `${(t.count / Math.max(...bookingReport.bookingsByTimeSlot.map(x => x.count), 1)) * 100}%`}}
                        ></div>
                      </div>
                      <span className="text-sm font-semibold text-gray-600 w-8 text-right">{t.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">ℹ️ خلاصه</h3>
            <p className="text-sm text-blue-800">
              پیک ساعات: <span className="font-semibold">{bookingReport.peakHours.join('، ')}</span>
              <br />
              پیک روزها: <span className="font-semibold">{bookingReport.peakDays.join('، ')}</span>
            </p>
          </div>
        </div>
      )}

      {/* Date Range Tab */}
      {activeTab === 'dateRange' && (
        <div className="space-y-6">
          <div className="bg-gray-50 p-4 rounded-lg border space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">انتخاب بازه زمانی</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ شروع</label>
                <JalaaliDatePicker value={startDate} onChange={setStartDate} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ پایان</label>
                <JalaaliDatePicker value={endDate} onChange={setEndDate} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard title="کل رزروها" value={dateRangeReport.totalBookings} color="text-blue-600" />
            <StatCard title="روزهای پوشش شده" value={Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1} color="text-green-600" />
            <StatCard title="میانگین بر روز" value={dateRangeReport.bookingsPerDay.toFixed(1)} color="text-purple-600" />
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">📈 روند رزروها</h3>
            <BarChart data={dateRangeReport.trends} />
          </div>
        </div>
      )}

      {/* Room Analytics Tab */}
      {activeTab === 'room' && (
        <div className="space-y-6">
          <div className="bg-gray-50 p-4 rounded-lg border">
            <label className="block text-sm font-medium text-gray-700 mb-2">انتخاب اتاق</label>
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {rooms.map(room => (
                <option key={room.id} value={room.id}>{room.name}</option>
              ))}
            </select>
          </div>

          {roomAnalytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StatCard title="کل رزروها" value={roomAnalytics.totalBookings} color="text-blue-600" />
                <StatCard title="درصد اشغال" value={`${roomAnalytics.occupancyPercentage.toFixed(1)}%`} color="text-green-600" />
                <StatCard title="میانگین کاربران" value={roomAnalytics.averageUsersPerBooking} color="text-purple-600" />
                <StatCard title="مدت میانگین" value={`${roomAnalytics.averageBookingDuration} ساعت`} color="text-orange-600" />
              </div>

              <div className="bg-gray-50 p-4 rounded-lg border">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">⏰ بیشترین استفاده در ساعات</h3>
                <div className="space-y-2">
                  {roomAnalytics.peakTimeSlots.map((slot, idx) => (
                    <div key={slot} className="flex items-center gap-2 py-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-gray-700">{slot}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* User Analytics Tab */}
      {activeTab === 'user' && (
        <div className="space-y-6">
          <div className="bg-gray-50 p-4 rounded-lg border">
            <label className="block text-sm font-medium text-gray-700 mb-2">انتخاب کاربر</label>
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">انتخاب کاربر...</option>
              {allUsers.map(user => (
                <option key={user} value={user}>{user}</option>
              ))}
            </select>
          </div>

          {userAnalytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StatCard title="کل رزروها" value={userAnalytics.totalBookings} color="text-blue-600" />
                <StatCard title="میانگین ماهانه" value={userAnalytics.averageBookingsPerMonth} color="text-green-600" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">🏢 محبوب‌ترین اتاق‌ها</h3>
                  <div className="space-y-2">
                    {userAnalytics.favoriteRooms.map((room, idx) => (
                      <div key={room.room} className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
                            {idx + 1}
                          </span>
                          <span className="text-sm text-gray-700">{room.room}</span>
                        </div>
                        <span className="text-sm font-semibold text-purple-600">{room.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">⏰ ساعات مورد علاقه</h3>
                  <div className="space-y-2">
                    {userAnalytics.favoriteTimeSlots.map((slot, idx) => (
                      <div key={slot} className="flex items-center gap-2 py-2">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                          {idx + 1}
                        </span>
                        <span className="text-sm text-gray-700">{slot}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Export Tab */}
      {activeTab === 'export' && (
        <div className="space-y-4">
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-purple-900 mb-4">💾 صادرات گزارشات</h3>
            <p className="text-sm text-purple-800 mb-4">
              تمام داده‌های گزارش را به فرمت‌های مختلف صادر کنید
            </p>
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleExportCSV}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                📊 صادرات CSV
              </button>
              <button
                onClick={handleExportJSON}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                📄 صادرات JSON
              </button>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📋 اطلاعات صادرشده</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <p>✓ کل رزروها: <span className="font-semibold">{bookingReport.totalBookings}</span></p>
              <p>✓ کاربران: <span className="font-semibold">{bookingReport.uniqueUsers}</span></p>
              <p>✓ اتاق‌ها: <span className="font-semibold">{bookingReport.uniqueRooms}</span></p>
              <p>✓ کاربران برتر: <span className="font-semibold">{bookingReport.bookingsByUser.length}</span></p>
              <p>✓ اتاق‌های برتر: <span className="font-semibold">{bookingReport.bookingsByRoom.length}</span></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsView;
