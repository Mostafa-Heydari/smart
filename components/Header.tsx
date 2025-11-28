import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import NotificationsPanel from './NotificationsPanel';
import ChangePasswordModal from './ChangePasswordModal';

interface HeaderProps {
  onEnableNotifications?: () => void;
  notificationPermission?: NotificationPermission;
  onSetView?: (view: any) => void;
  currentView?: any;
}

const Header: React.FC<HeaderProps> = ({ onEnableNotifications, notificationPermission = 'default', onSetView, currentView }) => {
  const { currentUser, isAdmin, login, signup, logout } = useAuth();
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isSignupMode, setIsSignupMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showChangePassword, setShowChangePassword] = useState(false);

  const handleLogin = () => {
    setErrorMessage('');
    if (!usernameInput.trim() || !passwordInput.trim()) {
      setErrorMessage('لطفاً نام کاربری و رمز عبور را وارد کنید');
      return;
    }
    const result = login(usernameInput.trim(), passwordInput.trim());
    if (!result.success) {
      setErrorMessage(result.error || 'خطا در ورود');
    } else {
      setUsernameInput('');
      setPasswordInput('');
    }
  };

  const handleSignup = () => {
    setErrorMessage('');
    if (!usernameInput.trim() || !passwordInput.trim()) {
      setErrorMessage('لطفاً نام کاربری و رمز عبور را وارد کنید');
      return;
    }
    const result = signup(usernameInput.trim(), passwordInput.trim());
    if (!result.success) {
      setErrorMessage(result.error || 'خطا در ثبت‌نام');
    } else {
      setUsernameInput('');
      setPasswordInput('');
      setIsSignupMode(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      isSignupMode ? handleSignup() : handleLogin();
    }
  };

  const getNotificationButton = () => {
    if (!onEnableNotifications) return null;

    let title = '';
    let icon: React.ReactElement;
    let buttonClasses = 'p-2 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500';
    let iconClasses = 'h-6 w-6';
    let isDisabled = false;

    switch (notificationPermission) {
      case 'granted':
        title = 'اعلان‌ها فعال است';
        buttonClasses += ' bg-emerald-100 text-emerald-600';
        icon = (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={iconClasses}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
        );
        break;
      case 'denied':
        title = 'اعلان‌ها غیرفعال است';
        buttonClasses += ' bg-gray-200 text-gray-500 cursor-not-allowed';
        isDisabled = true;
        icon = (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={iconClasses}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0M6 18L18 6" />
          </svg>
        );
        break;
      default: // 'default'
        title = 'فعال‌سازی اعلان‌ها';
        buttonClasses += ' bg-gray-100 text-gray-600 hover:bg-indigo-100 hover:text-indigo-600';
        icon = (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={iconClasses}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
        );
        break;
    }

    return (
      <button
        onClick={onEnableNotifications}
        disabled={isDisabled}
        className={buttonClasses}
        title={title}
        aria-label={title}
      >
        {icon}
      </button>
    );
  };
  
  // اگر کاربر وارد نشده، فرم ورود/ثبت‌نام نشان بده
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <div className="flex justify-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">سامانه مدیریت اتاق جلسات</h1>
            
            {/* Tabs */}
            <div className="flex gap-2 mb-8">
              <button
                onClick={() => {
                  setIsSignupMode(false);
                  setErrorMessage('');
                }}
                className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-colors ${
                  !isSignupMode
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                ورود
              </button>
              <button
                onClick={() => {
                  setIsSignupMode(true);
                  setErrorMessage('');
                }}
                className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-colors ${
                  isSignupMode
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                ثبت‌نام
              </button>
            </div>

            <p className="text-center text-gray-600 mb-6">
              {isSignupMode ? 'اکانت جدید ایجاد کنید' : 'به اکانت خود وارد شوید'}
            </p>
            
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm text-right">
                {errorMessage}
              </div>
            )}

            <div className="space-y-4">
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="نام کاربری"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
              />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="رمز عبور"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
              />
              <button 
                onClick={isSignupMode ? handleSignup : handleLogin} 
                className="w-full px-4 py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                {isSignupMode ? 'ثبت‌نام' : 'ورود'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <header className="bg-white shadow-md">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <button onClick={() => onSetView?.('dashboard')} className="flex items-center gap-4 group" aria-label="بازگشت به داشبورد">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
              سامانه مدیریت اتاق جلسات
            </h1>
          </button>
          <div className="flex items-center gap-3">
            {getNotificationButton()}
            {currentUser && <NotificationsPanel />}
            <div className="flex items-center gap-3">
              {isAdmin ? (
                 <button 
                  onClick={() => onSetView?.('admin-panel')} 
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${currentView === 'admin-panel' ? 'bg-purple-600 text-white' : 'bg-purple-100 text-purple-700 hover:bg-purple-200'}`}>
                    پنل ادمین
                </button>
              ) : (
                <button 
                  onClick={() => onSetView?.('my-bookings')} 
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${currentView === 'my-bookings' ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'}`}>
                    رزروهای من
                </button>
              )}
              <span className="text-sm font-medium text-gray-700 hidden sm:block">خوش آمدید، {currentUser?.name || currentUser?.email}</span>
              {currentUser && (
                <button 
                  onClick={() => setShowChangePassword(true)}
                  className="px-3 py-2 text-xs sm:text-sm font-semibold text-blue-600 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors"
                  title="تغییر رمز عبور"
                >
                  🔐 رمز
                </button>
              )}
              <button onClick={logout} className="px-4 py-2 text-sm font-semibold text-red-600 bg-red-100 rounded-lg hover:bg-red-200 transition-colors">خروج</button>
            </div>
          </div>
        </div>
      </div>

      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}
    </header>
  );
};

export default Header;