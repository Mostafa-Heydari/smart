import React, { useState, useEffect } from 'react';
import {
  getHolidays,
  addHoliday,
  updateHoliday,
  deleteHoliday,
  getDefaultHolidays,
} from '../services/holidayService';
import type { Holiday } from '../services/holidayService';
import JalaaliDatePicker from './JalaaliDatePicker';

const HolidayManagement: React.FC = () => {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    date: '',
    name: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadHolidays();
  }, []);

  const loadHolidays = () => {
    const data = getHolidays();
    setHolidays(data.sort((a, b) => a.date.localeCompare(b.date)));
  };

  const handleAddOrUpdate = () => {
    setError('');
    setSuccess('');

    if (!formData.date.trim() || !formData.name.trim()) {
      setError('لطفاً تاریخ و نام تعطیل را وارد کنید');
      return;
    }

    try {
      if (editingId) {
        const updated = updateHoliday(editingId, {
          name: formData.name,
          description: formData.description,
        });
        if (updated) {
          setSuccess('✅ تعطیل ویرایش شد');
        }
      } else {
        addHoliday(formData.date, formData.name, formData.description);
        setSuccess('✅ تعطیل اضافه شد');
      }
      
      loadHolidays();
      setFormData({ date: '', name: '', description: '' });
      setEditingId(null);
    } catch (err: any) {
      setError(`❌ خطا: ${err.message}`);
    }
  };

  const handleEdit = (holiday: Holiday) => {
    setEditingId(holiday.id);
    setFormData({
      date: holiday.date,
      name: holiday.name,
      description: holiday.description || '',
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('آیا مطمئن هستید؟')) {
      if (deleteHoliday(id)) {
        setSuccess('✅ تعطیل حذف شد');
        loadHolidays();
      } else {
        setError('❌ خطا در حذف تعطیل');
      }
    }
  };

  const handleReset = () => {
    if (confirm('آیا می‌خواهید تعطیلات را به حالت پیشفرض بازگردانید؟')) {
      setHolidays([]);
      setSuccess('✅ تعطیلات بازگردانده شد');
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setFormData({ date: '', name: '', description: '' });
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">🗓️ مدیریت روزهای تعطیل</h2>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          {isOpen ? 'بستن' : '➕ اضافه کردن تعطیل'}
        </button>
      </div>

      {/* Form */}
      {isOpen && (
        <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
          <h3 className="font-bold text-gray-800 mb-4">
            {editingId ? '✏️ ویرایش تعطیل' : '➕ تعطیل جدید'}
          </h3>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
              {success}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                تاریخ تعطیل
              </label>
              <JalaaliDatePicker
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e })}
                label=""
                className="w-full px-4 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                نام تعطیل
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="مثال: سال نو"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                توضیحات (اختیاری)
              </label>
              <textarea
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="توضیحات بیشتر..."
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleAddOrUpdate}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                {editingId ? 'ذخیره تغییرات' : 'اضافه کردن'}
              </button>
              <button
                onClick={handleCancel}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors font-medium"
              >
                لغو
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Holidays List */}
      <div className="space-y-2">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-800">
            📋 لیست تعطیلات ({holidays.length})
          </h3>
          <button
            onClick={handleReset}
            className="text-xs px-3 py-1 bg-orange-200 text-orange-700 rounded hover:bg-orange-300 transition-colors"
          >
            🔄 بازگردانی پیشفرض
          </button>
        </div>

        {holidays.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            📭 هیچ تعطیلی ثبت نشده است
          </div>
        ) : (
          <div className="grid gap-3 max-h-[500px] overflow-y-auto">
            {holidays.map(holiday => (
              <div
                key={holiday.id}
                className={`p-4 rounded-lg border-r-4 ${
                  holiday.isOff
                    ? 'bg-red-50 border-red-400'
                    : 'bg-gray-50 border-gray-400'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-800">
                      📅 {holiday.name}
                    </h4>
                    <p className="text-sm text-gray-600 mt-1">
                      تاریخ: <span className="font-mono">{holiday.date}</span>
                    </p>
                    {holiday.description && (
                      <p className="text-sm text-gray-600 mt-1">
                        📝 {holiday.description}
                      </p>
                    )}
                    {holiday.isOff && (
                      <span className="inline-block mt-2 text-xs bg-red-200 text-red-800 px-2 py-1 rounded">
                        ✋ تعطیل
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2 ms-2">
                    <button
                      onClick={() => handleEdit(holiday)}
                      className="text-blue-600 hover:text-blue-800 transition-colors p-2 rounded hover:bg-blue-100"
                      title="ویرایش"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(holiday.id)}
                      className="text-red-600 hover:text-red-800 transition-colors p-2 rounded hover:bg-red-100"
                      title="حذف"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-6 p-4 bg-blue-100 border border-blue-300 rounded-lg text-blue-800 text-sm">
        <p className="font-bold mb-2">ℹ️ توضیحات:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>تعطیلاتی که شامل روزهایی که هیچ رزروی نمی‌تواند انجام شود</li>
          <li>تعطیلات پیشفرض سال 1403 قبلاً اضافه شده‌اند</li>
          <li>می‌توانید تعطیلات جدید اضافه یا ویرایش کنید</li>
        </ul>
      </div>
    </div>
  );
};

export default HolidayManagement;
