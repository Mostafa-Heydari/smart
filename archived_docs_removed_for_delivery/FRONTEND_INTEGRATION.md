# Frontend Integration Guide

This guide explains how to integrate the React frontend with the Express backend API.

---

## Environment Setup

Create a `.env.local` file in the project root:

```env
VITE_API_URL=http://localhost:5000/api
VITE_API_TIMEOUT=30000
```

Update `vite.config.ts` to use environment variables:

```typescript
export default defineConfig({
  define: {
    __API_URL__: JSON.stringify(process.env.VITE_API_URL || 'http://localhost:5000/api'),
  },
});
```

---

## API Service Layer

Create `src/services/apiService.ts`:

```typescript
interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: any;
  headers?: Record<string, string>;
  timeout?: number;
}

class ApiService {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = import.meta.env.VITE_API_URL || 'http://localhost:5000/api') {
    this.baseUrl = baseUrl;
    this.timeout = parseInt(import.meta.env.VITE_API_TIMEOUT || '30000');
  }

  private getAuthToken(): string | null {
    return localStorage.getItem('token');
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  // Auth endpoints
  async register(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    department?: string;
  }) {
    return this.makeRequest<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: data,
    });
  }

  async login(email: string, password: string) {
    return this.makeRequest<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  }

  async logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  // User endpoints
  async getProfile() {
    return this.makeRequest<any>('/users/profile', { method: 'GET' });
  }

  async updateProfile(data: { name?: string; phone?: string; department?: string }) {
    return this.makeRequest<any>('/users/profile', {
      method: 'PUT',
      body: data,
    });
  }

  // Room endpoints
  async getRooms() {
    return this.makeRequest<any[]>('/rooms', { method: 'GET' });
  }

  async getRoom(id: string) {
    return this.makeRequest<any>(`/rooms/${id}`, { method: 'GET' });
  }

  async createRoom(data: any) {
    return this.makeRequest<any>('/rooms', { method: 'POST', body: data });
  }

  async updateRoom(id: string, data: any) {
    return this.makeRequest<any>(`/rooms/${id}`, { method: 'PUT', body: data });
  }

  async deleteRoom(id: string) {
    return this.makeRequest<any>(`/rooms/${id}`, { method: 'DELETE' });
  }

  // Booking endpoints
  async getBookings() {
    return this.makeRequest<any[]>('/bookings', { method: 'GET' });
  }

  async checkAvailability(roomId: string, startDate: string, endDate: string) {
    return this.makeRequest<{ isAvailable: boolean; conflicts: number }>(
      `/bookings/availability/${roomId}?startDate=${startDate}&endDate=${endDate}`,
      { method: 'GET' }
    );
  }

  async createBooking(data: any) {
    return this.makeRequest<any>('/bookings', { method: 'POST', body: data });
  }

  async updateBooking(id: string, data: any) {
    return this.makeRequest<any>(`/bookings/${id}`, { method: 'PUT', body: data });
  }

  async cancelBooking(id: string) {
    return this.makeRequest<any>(`/bookings/${id}`, { method: 'DELETE' });
  }

  // Equipment endpoints
  async getEquipment(roomId: string) {
    return this.makeRequest<any[]>(`/equipment/room/${roomId}`, { method: 'GET' });
  }

  async addEquipment(data: any) {
    return this.makeRequest<any>('/equipment', { method: 'POST', body: data });
  }

  // Holiday endpoints
  async getHolidays(startDate?: string, endDate?: string) {
    let url = '/holidays';
    if (startDate && endDate) {
      url += `?startDate=${startDate}&endDate=${endDate}`;
    }
    return this.makeRequest<any[]>(url, { method: 'GET' });
  }
}

export default new ApiService();
```

---

## Authentication Context Update

Update `src/contexts/AuthContext.tsx`:

```typescript
import React, { createContext, useState, useEffect } from 'react';
import apiService from '../services/apiService';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'user';
  department?: string;
  phone?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  updateProfile: (data: any) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load user from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }

    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiService.login(email, password);
      
      setToken(response.token);
      setUser(response.user);
      
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: any) => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiService.register(data);
      
      setToken(response.token);
      setUser(response.user);
      
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    apiService.logout();
  };

  const updateProfile = async (data: any) => {
    try {
      const updated = await apiService.updateProfile(data);
      setUser(updated);
      localStorage.setItem('user', JSON.stringify(updated));
    } catch (err) {
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, error, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
```

