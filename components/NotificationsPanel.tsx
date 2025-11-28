import React, { useState, useEffect } from 'react';
import { getNotifications, deleteNotification, markNotificationAsSent } from '../services/notificationService';
import type { Notification } from '../services/notificationService';

const NotificationsPanel: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const loadNotifications = () => {
      try {
        const allNotifs = getNotifications();
        console.log('📢 Notifications loaded:', allNotifs);
        
        // فیلتر کردن notification های valid
        const validNotifs = allNotifs.filter(n => {
          return n && 
                 typeof n.id === 'string' &&
                 typeof n.type === 'string' &&
                 typeof n.userName === 'string' &&
                 typeof n.email === 'string' &&
                 typeof n.roomName === 'string';
        });
        
        if (validNotifs.length !== allNotifs.length) {
          console.warn(`⚠️ ${allNotifs.length - validNotifs.length} اعلان نامعتبر فیلتر شد`);
        }
        
        setNotifications(validNotifs.sort((a, b) => b.timestamp - a.timestamp));
      } catch (error) {
        console.error('❌ Error loading notifications:', error);
        setNotifications([]);
      }
    };

    loadNotifications();
    const interval = setInterval(loadNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleDelete = (id: string) => {
    deleteNotification(id);
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const unsentCount = notifications.filter(n => !n.sent).length;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'booking-confirmation':
        return '✅';
      case 'booking-reminder':
        return '⏰';
      case 'booking-cancellation':
        return '❌';
      default:
        return '📢';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'booking-confirmation':
        return 'bg-green-50 border-green-200';
      case 'booking-reminder':
        return 'bg-yellow-50 border-yellow-200';
      case 'booking-cancellation':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const getNotificationTitle = (type: string) => {
    switch (type) {
      case 'booking-confirmation':
        return 'تأیید رزرو';
      case 'booking-reminder':
        return 'یادآوری جلسه';
      case 'booking-cancellation':
        return 'لغو رزرو';
      default:
        return 'اعلان';
    }
  };

  return (
    <div className="relative">
      {/* Bell Icon */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        title="اعلان‌ها"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unsentCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
            {unsentCount}
          </span>
        )}
      </button>

      {/* Notifications Panel */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-[500px] overflow-y-auto">
          <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-4 flex justify-between items-center">
            <h3 className="font-bold">📢 اعلان‌ها</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white hover:bg-indigo-700 rounded p-1 transition-colors"
            >
              ✕
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p>📭 اعلان جدید ندارید</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-4 border-r-4 ${getNotificationColor(
                    notif.type
                  )} ${notif.sent ? 'opacity-70' : 'opacity-100'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">
                          {getNotificationIcon(notif.type)}
                        </span>
                        <h4 className="font-bold text-gray-800">
                          {getNotificationTitle(notif.type)}
                        </h4>
                        {notif.sent && (
                          <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded">
                            ارسال شد
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-gray-700 mb-2">
                        {notif.message}
                      </p>

                      <div className="text-xs text-gray-600 space-y-1">
                        <p>👤 کاربر: {notif.userName}</p>
                        <p>📍 اتاق: {notif.roomName}</p>
                        <p>📅 تاریخ: {notif.date}</p>
                        <p>🕐 ساعت: {notif.timeSlot}</p>
                        <p>📧 ایمیل: {notif.email}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDelete(notif.id)}
                      className="text-gray-400 hover:text-red-600 transition-colors mt-1"
                      title="حذف اعلان"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationsPanel;
