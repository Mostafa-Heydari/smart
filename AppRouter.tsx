import React from 'react';
import { useAuth } from './contexts/AuthContext';
import App from './App';
import LoginPage from './components/LoginPage';

const AppRouter: React.FC = () => {
  const { currentUser, isAuthenticated, isLoading } = useAuth();

  console.log('�️  AppRouter: rendering...', { isLoading, isAuthenticated, currentUser: currentUser?.email });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="mt-4 text-gray-600">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  // اگر کاربر وارد شده باشد، App را نمایش بده
  if (currentUser && isAuthenticated) {
    console.log('✅ AppRouter: user authenticated, showing App');
    try {
      return <App />;
    } catch (error) {
      console.error('❌ AppRouter error:', error);
      return <LoginPage />;
    }
  }

  // اگر کاربر وارد نشده، LoginPage (صفحه ورود/ثبت‌نام) را نمایش بده
  console.log('❌ AppRouter: user not authenticated, showing LoginPage');
  try {
    return <LoginPage />;
  } catch (error) {
    console.error('❌ Error rendering LoginPage:', error);
    return (
      <div className="flex items-center justify-center h-screen bg-red-50">
        <div className="text-center">
          <p className="text-red-700 font-bold">خطایی در بارگذاری صفحه رخ داد</p>
          <p className="text-red-600 text-sm mt-2">لطفاً صفحه را refresh کنید</p>
          <p className="text-red-600 text-xs mt-2">خطا: {String(error)}</p>
        </div>
      </div>
    );
  }
};

export default AppRouter;
