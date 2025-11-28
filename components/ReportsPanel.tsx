import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface DashboardData {
  summary: {
    totalRooms: number;
    totalUsers: number;
    totalBookings: number;
    bookingsThisPeriod: number;
  };
  today: {
    bookings: number;
    activeRooms: number;
  };
  upcoming: {
    count: number;
    meetings: Array<{
      roomName: string;
      time: string;
      organizer: string;
    }>;
  };
  stats: {
    approvedRate: number;
    averageBookingDuration: number;
    mostUsedRoom: string;
  };
}

const ReportsPanel: React.FC = () => {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [bookingsSummary, setBookingsSummary] = useState<any>(null);
  const [roomsSummary, setRoomsSummary] = useState<any>(null);
  const [usersSummary, setUsersSummary] = useState<any>(null);
  const [trends, setTrends] = useState<any>(null);
  const [peakHours, setPeakHours] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(30);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    fetchAllData();
  }, [days]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const queries = `?days=${days}`;

      // Dashboard
      const dashboardRes = await fetch(`http://localhost:5000/api/admin/reports/dashboard${queries}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const dashboardData = await dashboardRes.json();
      if (dashboardData.success) setDashboard(dashboardData.data);

      // Bookings Summary
      const bookingsRes = await fetch(`http://localhost:5000/api/admin/reports/bookings/summary${queries}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const bookingsData = await bookingsRes.json();
      if (bookingsData.success) setBookingsSummary(bookingsData.data);

      // Rooms Summary
      const roomsRes = await fetch('http://localhost:5000/api/admin/reports/rooms/summary', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const roomsData = await roomsRes.json();
      if (roomsData.success) setRoomsSummary(roomsData.data);

      // Users Summary
      const usersRes = await fetch('http://localhost:5000/api/admin/reports/users/summary', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const usersData = await usersRes.json();
      if (usersData.success) setUsersSummary(usersData.data);

      // Trends
      const trendsRes = await fetch(`http://localhost:5000/api/admin/reports/trends/bookings${queries}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const trendsData = await trendsRes.json();
      if (trendsData.success) setTrends(trendsData.data);

      // Peak Hours
      const peakRes = await fetch('http://localhost:5000/api/admin/reports/analytics/peak-hours', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const peakData = await peakRes.json();
      if (peakData.success) setPeakHours(peakData.data);
    } catch (error) {
      console.error('خطا در دریافت گزارشات:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderDashboard = () => (
    <div>
      {dashboard && (
        <>
          {/* KPI Cards */}
          <div style={styles.kpiGrid}>
            <div style={{...styles.kpiCard, borderLeft: '4px solid #2563eb'}}>
              <div style={styles.kpiValue}>{dashboard.summary.totalRooms}</div>
              <div style={styles.kpiLabel}>کل اتاق‌ها</div>
            </div>
            <div style={{...styles.kpiCard, borderLeft: '4px solid #7c3aed'}}>
              <div style={styles.kpiValue}>{dashboard.summary.totalUsers}</div>
              <div style={styles.kpiLabel}>کل کاربران</div>
            </div>
            <div style={{...styles.kpiCard, borderLeft: '4px solid #059669'}}>
              <div style={styles.kpiValue}>{dashboard.summary.totalBookings}</div>
              <div style={styles.kpiLabel}>کل بکنگ‌ها</div>
            </div>
            <div style={{...styles.kpiCard, borderLeft: '4px solid #dc2626'}}>
              <div style={styles.kpiValue}>{dashboard.today.bookings}</div>
              <div style={styles.kpiLabel}>بکنگ امروز</div>
            </div>
          </div>

          {/* Stats */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>📊 آمار</h3>
            <div style={styles.statsGrid}>
              <div style={styles.statItem}>
                <span style={styles.statLabel}>میزان تأیید:</span>
                <span style={styles.statValue}>{dashboard.stats.approvedRate}%</span>
              </div>
              <div style={styles.statItem}>
                <span style={styles.statLabel}>میانگین مدت:</span>
                <span style={styles.statValue}>{dashboard.stats.averageBookingDuration} دقیقه</span>
              </div>
              <div style={styles.statItem}>
                <span style={styles.statLabel}>اتاق پرمشغول:</span>
                <span style={styles.statValue}>{dashboard.stats.mostUsedRoom}</span>
              </div>
            </div>
          </div>

          {/* Upcoming Meetings */}
          {dashboard.upcoming.count > 0 && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>📅 جلسات آینده (۳۰ دقیقه)</h3>
              <div style={styles.meetingsList}>
                {dashboard.upcoming.meetings.map((meeting, idx) => (
                  <div key={idx} style={styles.meetingItem}>
                    <div style={styles.meetingRoom}>{meeting.roomName}</div>
                    <div style={styles.meetingTime}>{meeting.time}</div>
                    <div style={styles.meetingOrganizer}>برگزاركننده: {meeting.organizer}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderBookingStats = () => (
    <div>
      {bookingsSummary && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>📈 آمار بکنگ‌ها</h3>
          <div style={styles.statsGrid}>
            <div style={styles.statBox}>
              <div style={styles.statBoxLabel}>کل:</div>
              <div style={styles.statBoxValue}>{bookingsSummary.totalBookings}</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statBoxLabel}>تأیید شده:</div>
              <div style={styles.statBoxValue}>{bookingsSummary.approvedBookings}</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statBoxLabel}>در انتظار:</div>
              <div style={styles.statBoxValue}>{bookingsSummary.pendingBookings}</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statBoxLabel}>رد شده:</div>
              <div style={styles.statBoxValue}>{bookingsSummary.rejectedBookings}</div>
            </div>
          </div>

          {/* Bookings by Room */}
          <h4 style={styles.subTitle}>بکنگ‌ها توسط اتاق:</h4>
          <div style={styles.barChart}>
            {Object.entries(bookingsSummary.bookingsByRoom).map(([room, count]: any) => (
              <div key={room} style={styles.barItem}>
                <div style={styles.barLabel}>{room}</div>
                <div style={{...styles.bar, width: `${(count / Math.max(...Object.values(bookingsSummary.bookingsByRoom))) * 100}%`}}>
                  {count}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderRoomStats = () => (
    <div>
      {roomsSummary && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>🏢 آمار اتاق‌ها</h3>
          <div style={styles.statsGrid}>
            <div style={styles.statBox}>
              <div style={styles.statBoxLabel}>کل اتاق‌ها:</div>
              <div style={styles.statBoxValue}>{roomsSummary.totalRooms}</div>
            </div>
          </div>

          <h4 style={styles.subTitle}>نرخ استفاده:</h4>
          <div style={styles.occupancyList}>
            {Object.entries(roomsSummary.occupancyRate).map(([room, rate]: any) => (
              <div key={room} style={styles.occupancyItem}>
                <div style={styles.occupancyLabel}>{room}</div>
                <div style={styles.occupancyBar}>
                  <div style={{
                    ...styles.occupancyFill,
                    width: `${rate}%`,
                    backgroundColor: rate > 70 ? '#dc2626' : rate > 40 ? '#f59e0b' : '#059669'
                  }}>
                    {rate}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderPeakHours = () => (
    <div>
      {peakHours && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>⏰ ساعات پیک</h3>
          <div style={styles.peakHoursList}>
            {peakHours.peakHours.map((ph: any, idx: number) => (
              <div key={idx} style={styles.peakHourItem}>
                <span style={styles.peakHourTime}>{ph.hour}</span>
                <div style={styles.peakHourBar}>
                  <div style={{
                    ...styles.peakHourFill,
                    width: `${(ph.bookings / Math.max(...peakHours.peakHours.map((p: any) => p.bookings))) * 100}%`
                  }}>
                    {ph.bookings}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>📊 گزارشات و تحلیل‌ها</h2>
        <select
          value={days}
          onChange={(e) => setDays(parseInt(e.target.value))}
          style={styles.selector}
        >
          <option value={7}>۷ روز</option>
          <option value={30}>۳۰ روز</option>
          <option value={90}>۹۰ روز</option>
        </select>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {['dashboard', 'bookings', 'rooms', 'peak'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              ...styles.tab,
              backgroundColor: activeTab === tab ? '#2563eb' : '#e5e7eb',
              color: activeTab === tab ? 'white' : '#1f2937',
            }}
          >
            {tab === 'dashboard' && '📈 داشبورد'}
            {tab === 'bookings' && '📅 بکنگ‌ها'}
            {tab === 'rooms' && '🏢 اتاق‌ها'}
            {tab === 'peak' && '⏰ ساعات پیک'}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <p style={styles.loading}>در حال بارگیری...</p>
      ) : (
        <>
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'bookings' && renderBookingStats()}
          {activeTab === 'rooms' && renderRoomStats()}
          {activeTab === 'peak' && renderPeakHours()}
        </>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '20px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    direction: 'rtl' as const,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1f2937',
    margin: 0,
  },
  selector: {
    padding: '8px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
    fontSize: '14px',
  },
  tabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap' as const,
  },
  tab: {
    padding: '8px 16px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '14px',
  },
  loading: {
    textAlign: 'center' as const,
    color: '#6b7280',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px',
    marginBottom: '20px',
  },
  kpiCard: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  kpiValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#1f2937',
  },
  kpiLabel: {
    fontSize: '13px',
    color: '#6b7280',
    marginTop: '8px',
  },
  section: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
    border: '1px solid #e5e7eb',
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: '15px',
  },
  subTitle: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#374151',
    marginTop: '15px',
    marginBottom: '10px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px',
  },
  statItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '10px',
    backgroundColor: '#f3f4f6',
    borderRadius: '4px',
  },
  statLabel: {
    fontWeight: 'bold',
    color: '#374151',
  },
  statValue: {
    fontWeight: 'bold',
    color: '#2563eb',
  },
  statBox: {
    backgroundColor: '#f3f4f6',
    padding: '15px',
    borderRadius: '4px',
    textAlign: 'center' as const,
  },
  statBoxLabel: {
    fontSize: '12px',
    color: '#6b7280',
  },
  statBoxValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: '5px',
  },
  barChart: {
    marginTop: '15px',
  },
  barItem: {
    marginBottom: '12px',
  },
  barLabel: {
    fontSize: '13px',
    color: '#374151',
    marginBottom: '5px',
  },
  bar: {
    height: '30px',
    backgroundColor: '#2563eb',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '12px',
  },
  occupancyList: {
    marginTop: '15px',
  },
  occupancyItem: {
    marginBottom: '15px',
  },
  occupancyLabel: {
    fontSize: '13px',
    color: '#374151',
    marginBottom: '5px',
  },
  occupancyBar: {
    height: '25px',
    backgroundColor: '#e5e7eb',
    borderRadius: '4px',
    overflow: 'hidden' as const,
  },
  occupancyFill: {
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '12px',
  },
  meetingsList: {
    marginTop: '15px',
  },
  meetingItem: {
    backgroundColor: '#f3f4f6',
    padding: '12px',
    borderRadius: '4px',
    marginBottom: '10px',
    borderRight: '3px solid #2563eb',
  },
  meetingRoom: {
    fontWeight: 'bold',
    color: '#1f2937',
  },
  meetingTime: {
    fontSize: '13px',
    color: '#6b7280',
    marginTop: '4px',
  },
  meetingOrganizer: {
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '4px',
  },
  peakHoursList: {
    marginTop: '15px',
  },
  peakHourItem: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '12px',
    gap: '15px',
  },
  peakHourTime: {
    minWidth: '60px',
    fontWeight: 'bold',
    color: '#374151',
  },
  peakHourBar: {
    flex: 1,
    height: '30px',
    backgroundColor: '#e5e7eb',
    borderRadius: '4px',
    overflow: 'hidden' as const,
  },
  peakHourFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '12px',
  },
};

export default ReportsPanel;
