import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface AuditLog {
  timestamp: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, any>;
  ipAddress: string;
  status: 'success' | 'failed';
}

const AdminAuditLogsPanel: React.FC = () => {
  const { token } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(7);
  const [filterAction, setFilterAction] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    fetchLogs();
    fetchStats();
  }, [days]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        days: days.toString(),
        ...(filterAction && { action: filterAction }),
        ...(filterStatus && { status: filterStatus }),
      });

      const response = await fetch(`http://localhost:5000/api/admin/audit-logs?${query}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        setLogs(data.data);
      }
    } catch (error) {
      console.error('خطا در دریافت لاگ‌ها:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/audit-logs/stats/summary?days=${days}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('خطا در دریافت آمار:', error);
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>گزارش فعالیت‌های سیستم</h2>

      {/* آمار خلاصه */}
      {stats && (
        <div style={styles.statsGrid}>
          <div style={{...styles.statCard, borderLeft: '4px solid #2563eb'}}>
            <div style={styles.statValue}>{stats.totalActions}</div>
            <div style={styles.statLabel}>کل اقدامات</div>
          </div>
          <div style={{...styles.statCard, borderLeft: '4px solid #059669'}}>
            <div style={styles.statValue}>{stats.successCount}</div>
            <div style={styles.statLabel}>موفق</div>
          </div>
          <div style={{...styles.statCard, borderLeft: '4px solid #dc3545'}}>
            <div style={styles.statValue}>{stats.failedCount}</div>
            <div style={styles.statLabel}>ناموفق</div>
          </div>
        </div>
      )}

      {/* فیلترها */}
      <div style={styles.filters}>
        <select
          value={days}
          onChange={(e) => setDays(parseInt(e.target.value))}
          style={styles.filterInput}
        >
          <option value={7}>۷ روز گذشته</option>
          <option value={30}>۳۰ روز گذشته</option>
          <option value={90}>۹۰ روز گذشته</option>
        </select>

        <input
          type="text"
          placeholder="جستجو در اقدامات..."
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
          style={styles.filterInput}
        />

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={styles.filterInput}
        >
          <option value="">تمام وضعیت‌ها</option>
          <option value="success">موفق</option>
          <option value="failed">ناموفق</option>
        </select>

        <button
          onClick={fetchLogs}
          style={styles.refreshButton}
        >
          🔄 بروزرسانی
        </button>
      </div>

      {/* جدول لاگ‌ها */}
      {loading ? (
        <p style={styles.loading}>در حال بارگیری...</p>
      ) : (
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead style={styles.thead}>
              <tr>
                <th>زمان</th>
                <th>کاربر</th>
                <th>اقدام</th>
                <th>نوع موجودیت</th>
                <th>وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log, idx) => (
                <tr key={idx} style={styles.row}>
                  <td style={styles.monospace}>
                    {new Date(log.timestamp).toLocaleString('fa-IR')}
                  </td>
                  <td>
                    <strong>{log.userName}</strong>
                    <br />
                    <small style={styles.muted}>{log.userEmail}</small>
                  </td>
                  <td>
                    <span style={{
                      ...styles.badge,
                      backgroundColor: '#e0e7ff',
                      color: '#3730a3'
                    }}>
                      {log.action}
                    </span>
                  </td>
                  <td>{log.entityType}</td>
                  <td>
                    <span style={{
                      ...styles.badge,
                      backgroundColor: log.status === 'success' ? '#d1fae5' : '#fee2e2',
                      color: log.status === 'success' ? '#065f46' : '#991b1b'
                    }}>
                      {log.status === 'success' ? '✓ موفق' : '✕ ناموفق'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && (
            <p style={{...styles.loading, padding: '20px'}}>هیچ لاگی یافت نشد</p>
          )}
        </div>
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
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: '20px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px',
    marginBottom: '20px',
  },
  statCard: {
    backgroundColor: 'white',
    padding: '15px',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  statValue: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statLabel: {
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '8px',
  },
  filters: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap' as const,
  },
  filterInput: {
    padding: '8px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
    fontSize: '14px',
  },
  refreshButton: {
    padding: '8px 16px',
    backgroundColor: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  loading: {
    textAlign: 'center' as const,
    color: '#6b7280',
  },
  tableContainer: {
    overflowX: 'auto' as const,
    backgroundColor: 'white',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
  },
  thead: {
    backgroundColor: '#f3f4f6',
    borderBottom: '2px solid #e5e7eb',
  },
  row: {
    borderBottom: '1px solid #e5e7eb',
  },
  badge: {
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  monospace: {
    fontFamily: 'monospace',
    fontSize: '12px',
  },
  muted: {
    color: '#6b7280',
    fontSize: '12px',
  },
};

export default AdminAuditLogsPanel;
