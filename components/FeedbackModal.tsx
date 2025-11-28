import React, { useEffect } from 'react';
import { useFeedback } from '../contexts/FeedbackContext';
import Icon from './Icon';

const FeedbackModal: React.FC = () => {
  const { feedback, confirmation, hideFeedback, hideConfirmation } = useFeedback();

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (feedback) {
      // Automatically hide success/info messages after a few seconds
      if (feedback.type !== 'error') {
        timer = setTimeout(() => {
          hideFeedback();
        }, 3000);
      }
    }
    return () => clearTimeout(timer);
  }, [feedback, hideFeedback]);

  const handleOverlayClick = () => {
    if (feedback) hideFeedback();
    // Do not close confirmation on overlay click
  };

  const renderFeedback = () => {
    if (!feedback) return null;

    const colorConfig = {
      success: { bg: 'bg-emerald-100', text: 'text-emerald-600', icon: 'check-circle' as const },
      error: { bg: 'bg-rose-100', text: 'text-rose-600', icon: 'x-circle' as const },
      info: { bg: 'bg-blue-100', text: 'text-blue-600', icon: 'info-circle' as const },
    }[feedback.type] || { bg: 'bg-blue-100', text: 'text-blue-600', icon: 'info-circle' as const };

    // Ensure message is a string
    const messageText = typeof feedback.message === 'string' ? feedback.message : String(feedback.message);

    return (
      <div
        className={`fixed top-5 end-5 z-[100] w-full max-w-sm rounded-xl bg-white p-4 shadow-2xl ring-1 ring-black ring-opacity-5 transform transition-all animate-fade-in`}
        role="alert"
      >
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${colorConfig.bg} ${colorConfig.text}`}>
              <Icon name={colorConfig.icon} className="h-6 w-6" />
            </div>
          </div>
          <div className="ms-4 flex-1">
            <p className="text-sm font-bold text-gray-800">{feedback.type === 'success' ? 'موفقیت' : (feedback.type === 'error' ? 'خطا' : 'اطلاع')}</p>
            <p className="mt-1 text-sm text-gray-600">{messageText}</p>
          </div>
          <div className="ms-4 flex flex-shrink-0">
            <button
              type="button"
              className="inline-flex rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              onClick={hideFeedback}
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

  const renderConfirmation = () => {
    if (!confirmation) return null;
    const { title, message, onConfirm, onCancel, confirmText, cancelText } = confirmation;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 z-[99] flex justify-center items-center animate-fade-in" onClick={handleOverlayClick}>
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md m-4 p-6 transform transition-all animate-scale-up" onClick={e => e.stopPropagation()}>
          <div className="flex items-start">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 sm:mx-0 sm:h-10 sm:w-10">
              <Icon name="exclamation-triangle" className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="mt-3 text-center sm:mt-0 sm:ms-4 sm:text-start">
              <h3 className="text-lg leading-6 font-medium text-gray-900">{title}</h3>
              <div className="mt-2">
                <p className="text-sm text-gray-500">{message}</p>
              </div>
            </div>
          </div>
          <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse gap-3">
            <button
              type="button"
              className="inline-flex w-full justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 sm:ms-3 sm:w-auto sm:text-sm"
              onClick={onConfirm}
            >
              {confirmText || 'تایید'}
            </button>
            <button
              type="button"
              className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:mt-0 sm:w-auto sm:text-sm"
              onClick={onCancel}
            >
              {cancelText || 'انصراف'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {renderFeedback()}
      {renderConfirmation()}
    </>
  );
};

export default FeedbackModal;
