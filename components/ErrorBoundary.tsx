/**
 * Error Boundary Component
 * Catches React errors and displays fallback UI
 */

import React, { ReactNode } from 'react';
import logger from '../utils/logger';

interface Props {
  children: ReactNode;
}

class ErrorBoundary extends React.Component<Props, { hasError: boolean; error: Error | null }> {
  declare context: any;
  declare props: Props;
  declare state: { hasError: boolean; error: Error | null };

  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    logger.error('خطا در Error Boundary:', error, { 
      context: 'ErrorBoundary',
      data: errorInfo 
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-red-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-md">
            <div className="text-center">
              <p className="text-red-600 text-4xl mb-2">⚠️</p>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">خطای پیش‌آمده</h1>
              <p className="text-gray-600 mb-4">
                متأسفانه مشکلی در برنامه رخ داده است. لطفاً صفحه را رفرش کنید.
              </p>
              {this.state.error && (
                <details className="text-left bg-gray-50 p-3 rounded text-xs text-gray-600 mb-4">
                  <summary className="cursor-pointer font-medium">جزئیات خطا</summary>
                  <pre className="mt-2 overflow-auto max-h-32">
                    {this.state.error.message}
                  </pre>
                </details>
              )}
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                بارگذاری مجدد صفحه
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
