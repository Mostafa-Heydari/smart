import React, { useState, useCallback, useMemo, useEffect } from 'react';
import Header from './components/Header';
import RoomCard from './components/RoomCard';
import BookingModal from './components/BookingModal';
import SuggestionBox from './components/SuggestionBox';
import FilterControls from './components/FilterControls';
import NotificationToaster from './components/NotificationToaster';
import NotificationsPanel from './components/NotificationsPanel';
import TimelineView from './components/TimelineView';
import MyBookingsView from './components/MyBookingsView';
import AdminView from './components/AdminView';
import DailyScheduleModal from './components/DailyScheduleModal';
import RoomDetailView from './components/RoomDetailView';
import FeedbackModal from './components/FeedbackModal';
import ErrorBoundary from './components/ErrorBoundary';
import { useRooms } from './hooks/useRooms';
import { useAuth } from './contexts/AuthContext';
import { useFeedback } from './contexts/FeedbackContext';
import type { Room, Booking, Filters, SortOption, MainView } from './types';
import { ALL_TIME_SLOTS } from './types';
import { getTodayJalaaliDate, formatJalaaliDate } from './utils/jalaaliDate';
import { notifyBookingConfirmation, notifyBookerConfirmation } from './services/notificationService';

const getTodayDateString = () => getTodayJalaaliDate();