---

## Update useRooms Hook

Update `src/hooks/useRooms.ts` to use API:

```typescript
import { useState, useEffect } from 'react';
import apiService from '../services/apiService';

export interface Room {
  id: string;
  name: string;
  location: string;
  capacity: number;
  amenities: string[];
  hourly_rate: number;
  equipment?: any[];
  is_active: boolean;
  created_at: string;
}

export function useRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiService.getRooms();
      setRooms(data);
    } catch (err: any) {
      setError(err.message);
      console.error('Failed to fetch rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  const createRoom = async (roomData: any) => {
    try {
      const newRoom = await apiService.createRoom(roomData);
      setRooms([...rooms, newRoom.room]);
      return newRoom.room;
    } catch (err) {
      throw err;
    }
  };

  const updateRoom = async (id: string, roomData: any) => {
    try {
      const updated = await apiService.updateRoom(id, roomData);
      setRooms(rooms.map(r => r.id === id ? updated.room : r));
      return updated.room;
    } catch (err) {
      throw err;
    }
  };

  const deleteRoom = async (id: string) => {
    try {
      await apiService.deleteRoom(id);
      setRooms(rooms.filter(r => r.id !== id));
    } catch (err) {
      throw err;
    }
  };

  return {
    rooms,
    loading,
    error,
    fetchRooms,
    createRoom,
    updateRoom,
    deleteRoom,
  };
}
```

---

## Update App.tsx

Update `src/App.tsx` to use API services:

```typescript
import React, { useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { FeedbackProvider } from './contexts/FeedbackContext';
import { useRooms } from './hooks/useRooms';
import Header from './components/Header';
import RoomCard from './components/RoomCard';
import FilterControls from './components/FilterControls';
// ... other imports

function AppContent() {
  const { user, loading: authLoading } = useAuth();
  const { rooms, loading: roomsLoading, error, fetchRooms } = useRooms();
  const [view, setView] = React.useState<'rooms' | 'bookings' | 'admin'>('rooms');

  useEffect(() => {
    fetchRooms();
  }, []);

  if (authLoading || roomsLoading) {
    return <div className="p-4 text-center">Loading...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-600">Error: {error}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header currentView={view} onViewChange={setView} />
      {/* ... rest of component */}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <FeedbackProvider>
        <AppContent />
      </FeedbackProvider>
    </AuthProvider>
  );
}
```

---

## CORS Setup

Ensure backend `.env` has:
```
FRONTEND_URL=http://localhost:3000
```

And frontend requests match the API URL in `.env.local`:
```
VITE_API_URL=http://localhost:5000/api
```

---

## Error Handling

Add global error handling in App.tsx:

```typescript
const [globalError, setGlobalError] = React.useState<string | null>(null);

useEffect(() => {
  const handleError = (event: ErrorEvent) => {
    if (event.message.includes('Failed to fetch')) {
      setGlobalError('Cannot connect to server. Please check if backend is running.');
    }
  };

  window.addEventListener('error', handleError);
  return () => window.removeEventListener('error', handleError);
}, []);
```

---

## Testing Endpoints

Use Thunder Client or Postman to test:

1. **Register**: POST `/api/auth/register`
   - Get token from response
   
2. **Get Rooms**: GET `/api/rooms`
   - No auth required
   
3. **Create Booking**: POST `/api/bookings`
   - Requires auth header: `Authorization: Bearer {token}`

---

## Deployment

### Frontend
```bash
npm run build
# Deploy dist/ folder
```

### Backend
```bash
# Setup database
npm run migrate

# Start server
npm start
```

### Environment Variables
Update `.env.local`:
```
VITE_API_URL=https://api.yourdomain.com/api
```

Update backend `.env`:
```
FRONTEND_URL=https://yourdomain.com
DATABASE_URL=your_production_db_url
JWT_SECRET=your_production_secret
```

---

## Troubleshooting

### CORS Error
- Check FRONTEND_URL in backend `.env`
- Ensure backend has Access-Control-Allow-Origin header
- Clear browser cache

### 401 Unauthorized
- Token expired - login again
- Token not being sent - check localStorage
- Wrong Authorization header format

### 500 Server Error
- Check backend logs
- Verify database connection
- Check environment variables
- Verify API response format matches expected types
