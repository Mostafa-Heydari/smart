

import React, { useState, useEffect } from 'react';
import Icon from './Icon';

interface NotificationToasterProps {
  message: string | null;
  onClose: () => void;
}

const NotificationToaster: React.FC<NotificationToasterProps> = ({ message, onClose }) => {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      setIsFadingOut(true);
      setTimeout(onClose, 300); // 300ms for fade-out transition
    }, 5000); // Notification stays for 5 seconds

    return () => clearTimeout(timer);
  }, [message, onClose]);
  
  const handleClose = () => {
    setIsFadingOut(true);
    setTimeout(onClose, 300);
  }

  if (!message) return null;

  return (
    <div
      className={`fixed bottom-5 end-5 z-50 w-full max-w-sm rounded-xl bg-white p-4 shadow-2xl ring-1 ring-black ring-opacity-5 transform transition-opacity duration-300
        ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}
      role="alert"
    >
      <div className="flex items-start">
        <div className="flex-shrink-0 pt-0.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Icon name="clock" className="h-6 w-6" />
          </div>
        </div>
        <div className="ms-4 flex-1">
          <p className="text-sm font-bold text-gray-800">یادآوری جلسه</p>
          <p className="mt-1 text-sm text-gray-600">{message}</p>
        </div>
        <div className="ms-4 flex flex-shrink-0">
          <button
            type="button"
            className="inline-flex rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            onClick={handleClose}
          >
            <span className="sr-only">بستن</span>
            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationToaster;