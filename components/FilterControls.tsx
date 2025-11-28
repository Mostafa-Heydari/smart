

import React, { useState } from 'react';
import type { Filters, EquipmentName, SortOption } from '../types.ts';
import { ALL_TIME_SLOTS } from '../types.js';
import { getTodayJalaaliDate } from '../utils/jalaaliDate.js';
import JalaaliDatePicker from './JalaaliDatePicker';

interface FilterControlsProps {
  filters: Filters;
  onFilterChange: (filters: Filters) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: 'grid' | 'timeline';
  onViewModeChange: (mode: 'grid' | 'timeline') => void;
}

const ALL_EQUIPMENT: EquipmentName[] = ['پروژکتور', 'تخته سفید', 'ویدئو کنفرانس'];

const FilterControls: React.FC<FilterControlsProps> = ({ filters, onFilterChange, sortBy, onSortChange, viewMode, onViewModeChange }) => {
  const [isOpen, setIsOpen] = useState(true);

  const handleFilterValueChange = (field: keyof Filters, value: any) => {
    onFilterChange({ ...filters, [field]: value });
  };

  const handleEquipmentChange = (equipmentName: EquipmentName) => {
    const currentEquipment = filters.equipment;
    const newEquipment = currentEquipment.includes(equipmentName)
      ? currentEquipment.filter(eq => eq !== equipmentName)
      : [...currentEquipment, equipmentName];
    onFilterChange({ ...filters, equipment: newEquipment });
  };
  
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSortChange(e.target.value as SortOption);
  };
  
  const clearFilters = () => {
    onFilterChange({
      capacity: 0,
      equipment: [],
      showAvailableOnly: false,
      timeSlot: '',
      date: getTodayJalaaliDate(),
    });
    onSortChange('default');
  };

  const hasActiveFilters = filters.capacity > 0 || filters.equipment.length > 0 || filters.showAvailableOnly || sortBy !== 'default' || !!filters.timeSlot;

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 mb-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-gray-800">فیلتر، مرتب‌سازی و نمایش</h2>
             <button
                onClick={() => setIsOpen(!isOpen)}
                className="text-gray-500 hover:text-gray-800"
                aria-expanded={isOpen}
                aria-controls="filter-panel"
             >
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 transition-transform duration-300 ${isOpen ? '' : '-rotate-90'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
             </button>
        </div>
         <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1">
            <button
              onClick={() => onViewModeChange('grid')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
              نمای کارتی
            </button>
            <button
              onClick={() => onViewModeChange('timeline')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 ${viewMode === 'timeline' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}
            >
              نمای زمانی
            </button>
          </div>
      </div>
      
      <div id="filter-panel" className={`transition-all duration-300 ease-in-out overflow-visible ${isOpen ? 'max-h-[500px]' : 'max-h-0'}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="flex items-center justify-center bg-gray-50 p-4 rounded-lg">
            <label htmlFor="availability-toggle" className="flex items-center cursor-pointer">
              <div className="relative">
                <input
                  type="checkbox"
                  id="availability-toggle"
                  className="sr-only peer"
                  checked={filters.showAvailableOnly}
                  onChange={e => handleFilterValueChange('showAvailableOnly', e.target.checked)}
                />
                <div className="block bg-gray-300 w-14 h-8 rounded-full peer-checked:bg-indigo-600 transition-colors"></div>
                <div className="dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform peer-checked:translate-x-full"></div>
              </div>
              <div className="ms-3 text-gray-700 font-medium">فقط اتاق‌های آزاد</div>
            </label>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <JalaaliDatePicker
              value={filters.date}
              onChange={e => handleFilterValueChange('date', e)}
              label="انتخاب تاریخ"
              className="w-full px-3 py-2"
            />
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <label htmlFor="sort-by" className="block text-sm font-medium text-gray-700 mb-2">
              مرتب‌سازی بر اساس
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={handleSortChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
            >
              <option value="default">پیش‌فرض</option>
              <option value="name-asc">نام (صعودی)</option>
              <option value="name-desc">نام (نزولی)</option>
              <option value="capacity-desc">ظرفیت (بیشترین)</option>
              <option value="capacity-asc">ظرفیت (کمترین)</option>
              <option value="availability">وضعیت (اول آزاد)</option>
              <option value="next-available">زمان در دسترس (زودترین)</option>
            </select>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <label htmlFor="capacity" className="block text-sm font-medium text-gray-700 mb-2">
              حداقل ظرفیت (نفر)
            </label>
            <input
              type="number"
              id="capacity"
              min="0"
              value={filters.capacity || ''}
              onChange={e => handleFilterValueChange('capacity', Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="مثال: 8"
            />
          </div>

          <div className="bg-gray-50 p-4 rounded-lg lg:col-span-2">
            <label htmlFor="time-slot" className="block text-sm font-medium text-gray-700 mb-2">
              فیلتر بر اساس زمان (نمایش اتاق‌های آزاد)
            </label>
            <select
              id="time-slot"
              value={filters.timeSlot}
              onChange={e => handleFilterValueChange('timeSlot', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
            >
              <option value="">همه زمان‌ها</option>
              {ALL_TIME_SLOTS.map(slot => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>


          <div className="bg-gray-50 p-4 rounded-lg md:col-span-2 lg:col-span-2">
            <h4 className="block text-sm font-medium text-gray-700 mb-2">تجهیزات مورد نیاز</h4>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {ALL_EQUIPMENT.map(eqName => (
                <label key={eqName} className="flex items-center space-s-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.equipment.includes(eqName)}
                    onChange={() => handleEquipmentChange(eqName)}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-gray-800">{eqName}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        {hasActiveFilters && (
          <div className="mt-6 flex justify-end">
            <button
              onClick={clearFilters}
              className="px-5 py-2 text-sm font-medium text-indigo-600 bg-indigo-100 rounded-lg hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
            >
              حذف فیلترها و مرتب‌سازی
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FilterControls;