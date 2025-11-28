import React, { useEffect } from 'react';

const ResetStoragePage: React.FC = () => {
  useEffect(() => {
    // Reset all localStorage
    console.log('🔄 Resetting all storage...');
    localStorage.clear();
    sessionStorage.clear();
    
    console.log('✅ Storage cleared!');
    
    // Redirect to home after 2 seconds
    setTimeout(() => {
      window.location.href = '/';
    }, 2000);
  }, []);

  return (
    <div className="flex items-center justify-center h-screen bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-4 border-white mb-6"></div>
        <h1 className="text-3xl font-bold text-white mb-2">🔄 بازنشانی دیتا</h1>
        <p className="text-white text-lg">تمام داده‌های ذخیره شده حذف شد...</p>
        <p className="text-white text-sm mt-4">منتظر بمانید. صفحه بارگذاری می‌شود...</p>
      </div>
    </div>
  );
};

export default ResetStoragePage;
