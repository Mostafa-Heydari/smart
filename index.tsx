import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import AppRouter from './AppRouter';
import { AuthProvider } from './contexts/AuthContext';
import { FeedbackProvider } from './contexts/FeedbackContext';

// 🧹 Clear corrupted notifications on app startup
const NOTIFICATIONS_STORAGE_KEY = 'meetingRoomNotifications';
try {
  const notifData = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
  if (notifData) {
    const parsed = JSON.parse(notifData);
    if (Array.isArray(parsed)) {
      // فیلتر کردن notification های invalid
      const valid = parsed.filter((item: any) => {
        return item && 
               typeof item.id === 'string' &&
               typeof item.type === 'string' &&
               typeof item.userName === 'string' &&
               typeof item.email === 'string' &&
               typeof item.roomName === 'string' &&
               typeof item.message === 'string';
      });
      
      if (valid.length !== parsed.length) {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(valid));
        console.log(`🧹 Cleaned ${parsed.length - valid.length} corrupted notifications`);
      }
    }
  }
} catch (error) {
  console.error('Error cleaning notifications:', error);
  localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
}

// Logging
console.log('🚀 Frontend application starting...');
console.log('📍 Environment: development');
console.log('⚙️  API URL: http://localhost:5000');

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('❌ Root element not found!');
  throw new Error("Could not find root element to mount to");
}

console.log('✅ Root element found');

try {
  const root = createRoot(rootElement);
  console.log('✅ React root created');

  root.render(
    <React.StrictMode>
      <AuthProvider>
        <FeedbackProvider>
          <AppRouter />
        </FeedbackProvider>
      </AuthProvider>
    </React.StrictMode>
  );

  console.log('✅ Application rendered successfully');
} catch (error) {
  console.error('❌ Error rendering application:', error);
  throw error;
}