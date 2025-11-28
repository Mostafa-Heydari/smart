import React, { useState, useEffect } from 'react';
import type { Room, Booking, Participant, SessionDuration } from '../types.js';
import { ALL_TIME_SLOTS, SESSION_DURATIONS } from '../types.js';
import { useAuth } from '../contexts/AuthContext.js';
import { useFeedback } from '../contexts/FeedbackContext.js';
import JalaaliDatePicker from './JalaaliDatePicker.js';
import { searchEmployees, getEmailByName } from '../services/employeeService.js';
import type { Employee } from '../services/employeeService.js';
import { formatTimeSlotWithDuration, getDurationLabel } from '../utils/bookingUtils.js';
import { isValidEmail, isValidName, isValidPurpose } from '../utils/validation.js';

interface BookingModalProps {
  room: Room | null;
  allRooms: Room[];
  bookingToEdit?: Booking | null;
  onClose: () => void;
  onConfirm: (details: {
    bookingId?: string;
    roomId: string;
    purpose: string;
    timeSlot: string;
    duration: SessionDuration;
    isRecurring: boolean;
    date?: string;
    days?: number[];
    endDate?: string;
    participants?: Participant[];
  }) => void;
  initialDate: string;
  initialTimeSlot?: string;
}

const WEEKDAYS = [
  { name: 'شنبه', value: 6 },
  { name: 'یکشنبه', value: 0 },
  { name: 'دوشنبه', value: 1 },
  { name: 'سه‌شنبه', value: 2 },
  { name: 'چهارشنبه', value: 3 },
  { name: 'پنج‌شنبه', value: 4 },
  { name: 'جمعه', value: 5 },
];