const App: React.FC = () => {
  const { rooms, addBooking, addRecurringBooking, editBooking, deleteBooking, updateRoom, addRoom, deleteRoom } = useRooms();
  const { currentUser, isAdmin, getCurrentUserEmail } = useAuth();
  const { showFeedback, showConfirmation } = useFeedback();
  
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [bookingToEdit, setBookingToEdit] = useState<Booking | null>(null);
  const [scheduleModalRoom, setScheduleModalRoom] = useState<Room | null>(null);
  const [detailedRoom, setDetailedRoom] = useState<Room | null>(null);

  const [preselectedTimeSlot, setPreselectedTimeSlot] = useState<string | undefined>(undefined);
  const [recommendedRoomId, setRecommendedRoomId] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({
    capacity: 0,
    equipment: [],
    showAvailableOnly: false,
    timeSlot: '',
    date: getTodayDateString(),
  });
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid');
  const [mainView, setMainView] = useState<MainView>('dashboard');

  // Notification states
  const [notification, setNotification] = useState<string | null>(null);
  const [notifiedBookingIds, setNotifiedBookingIds] = useState<Set<string>>(new Set());
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    // Safely set the initial notification permission state after the component has mounted.
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomIdFromUrl = urlParams.get('roomId');
    if (roomIdFromUrl && rooms.some(room => room.id === roomIdFromUrl)) {
      setRecommendedRoomId(roomIdFromUrl);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [rooms]);

  const handleSetView = (view: MainView) => {
    if (view === 'dashboard') {
        setDetailedRoom(null);
    }
    setMainView(view);
  };

  const handleViewRoomDetail = (room: Room) => {
    setDetailedRoom(room);
    setMainView('room-detail');
  };

  // Notification permission handler
  const handleRequestNotificationPermission = async () => {
    if (!('Notification' in window)) {
        showFeedback({ type: 'error', message: 'این مرورگر از اعلان‌ها پشتیبانی نمی‌کند.' });
        return;
    }
    if (notificationPermission === 'default') {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
        if (permission === 'granted') {
             showFeedback({ type: 'success', message: 'اعلان‌ها با موفقیت فعال شدند.' });
        } else {
             showFeedback({ type: 'error', message: 'شما اجازه ارسال اعلان‌ها را ندادید.' });
        }
    }
  };

  // Effect to check for upcoming meetings
  useEffect(() => {
    const NOTIFICATION_THRESHOLD_MS = 15 * 60 * 1000; // 15 minutes
    
    const checkUpcomingMeetings = () => {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];

        rooms.forEach(room => {
            room.bookings.forEach(booking => {
                if (booking.date === todayStr && !notifiedBookingIds.has(booking.id)) {
                    const startTimeStr = booking.timeSlot.split(' - ')[0];
                    const meetingDateTime = new Date(`${booking.date}T${startTimeStr}:00`);
                    const timeDifference = meetingDateTime.getTime() - now.getTime();
                    
                    if (timeDifference > 0 && timeDifference <= NOTIFICATION_THRESHOLD_MS) {
                        const message = `جلسه "${booking.purpose}" (توسط ${booking.bookedBy}) در اتاق "${room.name}" تا دقایقی دیگر شروع می‌شود.`;
                        
                        if (notificationPermission === 'granted') {
                            new Notification('یادآوری جلسه', {
                                body: message,
                                lang: 'fa',
                            });
                        } else {
                            setNotification(message);
                        }

                        setNotifiedBookingIds(prev => new Set(prev).add(booking.id));
                    }
                }
            });
        });
    };

    const intervalId = setInterval(checkUpcomingMeetings, 60 * 1000); // Check every minute

    return () => clearInterval(intervalId);
}, [rooms, notifiedBookingIds, notificationPermission]);

  const handleOpenModal = useCallback((room: Room) => {
    if (!currentUser) {
      showFeedback({type: 'error', message: "لطفا برای رزرو اتاق ابتدا وارد شوید."});
      return;
    }
    setBookingToEdit(null);
    setPreselectedTimeSlot(undefined);
    setSelectedRoom(room);
  }, [currentUser, showFeedback]);
  
  const handleOpenEditModal = useCallback((booking: Booking, room: Room) => {
    if (!currentUser) {
      showFeedback({type: 'error', message: "لطفا برای ویرایش ابتدا وارد شوید."});
      return;
    }
    setBookingToEdit(booking);
    setSelectedRoom(room);
  }, [currentUser, showFeedback]);

  const handleBookFromTimeline = useCallback((room: Room, timeSlot: string) => {
    if (!currentUser) {
      showFeedback({type: 'error', message: "لطفا برای رزرو اتاق ابتدا وارد شوید."});
      return;
    }
    setBookingToEdit(null);
    setPreselectedTimeSlot(timeSlot);
    setSelectedRoom(room);
  }, [currentUser, showFeedback]);

  const handleCloseModal = useCallback(() => {
    setSelectedRoom(null);
    setBookingToEdit(null);
    setPreselectedTimeSlot(undefined);
  }, []);

  const handleConfirmBooking = useCallback((details: {
    bookingId?: string;
    roomId: string;
    purpose: string;
    timeSlot: string;
    duration: number;
    isRecurring: boolean;
    date?: string;
    days?: number[];
    endDate?: string;
    participants?: any[];
  }) => {
    if (!currentUser) {
        showFeedback({ type: 'error', message: 'جلسه شما منقضی شده است. لطفا دوباره وارد شوید.' });
        return;
    }
    try {
      const room = rooms.find(r => r.id === details.roomId);
      
      if (details.bookingId) { // This is an edit
        editBooking(details.bookingId, details.roomId, { purpose: details.purpose, timeSlot: details.timeSlot, duration: details.duration, date: details.date, participants: details.participants }, currentUser, isAdmin);
        const messageDetails = `اتاق: ${room?.name} | تاریخ: ${details.date} | زمان: ${details.timeSlot} | مدت: ${details.duration} ساعت | موضوع: ${details.purpose}`;
        showFeedback({ type: 'success', message: `رزرو با موفقیت ویرایش شد!\n${messageDetails}` });
      } else if (details.isRecurring && details.days && details.endDate) { // New recurring booking
        addRecurringBooking(details.roomId, {
            purpose: details.purpose,
            timeSlot: details.timeSlot,
            duration: details.duration as any,
            days: details.days,
            endDate: details.endDate,
            bookedBy: currentUser?.name || currentUser?.email || 'Unknown',
            participants: details.participants,
        });
        const dayNames = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
        const selectedDayNames = details.days?.map(d => dayNames[d]).join(', ') || '';
        const participantsText = details.participants && details.participants.length > 0 ? `\nدعوت نامه برای: ${details.participants.map(p => p.name).join(', ')}` : '';
        const messageDetails = `اتاق: ${room?.name} | روزهای: ${selectedDayNames} | زمان: ${details.timeSlot} | مدت: ${details.duration} ساعت | موضوع: ${details.purpose} | تا: ${details.endDate}`;
        
        // مرحلهٔ اول: اطلاع رسانی به رزرو کننده
        notifyBookerConfirmation(
          currentUser?.name || currentUser?.email || 'Unknown',
          getCurrentUserEmail() || '',
          room?.name || 'Unknown Room',
          details.purpose,
          details.timeSlot,
          details.endDate,
          details.participants?.length || 0
        );
        
        // مرحلهٔ دوم: ارسال دعوت‌نامه به شرکت‌کنندگان
        if (details.participants && details.participants.length > 0) {
          notifyBookingConfirmation(
            currentUser?.name || currentUser?.email || 'Unknown',
            room?.name || 'Unknown Room',
            details.purpose,
            details.timeSlot,
            details.endDate,
            details.participants,
            getCurrentUserEmail() // Pass bookerEmail to exclude booker from notifications
          );
        }
        
        showFeedback({ type: 'success', message: `جلسات تکرارشونده با موفقیت رزرو شدند!\n${messageDetails}${participantsText}\n✅ رزرو تایید شد. دعوت‌نامه برای شرکت‌کنندگان ارسال گردید.` });
      } else if (details.date) { // New single booking
        addBooking(details.roomId, { purpose: details.purpose, timeSlot: details.timeSlot, duration: details.duration as any, date: details.date, bookedBy: currentUser?.name || currentUser?.email || 'Unknown', participants: details.participants });
        const messageDetails = `اتاق: ${room?.name} | تاریخ: ${details.date} | زمان: ${details.timeSlot} | مدت: ${details.duration} ساعت | موضوع: ${details.purpose}`;
        const participantsText = details.participants && details.participants.length > 0 ? `\nدعوت نامه برای: ${details.participants.map(p => p.name).join(', ')}` : '';
        
        // مرحلهٔ اول: اطلاع رسانی به رزرو کننده
        notifyBookerConfirmation(
          currentUser?.name || currentUser?.email || 'Unknown',
          getCurrentUserEmail() || '',
          room?.name || 'Unknown Room',
          details.purpose,
          details.timeSlot,
          details.date,
          details.participants?.length || 0
        );
        
        // مرحلهٔ دوم: ارسال دعوت‌نامه به شرکت‌کنندگان
        if (details.participants && details.participants.length > 0) {
          notifyBookingConfirmation(
            currentUser?.name || currentUser?.email || 'Unknown',
            room?.name || 'Unknown Room',
            details.purpose,
            details.timeSlot,
            details.date,
            details.participants,
            getCurrentUserEmail() // Pass bookerEmail to exclude booker from notifications
          );
        }
        
        const emailStatus = details.participants && details.participants.length > 0 ? '\n✅ رزرو تایید شد. دعوت‌نامه برای شرکت‌کنندگان ارسال گردید.' : '\n✅ رزرو تایید شد.';
        showFeedback({ type: 'success', message: `اتاق با موفقیت رزرو شد!\n${messageDetails}${participantsText}${emailStatus}` });
      }
      handleCloseModal();
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      showFeedback({ type: 'error', message: `خطا در عملیات: ${errorMessage}` });
    }
  }, [addBooking, addRecurringBooking, editBooking, handleCloseModal, currentUser, isAdmin, showFeedback, rooms]);
  
  const handleQuickBook = useCallback((roomId: string) => {
    if (!currentUser) {
      showFeedback({type: 'error', message: "لطفا برای رزرو اتاق ابتدا وارد شوید."});
      return;
    }
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;
    const bookedSlots = room.bookings.filter(b => b.date === filters.date).map(b => b.timeSlot);
    const earliestTimeSlot = ALL_TIME_SLOTS.find(slot => !bookedSlots.includes(slot));
    
    if (earliestTimeSlot) {
      addBooking(roomId, { purpose: 'رزرو سریع', timeSlot: earliestTimeSlot, date: filters.date, bookedBy: currentUser.name || currentUser.email || 'Unknown' });
    } else {
      showFeedback({type: 'error', message: 'متاسفانه هیچ بازه زمانی خالی در این روز وجود ندارد.'});
    }
  }, [addBooking, rooms, filters.date, currentUser, showFeedback]);

  const handleDeleteBooking = useCallback(async (bookingId: string) => {
    if (!currentUser) {
        showFeedback({ type: 'error', message: 'برای حذف رزرو باید وارد شده باشید.' });
        return;
    }
    
    const confirmed = await showConfirmation({
      title: 'تایید حذف جلسه',
      message: 'آیا از حذف این جلسه اطمینان دارید؟ این عمل غیرقابل بازگشت است.',
      confirmText: 'بله، حذف کن',
    });

    if (confirmed) {
        try {
            deleteBooking(bookingId, currentUser, isAdmin);
            showFeedback({ type: 'success', message: 'جلسه با موفقیت حذف شد.' });
        } catch (error: any) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            showFeedback({ type: 'error', message: `خطا در حذف: ${errorMessage}` });
        }
    }
  }, [deleteBooking, currentUser, isAdmin, showFeedback, showConfirmation]);

  const handleSuggestion = useCallback((roomId: string | null) => {
    setRecommendedRoomId(roomId);
  }, []);
  
  const renderMainView = () => {
    switch(mainView) {
      case 'room-detail':
        return detailedRoom ? (
            <RoomDetailView 
                room={detailedRoom} 
                onBack={() => handleSetView('dashboard')}
                onBookNow={handleOpenModal}
            />
        ) : null;
      case 'admin-panel':
        return isAdmin ? (
          <AdminView 
            rooms={rooms}
            onEditBooking={handleOpenEditModal}
            onDeleteBooking={handleDeleteBooking}
            onUpdateRoom={(room) => updateRoom(room.id, room)}
            onAddRoom={addRoom}
            onDeleteRoom={deleteRoom}
            onBack={() => handleSetView('dashboard')}
          />
        ) : (
          <div className="text-center py-16 px-6 bg-white rounded-xl shadow-lg border border-gray-200">
            <h3 className="text-xl font-semibold text-red-700">دسترسی غیرمجاز</h3>
            <p className="text-gray-500 mt-2">شما برای مشاهده این صفحه دسترسی لازم را ندارید.</p>
          </div>
        );
      case 'my-bookings':
        return (
          <MyBookingsView 
            rooms={rooms}
            onEditBooking={handleOpenEditModal}
            onDeleteBooking={handleDeleteBooking}
          />
        );
      case 'dashboard':
      default:
        return (
          <>
            <SuggestionBox rooms={rooms} onSuggestion={handleSuggestion} />
            <FilterControls 
              filters={filters} 
              onFilterChange={setFilters}
              sortBy={sortBy}
              onSortChange={setSortBy}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
            />
            
            {displayedRooms.length > 0 ? (
              viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {displayedRooms.map(room => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      onBook={handleOpenModal}
                      onQuickBook={handleQuickBook}
                      onDeleteBooking={handleDeleteBooking}
                      onEditBooking={handleOpenEditModal}
                      onViewSchedule={setScheduleModalRoom}
                      onViewDetails={handleViewRoomDetail}
                      isRecommended={room.id === recommendedRoomId}
                      selectedDate={filters.date}
                    />
                  ))}
                </div>
              ) : (
                 <TimelineView 
                    rooms={displayedRooms}
                    selectedDate={filters.date}
                    onBook={handleBookFromTimeline}
                    onDeleteBooking={handleDeleteBooking}
                    onEditBooking={handleOpenEditModal}
                 />
              )
            ) : (
              <div className="text-center py-16 px-6 bg-white rounded-xl shadow-lg border border-gray-200">
                <h3 className="text-xl font-semibold text-gray-700">اتاقی با فیلترهای انتخابی یافت نشد.</h3>
                <p className="text-gray-500 mt-2">لطفا فیلترها را تغییر دهید یا حذف کنید و دوباره تلاش کنید.</p>
              </div>
            )}
          </>
        );
    }
  };

  const displayedRooms = useMemo(() => {
    const filtered = rooms.filter(room => {
      const bookingsForDate = room.bookings.filter(b => b.date === filters.date);

      if (filters.showAvailableOnly && bookingsForDate.length > 0) {
        return false;
      }
      if (filters.capacity > 0 && room.capacity < filters.capacity) {
        return false;
      }
      if (filters.timeSlot && bookingsForDate.some(b => b.timeSlot === filters.timeSlot)) {
        return false;
      }
      if (filters.equipment.length > 0) {
        const roomEquipmentNames = room.equipment.map(e => e.name);
        if (!filters.equipment.every(eq => roomEquipmentNames.includes(eq))) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...filtered];
    switch (sortBy) {
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name, 'fa'));
        break;
      case 'capacity-asc':
        sorted.sort((a, b) => a.capacity - b.capacity);
        break;
      case 'capacity-desc':
        sorted.sort((a, b) => b.capacity - a.capacity);
        break;
      case 'availability':
        sorted.sort((a, b) => {
            const aBookings = a.bookings.filter(bk => bk.date === filters.date).length;
            const bBookings = b.bookings.filter(bk => bk.date === filters.date).length;
            return aBookings - bBookings;
        });
        break;
      case 'next-available':
         sorted.sort((a, b) => {
            const getNextAvailableSlotIndex = (room: Room) => {
                const bookedSlots = room.bookings.filter(bk => bk.date === filters.date).map(bk => bk.timeSlot);
                const nextSlot = ALL_TIME_SLOTS.find(slot => !bookedSlots.includes(slot));
                return nextSlot ? ALL_TIME_SLOTS.indexOf(nextSlot) : ALL_TIME_SLOTS.length;
            };
            return getNextAvailableSlotIndex(a) - getNextAvailableSlotIndex(b);
        });
        break;
      default:
        break;
    }
    
    return sorted;
  }, [rooms, filters, sortBy]);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Header 
        onEnableNotifications={handleRequestNotificationPermission}
        notificationPermission={notificationPermission}
        onSetView={handleSetView}
        currentView={mainView}
      />
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        {renderMainView()}
      </main>
      
      {selectedRoom && (
        <BookingModal
            room={selectedRoom}
            allRooms={rooms}
            bookingToEdit={bookingToEdit}
            onClose={handleCloseModal}
            onConfirm={handleConfirmBooking}
            initialDate={filters.date}
            initialTimeSlot={preselectedTimeSlot}
        />
      )}

      {scheduleModalRoom && (
        <DailyScheduleModal
          room={scheduleModalRoom}
          date={filters.date}
          onClose={() => setScheduleModalRoom(null)}
        />
      )}
      
      <FeedbackModal />

      <NotificationToaster message={notification} onClose={() => setNotification(null)} />
    </div>
  );
};

export default function AppWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}