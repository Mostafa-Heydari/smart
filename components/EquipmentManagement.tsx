import React, { useState, useMemo } from 'react';
import { Equipment, getEquipment, addEquipment, updateEquipment, deleteEquipment, allocateEquipment, releaseEquipment, getMaintenanceDue, resetToDefaults } from '../services/equipmentService';
import Icon from './Icon';
import JalaaliDatePicker from './JalaaliDatePicker';
import { getTodayJalaaliDate } from '../utils/jalaaliDate';

const EquipmentManagement: React.FC = () => {
  const [equipment, setEquipment] = useState<Equipment[]>(getEquipment());
  const [activeTab, setActiveTab] = useState<'list' | 'add' | 'maintenance'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<Equipment['category'] | 'all'>('all');

  const [formData, setFormData] = useState<Partial<Equipment>>({
    name: '',
    category: 'other',
    quantity: 1,
    available: 1,
    location: '',
    lastMaintenance: getTodayJalaaliDate(),
    nextMaintenance: getTodayJalaaliDate(),
    condition: 'good',
    notes: '',
  });

  const categories: Equipment['category'][] = ['projector', 'camera', 'microphone', 'whiteboard', 'hdmi-cable', 'adapter', 'other'];
  const categoryLabels: { [key: string]: string } = {
    projector: 'پروژکتور',
    camera: 'دوربین',
    microphone: 'میکروفون',
    whiteboard: 'تخته سفید',
    'hdmi-cable': 'کابل HDMI',
    adapter: 'آداپتر',
    other: 'سایر',
  };

  const conditionLabels: { [key: string]: string } = {
    excellent: 'عالی',
    good: 'خوب',
    fair: 'متوسط',
    poor: 'ضعیف',
  };

  const conditionColors: { [key: string]: string } = {
    excellent: 'bg-green-100 text-green-800',
    good: 'bg-blue-100 text-blue-800',
    fair: 'bg-yellow-100 text-yellow-800',
    poor: 'bg-red-100 text-red-800',
  };

  const filteredEquipment = useMemo(() => {
    return equipment.filter(e => {
      const matchesSearch = e.name.includes(searchTerm) || e.location.includes(searchTerm);
      const matchesCategory = filterCategory === 'all' || e.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [equipment, searchTerm, filterCategory]);

  const maintenanceDue = useMemo(() => {
    return equipment.filter(e => e.nextMaintenance <= getTodayJalaaliDate());
  }, [equipment]);

  const handleAdd = () => {
    if (!formData.name || !formData.location) {
      setMessage({ type: 'error', text: 'لطفاً تمام فیلدهای الزامی را پر کنید' });
      return;
    }

    try {
      if (editingId) {
        const updated = updateEquipment(editingId, formData);
        if (updated) {
          setEquipment(getEquipment());
          setMessage({ type: 'success', text: 'تجهیز با موفقیت به‌روزرسانی شد' });
        }
      } else {
        addEquipment(formData as Omit<Equipment, 'id'>);
        setEquipment(getEquipment());
        setMessage({ type: 'success', text: 'تجهیز جدید اضافه شد' });
      }

      setFormData({
        name: '',
        category: 'other',
        quantity: 1,
        available: 1,
        location: '',
        lastMaintenance: getTodayJalaaliDate(),
        nextMaintenance: getTodayJalaaliDate(),
        condition: 'good',
        notes: '',
      });
      setEditingId(null);
      setActiveTab('list');
    } catch (error) {
      setMessage({ type: 'error', text: 'خطایی رخ داده است' });
    }
  };

  const handleEdit = (eq: Equipment) => {
    setFormData(eq);
    setEditingId(eq.id);
    setActiveTab('add');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('آیا مطمئن هستید؟')) {
      deleteEquipment(id);
      setEquipment(getEquipment());
      setMessage({ type: 'success', text: 'تجهیز حذف شد' });
    }
  };

  const handleAllocate = (id: string) => {
    const qty = prompt('تعداد:', '1');
    if (qty && parseInt(qty) > 0) {
      if (allocateEquipment(id, parseInt(qty))) {
        setEquipment(getEquipment());
        setMessage({ type: 'success', text: 'تجهیز تخصیص داده شد' });
      } else {
        setMessage({ type: 'error', text: 'تعداد کافی موجود نیست' });
      }
    }
  };

  const handleRelease = (id: string) => {
    const qty = prompt('تعداد:', '1');
    if (qty && parseInt(qty) > 0) {
      if (releaseEquipment(id, parseInt(qty))) {
        setEquipment(getEquipment());
        setMessage({ type: 'success', text: 'تجهیز بازگردانده شد' });
      } else {
        setMessage({ type: 'error', text: 'درخواست نامعتبر است' });
      }
    }
  };

  const handleReset = () => {
    if (window.confirm('آیا مطمئن هستید؟ تمام تجهیزات به مقادیر پیش‌فرض بازگشت می‌یابند.')) {
      resetToDefaults();
      setEquipment(getEquipment());
      setMessage({ type: 'success', text: 'تجهیزات به حالت پیش‌فرض بازگشتند' });
    }
  };

  const EquipmentRow: React.FC<{ eq: Equipment }> = ({ eq }) => (
    <tr className="border-t hover:bg-gray-50 transition-colors">
      <td className="p-3 text-sm text-gray-800 font-medium">{eq.name}</td>
      <td className="p-3 text-sm text-gray-600">{categoryLabels[eq.category]}</td>
      <td className="p-3 text-sm text-center">
        <span className="inline-block bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-xs font-semibold">
          {eq.available} / {eq.quantity}
        </span>
      </td>
      <td className="p-3 text-sm text-gray-600">{eq.location}</td>
      <td className="p-3 text-sm">
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${conditionColors[eq.condition]}`}>
          {conditionLabels[eq.condition]}
        </span>
      </td>
      <td className="p-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleAllocate(eq.id)}
            className="p-1.5 rounded-full text-blue-600 bg-blue-100 hover:bg-blue-200 transition-colors"
            title="تخصیص"
          >
            <Icon name="plus" className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleRelease(eq.id)}
            className="p-1.5 rounded-full text-green-600 bg-green-100 hover:bg-green-200 transition-colors"
            title="بازگردانی"
          >
            <Icon name="minus" className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleEdit(eq)}
            className="p-1.5 rounded-full text-indigo-600 bg-indigo-100 hover:bg-indigo-200 transition-colors"
            title="ویرایش"
          >
            <Icon name="edit" className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(eq.id)}
            className="p-1.5 rounded-full text-red-600 bg-red-100 hover:bg-red-200 transition-colors"
            title="حذف"
          >
            <Icon name="trash" className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );

  return (
    <div className="space-y-4">
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <div className="flex items-center gap-2 rounded-lg bg-gray-100 p-1">
        <button
          onClick={() => setActiveTab('list')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all ${activeTab === 'list' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          📋 لیست
        </button>
        <button
          onClick={() => setActiveTab('add')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all ${activeTab === 'add' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          ➕ {editingId ? 'ویرایش' : 'اضافه'}
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all ${activeTab === 'maintenance' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
        >
          🔧 نگهداری {maintenanceDue.length > 0 && `(${maintenanceDue.length})`}
        </button>
      </div>

      {activeTab === 'list' && (
        <div className="space-y-4">
          <div className="flex gap-3 flex-wrap">
            <input
              type="text"
              placeholder="جستجو در نام یا موقعیت..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 min-w-[200px] px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as any)}
              className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">تمام دسته‌ها</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{categoryLabels[cat]}</option>
              ))}
            </select>
            <button
              onClick={handleReset}
              className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm font-medium"
            >
              ↺ بازنشانی
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-100 border-b">
                  <th className="p-3 text-start font-semibold text-gray-700">نام</th>
                  <th className="p-3 text-start font-semibold text-gray-700">دسته</th>
                  <th className="p-3 text-center font-semibold text-gray-700">موجود</th>
                  <th className="p-3 text-start font-semibold text-gray-700">موقعیت</th>
                  <th className="p-3 text-start font-semibold text-gray-700">وضعیت</th>
                  <th className="p-3 text-start font-semibold text-gray-700">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filteredEquipment.length > 0 ? (
                  filteredEquipment.map(eq => (
                    <EquipmentRow key={eq.id} eq={eq} />
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-gray-500">
                      هیچ تجهیزی یافت نشد
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'add' && (
        <div className="bg-gray-50 p-6 rounded-lg border space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">{editingId ? 'ویرایش تجهیز' : 'افزودن تجهیز جدید'}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">نام تجهیز *</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="مثال: پروژکتور HD"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">دسته</label>
              <select
                value={formData.category || 'other'}
                onChange={(e) => setFormData({...formData, category: e.target.value as Equipment['category']})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{categoryLabels[cat]}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">تعداد کل</label>
              <input
                type="number"
                min="1"
                value={formData.quantity || 1}
                onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 1})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">تعداد موجود</label>
              <input
                type="number"
                min="0"
                value={formData.available || 0}
                onChange={(e) => setFormData({...formData, available: parseInt(e.target.value) || 0})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">موقعیت *</label>
              <input
                type="text"
                value={formData.location || ''}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="مثال: اتاق جلسات 1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
              <select
                value={formData.condition || 'good'}
                onChange={(e) => setFormData({...formData, condition: e.target.value as Equipment['condition']})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {(Object.entries(conditionLabels) as [Equipment['condition'], string][]).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">آخرین نگهداری</label>
              <JalaaliDatePicker
                value={formData.lastMaintenance || getTodayJalaaliDate()}
                onChange={(date) => setFormData({...formData, lastMaintenance: date})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">نگهداری بعدی</label>
              <JalaaliDatePicker
                value={formData.nextMaintenance || getTodayJalaaliDate()}
                onChange={(date) => setFormData({...formData, nextMaintenance: date})}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">یادداشت</label>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="یادداشت‌های اضافی..."
            />
          </div>

          <div className="flex gap-3 justify-end">
            <button
              onClick={() => {
                setEditingId(null);
                setFormData({
                  name: '',
                  category: 'other',
                  quantity: 1,
                  available: 1,
                  location: '',
                  lastMaintenance: getTodayJalaaliDate(),
                  nextMaintenance: getTodayJalaaliDate(),
                  condition: 'good',
                  notes: '',
                });
                setActiveTab('list');
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
            >
              انصراف
            </button>
            <button
              onClick={handleAdd}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
            >
              {editingId ? 'ذخیره تغییرات' : 'افزودن'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'maintenance' && (
        <div className="space-y-4">
          {maintenanceDue.length > 0 ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-yellow-900 mb-3">
                🔴 {maintenanceDue.length} تجهیز نیاز به نگهداری دارد
              </h3>
              <div className="space-y-3">
                {maintenanceDue.map(eq => (
                  <div key={eq.id} className="bg-white p-4 rounded-lg border border-yellow-200 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-800">{eq.name}</p>
                      <p className="text-sm text-gray-600">
                        نگهداری در: <span className="font-medium">{eq.nextMaintenance}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => handleEdit(eq)}
                      className="px-3 py-2 bg-yellow-100 text-yellow-800 rounded-lg hover:bg-yellow-200 transition-colors text-sm font-medium"
                    >
                      ویرایش
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
              <p className="text-green-800 text-lg font-semibold">✅ تمام تجهیزات در شرایط خوب هستند</p>
              <p className="text-green-700 text-sm mt-2">نیازی به نگهداری فوری نیست</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EquipmentManagement;