const BookingModal: React.FC<BookingModalProps> = ({ room, allRooms, bookingToEdit, onClose, onConfirm, initialDate, initialTimeSlot }) => {
  const { currentUser } = useAuth();
  const { showFeedback } = useFeedback();
  const [purpose, setPurpose] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [duration, setDuration] = useState<SessionDuration>(1);
  const [bookingDate, setBookingDate] = useState(initialDate);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const [isRecurring, setIsRecurring] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [endDate, setEndDate] = useState('');
  
  // Participants state
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantEmail, setNewParticipantEmail] = useState('');
  const [participantSearchQuery, setParticipantSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Employee[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  
  const isEditMode = !!bookingToEdit;

  useEffect(() => {
    if (bookingToEdit && room) {
        setPurpose(bookingToEdit.purpose);
        setTimeSlot(bookingToEdit.timeSlot);
        setDuration(bookingToEdit.duration || 1);
        setBookingDate(bookingToEdit.date);
        setSelectedRoomId(room.id);
        setParticipants(bookingToEdit.participants || []);
        // Recurring logic is disabled in edit mode for simplicity
        setIsRecurring(false); 
    } else if (room) {
        // Reset for new booking
        setPurpose('');
        setDuration(1);
        setBookingDate(initialDate);
        setSelectedRoomId(room.id);
        setParticipants([]);
        setIsRecurring(false);
        setSelectedDays([]);
        setEndDate('');
        
        const bookedSlotsForDate = room.bookings.filter(b => b.date === initialDate).map(b => b.timeSlot);
        const firstAvailable = initialTimeSlot || ALL_TIME_SLOTS.find(slot => !bookedSlotsForDate.includes(slot)) || ALL_TIME_SLOTS[0];
        setTimeSlot(firstAvailable);
    }
  }, [room, bookingToEdit, initialDate, initialTimeSlot]);

  if (!room) return null;

  const handleDayToggle = (dayValue: number) => {
    setSelectedDays(prev =>
      prev.includes(dayValue) ? prev.filter(d => d !== dayValue) : [...prev, dayValue]
    );
  };

  const handleSearchParticipants = (query: string) => {
    setParticipantSearchQuery(query);
    setNewParticipantName(query);
    
    if (query.trim().length === 0) {
      setSearchResults([]);
      setShowSearchDropdown(false);
    } else {
      const results = searchEmployees(query);
      
      if (results.length === 0) {
        console.warn('⚠️ کاربر یافت نشد');
        showFeedback({ 
          type: 'info', 
          message: 'کاربری با این نام یافت نشد. لطفاً نام کامل یا ایمیل را وارد کنید' 
        });
      }
      
      setSearchResults(results);
      setShowSearchDropdown(results.length > 0);
    }
  };

  const handleSelectEmployee = (employee: Employee) => {
    setNewParticipantName(employee.name);
    setNewParticipantEmail(employee.email);
    setParticipantSearchQuery('');
    setSearchResults([]);
    setShowSearchDropdown(false);
  };

  const handleAddParticipant = () => {
    if (!newParticipantName.trim() || !newParticipantEmail.trim()) {
      showFeedback({ type: 'error', message: 'لطفا نام و ایمیل شرکت‌کننده را وارد کنید' });
      return;
    }
    
    // Validation: نام
    if (!isValidName(newParticipantName)) {
      showFeedback({ type: 'error', message: 'نام شرکت‌کننده معتبر نیست' });
      return;
    }

    // Validation: ایمیل
    if (!isValidEmail(newParticipantEmail)) {
      showFeedback({ type: 'error', message: 'ایمیل معتبری را وارد کنید' });
      return;
    }

    // Check برائے duplicate
    if (participants.some(p => p.email.toLowerCase() === newParticipantEmail.toLowerCase())) {
      showFeedback({ type: 'error', message: 'این شرکت‌کننده پہلے سے اضافہ شدہ است' });
      return;
    }

    // Create clean participant object (only with id, name, email)
    const newParticipant: Participant = {
      id: `p-${Date.now()}`,
      name: newParticipantName.trim(),
      email: newParticipantEmail.trim().toLowerCase(),
    };

    setParticipants([...participants, newParticipant]);
    setNewParticipantName('');
    setNewParticipantEmail('');
    setParticipantSearchQuery('');
    setSearchResults([]);
    setShowSearchDropdown(false);
    showFeedback({ type: 'success', message: 'شرکت‌کننده اضافه شد' });
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants(participants.filter(p => p.id !== id));
  };

  const handleConfirm = () => {
    if (!purpose.trim() || !currentUser || !selectedRoomId) {
        showFeedback({ type: 'error', message: 'لطفا موضوع جلسه را وارد کنید و مطمئن شوید که وارد سیستم شده‌اید.' });
        return;
    }

    // Validation: موضوع
    if (!isValidPurpose(purpose)) {
      showFeedback({ type: 'error', message: 'موضوع باید بین 1 تا 500 کاراکتر باشد' });
      return;
    }

    if (isRecurring) {
      if (selectedDays.length > 0 && endDate) {
        onConfirm({ roomId: selectedRoomId, purpose, timeSlot, duration, isRecurring, days: selectedDays, endDate, participants });
      } else {
        showFeedback({ type: 'error', message: 'لطفا روزهای هفته و تاریخ پایان را برای رزرو تکرارشونده انتخاب کنید.' });
      }
    } else {
      onConfirm({ bookingId: bookingToEdit?.id, roomId: selectedRoomId, purpose, timeSlot, duration, isRecurring, date: bookingDate, participants });
    }
  };

  const currentSelectedRoom = allRooms.find(r => r.id === selectedRoomId);
  const bookedSlotsForDate = currentSelectedRoom?.bookings
    .filter(b => b.date === bookingDate && b.id !== bookingToEdit?.id)
    .map(b => b.timeSlot) || [];
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg m-4 p-8 transform transition-all animate-scale-up max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">{isEditMode ? 'ویرایش رزرو' : `رزرو اتاق: ${room.name}`}</h2>
        <p className="text-gray-600 mb-6">{isEditMode ? 'اطلاعات جلسه را ویرایش کنید.' : 'لطفا اطلاعات جلسه را وارد کنید.'}</p>
        
        <div className="space-y-4 overflow-visible">
          <div>
            <label htmlFor="purpose" className="block text-sm font-medium text-gray-700 mb-2">موضوع جلسه</label>
            <input type="text" id="purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" placeholder="مثال: جلسه بررسی پروژه"/>
          </div>
          
          {/* Participants Section */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-gray-800 mb-3">👥 شرکت‌کنندگان</h3>
            
            <div className="space-y-2 mb-3">
              <div className="relative z-20">
                <label htmlFor="participantName" className="block text-xs font-medium text-gray-700 mb-1">نام شرکت‌کننده</label>
                <input 
                  type="text" 
                  id="participantName" 
                  value={newParticipantName} 
                  onChange={(e) => handleSearchParticipants(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddParticipant()}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  placeholder="نام یا ایمیل برای جستجو..."
                />
                
                {/* Search Results Dropdown */}
                {showSearchDropdown && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded shadow-xl z-50 max-h-48 overflow-y-auto mt-1">
                    {searchResults.map((employee) => (
                      <button
                        key={employee.id}
                        type="button"
                        onClick={() => handleSelectEmployee(employee)}
                        className="w-full text-right px-3 py-2 hover:bg-blue-100 border-b border-gray-200 last:border-b-0 transition-colors text-sm"
                      >
                        <div className="font-medium">{employee.name}</div>
                        <div className="text-xs text-gray-500">{employee.email}</div>
                        {employee.department && (
                          <div className="text-xs text-gray-400">{employee.department}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="participantEmail" className="block text-xs font-medium text-gray-700 mb-1">ایمیل <span className="text-gray-500">(خودکار)</span></label>
                <input 
                  type="email" 
                  id="participantEmail" 
                  value={newParticipantEmail} 
                  onChange={(e) => setNewParticipantEmail(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddParticipant()}
                  className={`w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                    newParticipantName && searchResults.length === 0 ? 'bg-blue-50' : ''
                  }`}
                  placeholder="ایمیل خودکار پر می‌شود"
                />
              </div>
              <button 
                type="button"
                onClick={handleAddParticipant}
                className="w-full px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition"
              >
                ➕ اضافه کردن شرکت‌کننده
              </button>
            </div>

            {participants.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-700">شرکت‌کنندگان اضافه‌شده ({participants.length}):</p>
                {participants.map(p => (
                  <div key={p.id} className="flex justify-between items-center bg-white p-2 rounded border border-blue-100">
                    <div className="text-sm">
                      <p className="font-medium text-gray-800">{p.name}</p>
                      <p className="text-xs text-gray-500">{p.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveParticipant(p.id)}
                      className="text-red-600 hover:text-red-800 text-lg"
                      title="حذف"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {isEditMode && (
            <div>
                 <label htmlFor="room-select" className="block text-sm font-medium text-gray-700 mb-2">اتاق</label>
                 <select id="room-select" value={selectedRoomId ?? ''} onChange={e => setSelectedRoomId(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
                     {allRooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                 </select>
            </div>
          )}

          <div>
            <label htmlFor="bookedBy" className="block text-sm font-medium text-gray-700 mb-2">نام رزرو کننده</label>
            <input type="text" id="bookedBy" value={currentUser?.name || currentUser?.email || ''} readOnly className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed" placeholder="برای رزرو ابتدا وارد شوید"/>
          </div>

          <div className="flex items-center space-s-4">
            <input type="checkbox" id="recurring" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} disabled={isEditMode} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 disabled:bg-gray-200"/>
            <label htmlFor="recurring" className={`text-sm font-medium ${isEditMode ? 'text-gray-400' : 'text-gray-700'}`}>جلسه تکرارشونده (هفتگی)</label>
          </div>

          {isRecurring ? (
            <div className="p-4 border border-gray-200 rounded-lg bg-gray-50 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">روزهای هفته</label>
                <div className="grid grid-cols-4 gap-2">
                  {WEEKDAYS.map(day => (
                    <button key={day.value} onClick={() => handleDayToggle(day.value)} className={`px-2 py-1.5 text-sm rounded-md transition-colors ${selectedDays.includes(day.value) ? 'bg-indigo-600 text-white' : 'bg-white hover:bg-gray-100 border'}`}>
                      {day.name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">تاریخ پایان تکرار</label>
                <JalaaliDatePicker
                  value={endDate}
                  onChange={e => setEndDate(e)}
                  label=""
                  className="w-full px-4 py-2"
                />
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="bookingDate" className="block text-sm font-medium text-gray-700 mb-2">تاریخ جلسه</label>
              <JalaaliDatePicker
                value={bookingDate}
                onChange={e => setBookingDate(e)}
                label=""
                className="w-full px-4 py-2"
              />
            </div>
          )}

          <div>
            <label htmlFor="timeSlot" className="block text-sm font-medium text-gray-700 mb-2">بازه زمانی</label>
            <select id="timeSlot" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
              {ALL_TIME_SLOTS.map(slot => (
                <option key={slot} value={slot} disabled={!isRecurring && bookedSlotsForDate.includes(slot)}>
                  {slot} {!isRecurring && bookedSlotsForDate.includes(slot) ? '(رزرو شده)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-2">مدت جلسه</label>
            <select 
              id="duration" 
              value={duration} 
              onChange={(e) => setDuration(parseFloat(e.target.value) as SessionDuration)} 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {SESSION_DURATIONS.map(dur => (
                <option key={dur} value={dur}>
                  {getDurationLabel(dur)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-blue-50 p-4 rounded-lg mt-4 border border-blue-200">
          <p className="text-sm text-gray-700">
            <strong>زمان رزرو:</strong> {timeSlot && formatTimeSlotWithDuration(timeSlot, duration)}
          </p>
        </div>

        <div className="flex justify-end gap-4 mt-8">
          <button onClick={onClose} className="px-6 py-2 text-base font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500">انصراف</button>

          <button onClick={handleConfirm} disabled={!purpose.trim() || !currentUser} className="px-6 py-2 text-base font-medium text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-300 disabled:cursor-not-allowed">
            {isEditMode ? 'ذخیره تغییرات' : 'تایید رزرو'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;