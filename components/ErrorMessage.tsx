/**
 * Enhanced Error Message Component
 * بہتر error display کے ساتھ retry option
 */

import React from 'react';
import Icon from './Icon';

interface ErrorMessageProps {
  title?: string;
  message: string;
  details?: string;
  onRetry?: () => void;
  type?: 'error' | 'warning' | 'info';
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ 
  title = 'خطا',
  message, 
  details,
  onRetry,
  type = 'error'
}) => {
  const bgColors = {
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200'
  };

  const textColors = {
    error: 'text-red-800',
    warning: 'text-yellow-800',
    info: 'text-blue-800'
  };

  const iconNames = {
    error: 'alert-circle',
    warning: 'alert-triangle',
    info: 'info'
  };

  return (
    <div className={`${bgColors[type]} border rounded-lg p-4 my-4`}>
      <div className="flex gap-3">
        <Icon name={iconNames[type]} className={`w-5 h-5 flex-shrink-0 mt-0.5 ${textColors[type]}`} />
        <div className="flex-1">
          <h3 className={`font-semibold ${textColors[type]}`}>{title}</h3>
          <p className={`text-sm mt-1 ${textColors[type]} opacity-90`}>{message}</p>
          {details && (
            <details className={`text-xs mt-2 ${textColors[type]} opacity-80`}>
              <summary className="cursor-pointer font-medium">جزئیات بیشتر</summary>
              <pre className="mt-2 whitespace-pre-wrap break-words bg-black bg-opacity-5 p-2 rounded">
                {details}
              </pre>
            </details>
          )}
          {onRetry && (
            <button
              onClick={onRetry}
              className={`mt-3 px-3 py-1 text-sm font-medium rounded ${textColors[type]} hover:opacity-70 transition-opacity`}
            >
              تلاش مجدد
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(ErrorMessage);
