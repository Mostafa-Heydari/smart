import { useState, useCallback, useEffect } from 'react';
import type { Room, Booking } from '../types';

const API_BASE = 'http://localhost:5000/api';

export const useRooms = () => {
  const [rooms, setRoomsState] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  // API سے rooms fetch کریں
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/rooms`);
        const data = await response.json();
        
        if (data.success) {
          setRoomsState(data.data);
          console.log('✅ Rooms loaded:', data.data.length);
        }
      } catch (err) {
        console.error('❌ API خرابی:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, []);

  // Slot دستیاب ہے
  const isSlotAvailable = useCallback((roomId: string, date: string, timeSlot: string, excludeBookingId?: string): boolean => {
    const room = rooms.find(r => r.id === roomId);
    if (!room) return false;
    
    return !room.bookings.some(b => 
      b.date === date && 
      b.timeSlot === timeSlot &&
      (!excludeBookingId || b.id !== excludeBookingId)
    );
  }, [rooms]);

  // نیا booking
  const addBooking = useCallback((roomId: string, booking: Omit<Booking, 'id'>) => {
    if (!isSlotAvailable(roomId, booking.date, booking.timeSlot)) {
      throw new Error('یہ وقت رزرو ہے');
    }

    const newBooking: Booking = { ...booking, id: `book-${Date.now()}` };
    const updatedRooms = rooms.map(room => {
      if (room.id === roomId) {
        return { 
          ...room, 
          bookings: [...room.bookings, newBooking].sort((a, b) => 
            new Date(`${a.date}T${a.timeSlot}`).getTime() - new Date(`${b.date}T${b.timeSlot}`).getTime()
          )
        };
      }
      return room;
    });
    
    setRoomsState(updatedRooms);

    // API میں save کریں
    fetch(`${API_BASE}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, booking, bookedBy: booking.bookedBy })
    }).catch(err => console.error('API fail:', err));
  }, [rooms, isSlotAvailable]);

  // Booking edit کریں
  const editBooking = useCallback((bookingId: string, roomId: string, updates: Partial<Omit<Booking, 'id' | 'bookedBy'>>, user: string, isAdmin: boolean) => {
    let bookingToEdit: Booking | undefined;
    let originalRoom: Room | undefined;

    for (const room of rooms) {
      const booking = room.bookings.find(b => b.id === bookingId);
      if (booking) {
        bookingToEdit = booking;
        originalRoom = room;
        break;
      }
    }

    if (!bookingToEdit || !originalRoom) {
      throw new Error('Booking نہیں');
    }

    const newDate = updates.date ?? bookingToEdit.date;
    const newTimeSlot = updates.timeSlot ?? bookingToEdit.timeSlot;

    if (!isSlotAvailable(roomId, newDate, newTimeSlot, bookingId)) {
      throw new Error('وقت رزرو ہے');
    }

    const updatedRooms = rooms.map(room => {
      let updatedBookings = room.bookings;

      if (room.id === originalRoom.id && room.id !== roomId) {
        updatedBookings = updatedBookings.filter(b => b.id !== bookingId);
      }

      if (room.id === roomId) {
        const bookingIndex = updatedBookings.findIndex(b => b.id === bookingId);
        const updatedBooking = { ...bookingToEdit, ...updates, date: newDate, timeSlot: newTimeSlot };
        
        if (bookingIndex > -1) {
          updatedBookings[bookingIndex] = updatedBooking;
        } else {
          updatedBookings.push(updatedBooking);
        }
      }

      return { ...room, bookings: updatedBookings.sort((a, b) => 
        new Date(`${a.date}T${a.timeSlot}`).getTime() - new Date(`${b.date}T${b.timeSlot}`).getTime()
      )};
    });

    setRoomsState(updatedRooms);

    fetch(`${API_BASE}/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, updates })
    }).catch(err => console.error('API fail:', err));
  }, [rooms, isSlotAvailable]);

  // Booking delete
  const deleteBooking = useCallback((bookingId: string, user: string, isAdmin: boolean) => {
    let bookingFound = false;
    let canDelete = false;
    let roomIdForDelete = '';

    const newRooms = rooms.map(room => {
      const bookingToDelete = room.bookings.find(b => b.id === bookingId);
      if (bookingToDelete) {
        bookingFound = true;
        roomIdForDelete = room.id;
        if (bookingToDelete.bookedBy === user || isAdmin) {
          canDelete = true;
          return { ...room, bookings: room.bookings.filter(b => b.id !== bookingId) };
        }
      }
      return room;
    });

    if (!bookingFound) throw new Error('نہیں ملی');
    if (!canDelete) throw new Error('حذف کی اجازت نہیں');

    setRoomsState(newRooms);

    fetch(`${API_BASE}/bookings/${bookingId}?roomId=${roomIdForDelete}`, {
      method: 'DELETE'
    }).catch(err => console.error('API fail:', err));
  }, [rooms]);

  // دستیاب slots
  const getAvailableSlots = useCallback((roomId: string, date: string): string[] => {
    const room = rooms.find(r => r.id === roomId);
    if (!room) return [];
    
    const ALL_SLOTS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
    return ALL_SLOTS.filter(slot => !room.bookings.some(b => b.date === date && b.timeSlot === slot));
  }, [rooms]);

  // Recurring booking
  const addRecurringBooking = useCallback((roomId: string, details: any) => {
    console.warn('⚠️ Recurring booking فی الوقت دستیاب نہیں');
    throw new Error('Recurring booking تیار نہیں');
  }, []);

  return {
    rooms,
    loading,
    addBooking,
    editBooking,
    deleteBooking,
    addRecurringBooking,
    isSlotAvailable,
    getAvailableSlots,
  };
};
