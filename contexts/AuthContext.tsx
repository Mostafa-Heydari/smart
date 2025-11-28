import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';

const TOKEN_STORAGE_KEY = 'meetingAppToken';
const USER_STORAGE_KEY = 'meetingAppUser';
const API_URL = 'http://localhost:5000';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
}

interface AuthContextType {
  currentUser: UserProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string, phone?: string, department?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  getCurrentUserEmail: () => string | null;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize from localStorage on mount
  useEffect(() => {
    console.log('🔄 AuthProvider: Initializing auth state from localStorage...');
    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      const userStr = localStorage.getItem(USER_STORAGE_KEY);

      if (token && userStr) {
        try {
          const user = JSON.parse(userStr) as UserProfile;
          console.log('✅ AuthProvider: Found stored user:', user.email);
          setCurrentUser(user);
        } catch (e) {
          console.error('❌ Failed to parse stored user:', e);
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          localStorage.removeItem(USER_STORAGE_KEY);
        }
      } else {
        console.log('ℹ️  AuthProvider: No stored token/user found');
      }
    } catch (error) {
      console.error('❌ Error initializing auth:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getToken = (): string | null => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  };

  const setToken = (token: string): void => {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch (error) {
      console.error('Failed to save token:', error);
    }
  };

  const saveUser = (user: UserProfile): void => {
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      setCurrentUser(user);
    } catch (error) {
      console.error('Failed to save user:', error);
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      console.log('🔐 Attempting login for email:', email);
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Login failed:', errorData);
        return {
          success: false,
          error: errorData.error || 'ورود ناموفق بود',
        };
      }

      const data = await response.json();
      console.log('✅ Login successful:', data);

      // Save token
      setToken(data.data.token);

      // Save user profile
      const user: UserProfile = {
        id: data.data.user.id,
        name: data.data.user.name,
        email: data.data.user.email,
        role: data.data.user.role,
        department: data.data.user.department,
      };
      saveUser(user);

      return { success: true };
    } catch (error) {
      console.error('❌ Login error:', error);
      return {
        success: false,
        error: 'خطا در ارتباط با سرور',
      };
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    phone?: string,
    department?: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      console.log('📝 Attempting registration for:', email);
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone, department }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Registration failed:', errorData);
        return {
          success: false,
          error: errorData.error || 'ثبت‌نام ناموفق بود',
        };
      }

      const data = await response.json();
      console.log('✅ Registration successful:', data);

      // Save token
      setToken(data.data.token);

      // Save user profile
      const user: UserProfile = {
        id: data.data.user.id,
        name: data.data.user.name,
        email: data.data.user.email,
        role: data.data.user.role,
        department: data.data.user.department,
      };
      saveUser(user);

      return { success: true };
    } catch (error) {
      console.error('❌ Registration error:', error);
      return {
        success: false,
        error: 'خطا در ارتباط با سرور',
      };
    }
  };

  const logout = (): void => {
    console.log('🚪 Logging out...');
    setCurrentUser(null);
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear auth storage:', error);
    }
  };

  const getCurrentUserEmail = (): string | null => {
    return currentUser?.email || null;
  };

  const updatePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const token = getToken();
      if (!token) {
        return { success: false, error: 'توکن یافت نشد' };
      }

      const response = await fetch(`${API_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return {
          success: false,
          error: errorData.error || 'خطا در تغییر رمز عبور',
        };
      }

      return { success: true };
    } catch (error) {
      console.error('Error updating password:', error);
      return {
        success: false,
        error: 'خطا در ارتباط با سرور',
      };
    }
  };

  const resetPassword = async (email: string): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
      console.log('🔐 Requesting password reset for:', email);
      const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return {
          success: false,
          error: errorData.error || 'خطا در درخواست بازیابی رمز عبور',
        };
      }

      const data = await response.json();
      return {
        success: true,
        message: data.message || 'لطفاً ایمیل خود را بررسی کنید',
      };
    } catch (error) {
      console.error('❌ Reset password error:', error);
      return {
        success: false,
        error: 'خطا در ارتباط با سرور',
      };
    }
  };

  const refreshUserProfile = async (): Promise<void> => {
    try {
      const token = getToken();
      if (!token || !currentUser) return;

      const response = await fetch(`${API_URL}/api/users/${currentUser.id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        saveUser(data.data);
      }
    } catch (error) {
      console.error('Error refreshing user profile:', error);
    }
  };

  const isAdmin = currentUser?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isAdmin,
        isLoading,
        login,
        register,
        logout,
        getCurrentUserEmail,
        updatePassword,
        resetPassword,
        refreshUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};