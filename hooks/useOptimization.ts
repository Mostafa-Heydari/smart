/**
 * useRoomSearch Hook - Optimized search with useMemo and useCallback
 * Handles filtering and sorting with memoization
 */

import { useMemo, useCallback } from 'react';
import type { Room, Filters, EquipmentName } from '../types';

export function useRoomSearch(rooms: Room[], filters: Filters, sortOption: string) {
  return useMemo(() => {
    let filtered = rooms.filter(room => {
      // Filter by capacity
      if (filters.capacity > 0 && room.capacity < filters.capacity) return false;

      // Filter by equipment
      if (filters.equipment && filters.equipment.length > 0) {
        const hasAllEquipment = filters.equipment.every(eq =>
          room.equipment?.includes(eq as any)
        );
        if (!hasAllEquipment) return false;
      }

      // Filter by available only
      if (filters.showAvailableOnly) {
        const hasBookingOnDate = room.bookings.some(
          b => b.date === filters.date && b.timeSlot === filters.timeSlot
        );
        if (hasBookingOnDate) return false;
      }

      return true;
    });

    // Sort
    if (sortOption === 'name-asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    } else if (sortOption === 'name-desc') {
      filtered.sort((a, b) => b.name.localeCompare(a.name, 'fa'));
    } else if (sortOption === 'capacity-asc') {
      filtered.sort((a, b) => a.capacity - b.capacity);
    } else if (sortOption === 'capacity-desc') {
      filtered.sort((a, b) => b.capacity - a.capacity);
    } else if (sortOption === 'availability') {
      filtered.sort((a, b) => {
        const availableA = a.bookings.length;
        const availableB = b.bookings.length;
        return availableA - availableB;
      });
    } else if (sortOption === 'next-available') {
      filtered.sort((a, b) => {
        const bookingA = a.bookings.find(b => b.date >= filters.date);
        const bookingB = b.bookings.find(b => b.date >= filters.date);
        if (!bookingA) return -1;
        if (!bookingB) return 1;
        return bookingA.date.localeCompare(bookingB.date);
      });
    }

    return filtered;
  }, [rooms, filters, sortOption]);
}

/**
 * useBookingSearch Hook - Optimized booking search
 */
export function useBookingSearch(
  rooms: Room[],
  dateFilter: string,
  searchTerm: string
) {
  return useMemo(() => {
    const bookings: any[] = [];

    rooms.forEach(room => {
      room.bookings.forEach(booking => {
        // Filter by date
        if (dateFilter && booking.date !== dateFilter) return;

        // Filter by search term
        if (searchTerm) {
          const term = searchTerm.toLowerCase();
          const matchesAny =
            booking.purpose.toLowerCase().includes(term) ||
            booking.bookedBy.toLowerCase().includes(term) ||
            room.name.toLowerCase().includes(term);
          if (!matchesAny) return;
        }

        bookings.push({
          ...booking,
          roomName: room.name,
          roomId: room.id,
        });
      });
    });

    return bookings.sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [rooms, dateFilter, searchTerm]);
}

/**
 * useDebounce Hook - Debounce value changes
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * useLocalStorage Hook - Persistent state with localStorage
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = React.useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Error reading from localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const setValue = useCallback((value: T) => {
    try {
      setStoredValue(value);
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error writing to localStorage key "${key}":`, error);
    }
  }, [key]);

  return [storedValue, setValue];
}

/**
 * useAsync Hook - Handle async operations
 */
interface UseAsyncState<T> {
  status: 'idle' | 'pending' | 'success' | 'error';
  data: T | null;
  error: Error | null;
}

export function useAsync<T>(
  asyncFunction: () => Promise<T>,
  immediate = true
): UseAsyncState<T> {
  const [state, setState] = React.useState<UseAsyncState<T>>({
    status: 'idle',
    data: null,
    error: null,
  });

  React.useEffect(() => {
    if (!immediate) return;

    let mounted = true;

    const execute = async () => {
      setState({ status: 'pending', data: null, error: null });
      try {
        const response = await asyncFunction();
        if (mounted) {
          setState({ status: 'success', data: response, error: null });
        }
      } catch (error) {
        if (mounted) {
          setState({ status: 'error', data: null, error: error as Error });
        }
      }
    };

    execute();

    return () => {
      mounted = false;
    };
  }, [asyncFunction, immediate]);

  return state;
}

import React from 'react';

/**
 * useMeasure Hook - Measure element dimensions
 */
export function useMeasure(ref: React.RefObject<HTMLElement>) {
  const [bounds, setBounds] = React.useState({
    width: 0,
    height: 0,
  });

  React.useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setBounds({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [ref]);

  return bounds;
}

/**
 * useIntersection Hook - Detect when element enters viewport
 */
export function useIntersection(ref: React.RefObject<HTMLElement>, options = {}) {
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    }, { threshold: 0.1, ...options });

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [ref, options]);

  return isVisible;
}
