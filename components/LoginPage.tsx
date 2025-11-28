import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ForgotPasswordModal from './ForgotPasswordModal';
import { isValidEmail, isValidName, isValidIranianPhoneNumber, isStrongPassword } from '../utils/validation';

const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [departmentInput, setDepartmentInput] = useState('');

  const [isSignupMode, setIsSignupMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleLogin = async () => {
    setErrorMessage('');
    if (!emailInput.trim() || !passwordInput.trim()) {
      setErrorMessage('لطفاً ایمیل و رمز عبور را وارد کنید');
      return;
    }

    if (!isValidEmail(emailInput)) {
      setErrorMessage('ایمیل معتبر وارد کنید');
      return;
    }

    try {
      setIsLoading(true);
      const result = await login(emailInput.trim(), passwordInput.trim());
      if (!result.success) {
        setErrorMessage(result.error || 'خطا در ورود');
      } else {
        setEmailInput('');
        setPasswordInput('');
      }
    } catch (error) {
      setErrorMessage('خطای نامعلوم رخ داد');
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async () => {
    setErrorMessage('');
    if (!nameInput.trim() || !passwordInput.trim() || !emailInput.trim() || !phoneInput.trim()) {
      setErrorMessage('لطفاً تمام فیلدها را وارد کنید');
      return;
    }

    // نام validation
    if (!isValidName(nameInput)) {
      setErrorMessage('نام باید بین 1 تا 100 کاراکتر باشد');
      return;
    }

    // ایمیل validation
    if (!isValidEmail(emailInput)) {
      setErrorMessage('ایمیل معتبر وارد کنید (مثال: example@mail.com)');
      return;
    }

    // رمز عبور validation
    const passwordCheck = isStrongPassword(passwordInput);
    if (!passwordCheck.isStrong) {
      setErrorMessage(`رمز عبور ضعیف:\n${passwordCheck.errors.join('\n')}`);
      return;
    }

    // شماره موبایل validation
    if (!isValidIranianPhoneNumber(phoneInput)) {
      setErrorMessage('شماره موبایل معتبر وارد کنید (مثال: 09123456789)');
      return;
    }

    try {
      setIsLoading(true);
      const result = await register(
        nameInput.trim(),
        emailInput.trim(),
        passwordInput.trim(),
        phoneInput.trim(),
        departmentInput.trim() || undefined
      );
      if (!result.success) {
        setErrorMessage(result.error || 'خطا در ثبت‌نام');
      } else {
        setNameInput('');
        setPasswordInput('');
        setEmailInput('');
        setPhoneInput('');
        setDepartmentInput('');
        setIsSignupMode(false);
      }
    } catch (error) {
      setErrorMessage('خطای نامعلوم رخ داد');
      console.error('Signup error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      isSignupMode ? handleSignup() : handleLogin();
    }
  };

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
            {isSignupMode ? (
              <>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="نام کامل"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
                  disabled={isLoading}
                />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="ایمیل"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
                  disabled={isLoading}
                />
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="رمز عبور"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
                  disabled={isLoading}
                />
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="شماره موبایل (مثال: 09123456789)"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
                  disabled={isLoading}
                />
                <input
                  type="text"
                  value={departmentInput}
                  onChange={(e) => setDepartmentInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="بخش (اختیاری)"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
                  disabled={isLoading}
                />
              </>
            ) : (
              <>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="ایمیل"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
                  disabled={isLoading}
                />
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="رمز عبور"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-right"
                  disabled={isLoading}
                />
              </>
            )}
            <button 
              onClick={isSignupMode ? handleSignup : handleLogin}
              disabled={isLoading}
              className="w-full px-4 py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'در حال پردازش...' : (isSignupMode ? 'ثبت‌نام' : 'ورود')}
            </button>
            {!isSignupMode && (
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                disabled={isLoading}
                className="w-full text-sm text-indigo-600 hover:text-indigo-700 transition-colors mt-2 disabled:opacity-50"
              >
                🔐 رمز عبور خود را فراموش کردم؟
              </button>
            )}
          </div>
        </div>
      </div>
      {showForgotPassword && (
        <ForgotPasswordModal onClose={() => setShowForgotPassword(false)} />
      )}
    </div>
  );
};

export default LoginPage;
