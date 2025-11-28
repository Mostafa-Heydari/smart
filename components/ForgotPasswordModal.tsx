import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface ForgotPasswordProps {
  onClose: () => void;
}

const ForgotPasswordModal: React.FC<ForgotPasswordProps> = ({ onClose }) => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string; tempPassword?: string; username?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const { resetPassword } = useAuth();

  // Countdown timer for auto-close
  useEffect(() => {
    if (message?.type === 'success' && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
    if (countdown === 0 && message?.type === 'success') {
      const timer = setTimeout(() => {
        onClose();
        setEmail('');
        setMessage(null);
        setCopied(false);
        setCountdown(0);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [countdown, message, onClose]);

  const handleSubmit = () => {
    if (!email.trim()) {
      setMessage({ type: 'error', text: 'لطفاً ایمیل خود را وارد کنید' });
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      const result = resetPassword(email);
      
      if (result.success) {
        setMessage({ 
          type: 'success', 
          text: 'رمز عبور موقت با موفقیت ایجاد شد!',
          tempPassword: result.tempPassword,
          username: result.username,
        });
        setCountdown(60); // 60 seconds before auto-close
        setCopied(false);
      } else {
        setMessage({ 
          type: 'error', 
          text: result.message 
        });
        setCountdown(0);
      }
      setIsLoading(false);
    }, 500);
  };

  const handleCopyPassword = () => {
    if (message?.tempPassword) {
      navigator.clipboard.writeText(message.tempPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <h2 className="text-2xl font-bold">🔐 بازیابی رمز عبور</h2>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-gray-600 text-sm">
            ایمیل خود را وارد کنید. ما یک رمز عبور موقت برای شما ایجاد می‌کنیم.
          </p>

        {message && (
            <div className={`p-4 rounded-lg ${
              message.type === 'success' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              <p className="text-sm font-semibold mb-2">{message.text}</p>
              
              {message.type === 'success' && message.tempPassword && (
                <div className="space-y-3 mt-3">
                  <div className="bg-white rounded p-3">
                    <p className="text-xs text-gray-600 mb-1">👤 <strong>نام کاربری:</strong></p>
                    <p className="font-mono text-base text-gray-800">{message.username}</p>
                  </div>
                  
                  <div className="bg-white rounded p-3">
                    <p className="text-xs text-gray-600 mb-1">🔐 <strong>رمز عبور موقت:</strong></p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-lg font-bold text-blue-600 flex-1 break-all">{message.tempPassword}</p>
                      <button
                        onClick={handleCopyPassword}
                        className={`px-3 py-1 text-xs font-medium rounded transition-all ${
                          copied 
                            ? 'bg-green-600 text-white' 
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {copied ? '✓ کپی شد' : '📋 کپی'}
                      </button>
                    </div>
                  </div>

                  {countdown > 0 && (
                    <div className="bg-blue-50 border border-blue-200 rounded p-2 text-center">
                      <p className="text-xs text-blue-700">
                        💾 اطلاعات بالا را ذخیره کنید. پنجره در <strong>{countdown}</strong> ثانیه بسته می‌شود.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ایمیل
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              placeholder="your@email.com"
              onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-800">
              ℹ️ <strong>نکته:</strong> رمز عبور موقتی که دریافت می‌کنید را یادداشت کنید. 
              بعد از ورود می‌توانید آن را تغییر دهید.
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
            onClick={handleSubmit}
            disabled={isLoading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
          >
            {isLoading ? '...در حال پردازش' : 'ارسال رمز'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
