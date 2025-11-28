import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface ChangePasswordModalProps {
  onClose: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ onClose }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { currentUser, updateUserPassword, logout } = useAuth();

  const validatePassword = (password: string): boolean => {
    return password.length >= 4;
  };

  const handleChangePassword = async () => {
    if (!currentPassword.trim()) {
      setMessage({ type: 'error', text: 'لطفاً رمز عبور فعلی خود را وارد کنید' });
      return;
    }

    if (!newPassword.trim()) {
      setMessage({ type: 'error', text: 'لطفاً رمز عبور جدید را وارد کنید' });
      return;
    }

    if (!validatePassword(newPassword)) {
      setMessage({ type: 'error', text: 'رمز عبور باید حداقل 4 کاراکتر باشد' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'رمز عبور جدید و تأیید آن مطابقت ندارند' });
      return;
    }

    if (currentPassword === newPassword) {
      setMessage({ type: 'error', text: 'رمز عبور جدید نمی‌تواند مثل فعلی باشد' });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: currentUser?.email,
          oldPassword: currentPassword,
          newPassword: newPassword
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage({ type: 'success', text: 'رمز عبور با موفقیت تغییر کرد. دوباره وارد شوید' });
        
        setTimeout(() => {
          logout();
          onClose();
        }, 2000);
      } else {
        setMessage({ type: 'error', text: data.error || 'خطا در تغییر رمز' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'خطا در ارتباط با سرور' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6 text-white">
          <h2 className="text-2xl font-bold">🔐 تغییر رمز عبور</h2>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-gray-600 text-sm">
            برای تغییر رمز عبور خود، اطلاعات زیر را وارد کنید.
          </p>

          {message && (
            <div className={`p-4 rounded-lg ${
              message.type === 'success' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              <p className="text-sm font-semibold">{message.text}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              رمز عبور فعلی
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100"
              placeholder="رمز عبور فعلی خود را وارد کنید"
            />
          </div>

          <div className="border-t pt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              رمز عبور جدید
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100"
              placeholder="رمز عبور جدید خود را وارد کنید"
            />
            <p className="text-xs text-gray-500 mt-1">حداقل 4 کاراکتر</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              تأیید رمز عبور جدید
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100"
              placeholder="رمز عبور جدید خود را دوباره وارد کنید"
              onKeyPress={(e) => e.key === 'Enter' && handleChangePassword()}
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-800">
              ℹ️ <strong>نکته:</strong> برای امنیت بیشتر، یک رمز عبور قوی انتخاب کنید.
            </p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 p-6 bg-gray-50 border-t">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            انصراف
          </button>
          <button
            onClick={handleChangePassword}
            disabled={isLoading}
            className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
          >
            {isLoading ? '...درحال پردازش' : 'تغییر رمز'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
