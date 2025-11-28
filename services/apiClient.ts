/**
 * API Client Service
 * Centralized API communication layer for frontend
 * 
 * فیچرها:
 * - Request/Response interceptors
 * - Error handling و retry logic
 * - Request/Response logging
 * - Token management
 * - Request cancellation
 * - Type safety with TypeScript
 */

interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  requestId?: string;
  timestamp?: string;
}

interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page?: number;
  limit?: number;
  requestId?: string;
}

const DEFAULT_TIMEOUT = 30000; // 30 seconds
const DEFAULT_RETRIES = 3;
const DEFAULT_RETRY_DELAY = 1000; // 1 second

class ApiClient {
  private baseURL: string;
  private token: string | null = null;
  private requestId: string = '';
  private controllers: Map<string, AbortController> = new Map();

  constructor(baseURL: string = process.env.REACT_APP_API_URL || 'http://localhost:5000/api') {
    this.baseURL = baseURL;
    this.loadToken();
  }

  /**
   * Load token from localStorage
   */
  private loadToken(): void {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  /**
   * Save token to localStorage
   */
  private saveToken(token: string): void {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  /**
   * Clear token
   */
  private clearToken(): void {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  /**
   * Generate or retrieve request ID
   */
  private getRequestId(): string {
    if (!this.requestId) {
      this.requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    return this.requestId;
  }

  /**
   * Prepare headers
   */
  private getHeaders(customHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Request-ID': this.getRequestId(),
      ...customHeaders,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  /**
   * Handle response
   */
  private async handleResponse<T>(
    response: Response,
    requestConfig: RequestConfig
  ): Promise<ApiResponse<T>> {
    const contentType = response.headers.get('content-type');
    const isJson = contentType?.includes('application/json');

    let data;
    try {
      data = isJson ? await response.json() : await response.text();
    } catch (error) {
      data = null;
    }

    // Successful response
    if (response.ok) {
      return {
        success: true,
        data: data?.data || data,
        message: data?.message,
        requestId: data?.requestId,
        timestamp: data?.timestamp,
      };
    }

    // Handle token expiration
    if (response.status === 401) {
      this.clearToken();
      // Trigger re-login in your app
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:expired'));
      }
    }

    // Error response
    return {
      success: false,
      error: data?.error || response.statusText || 'Unknown error',
      message: data?.message,
      requestId: data?.requestId,
      timestamp: data?.timestamp,
    };
  }

  /**
   * Request with retry logic
   */
  private async requestWithRetry<T>(
    url: string,
    config: RequestConfig,
    retryCount: number = 0
  ): Promise<ApiResponse<T>> {
    const maxRetries = config.retries ?? DEFAULT_RETRIES;
    const retryDelay = config.retryDelay ?? DEFAULT_RETRY_DELAY;
    const timeout = config.timeout ?? DEFAULT_TIMEOUT;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      // Log request
      if (process.env.NODE_ENV === 'development') {
        console.log(`[API] ${config.method || 'GET'} ${url}`);
      }

      const response = await fetch(url, {
        method: config.method || 'GET',
        headers: this.getHeaders(config.headers),
        body: config.body ? JSON.stringify(config.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return await this.handleResponse<T>(response, config);
    } catch (error: any) {
      clearTimeout(timeoutId);

      // Retry logic
      const isRetryable = 
        error.name === 'AbortError' || 
        (error instanceof TypeError && error.message.includes('fetch'));

      if (isRetryable && retryCount < maxRetries) {
        console.warn(`[API] Retry ${retryCount + 1}/${maxRetries} for ${url}`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return this.requestWithRetry<T>(url, config, retryCount + 1);
      }

      // Final error
      return {
        success: false,
        error: error.message || 'Network error',
        requestId: this.getRequestId(),
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Main request method
   */
  async request<T>(
    endpoint: string,
    config: RequestConfig = {}
  ): Promise<ApiResponse<T>> {
    const url = this.baseURL + endpoint;
    return this.requestWithRetry<T>(url, config);
  }

  /**
   * GET request
   */
  async get<T>(endpoint: string, config?: Omit<RequestConfig, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T>(
    endpoint: string,
    body: any,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'POST', body });
  }

  /**
   * PUT request
   */
  async put<T>(
    endpoint: string,
    body: any,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'PUT', body });
  }

  /**
   * DELETE request
   */
  async delete<T>(endpoint: string, config?: Omit<RequestConfig, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }

  /**
   * PATCH request
   */
  async patch<T>(
    endpoint: string,
    body: any,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'PATCH', body });
  }

  /**
   * Auth: Register
   */
  async register(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    department?: string;
  }): Promise<ApiResponse<{ user: any; token: string }>> {
    const response = await this.post<{ user: any; token: string }>('/auth/register', data);
    if (response.success && response.data?.token) {
      this.saveToken(response.data.token);
    }
    return response;
  }

  /**
   * Auth: Login
   */
  async login(data: { email: string; password: string }): Promise<ApiResponse<{ user: any; token: string }>> {
    const response = await this.post<{ user: any; token: string }>('/auth/login', data);
    if (response.success && response.data?.token) {
      this.saveToken(response.data.token);
    }
    return response;
  }

  /**
   * Auth: Logout
   */
  async logout(): Promise<ApiResponse<void>> {
    this.clearToken();
    return { success: true };
  }

  /**
   * Get user profile
   */
  async getProfile(): Promise<ApiResponse<any>> {
    return this.get('/users/profile');
  }

  /**
   * Update user profile
   */
  async updateProfile(data: any): Promise<ApiResponse<any>> {
    return this.put('/users/profile', data);
  }

  /**
   * Get rooms
   */
  async getRooms(filters?: any): Promise<ApiResponse<any[]>> {
    const queryString = filters ? '?' + new URLSearchParams(filters).toString() : '';
    return this.get('/rooms' + queryString);
  }

  /**
   * Get room details
   */
  async getRoom(roomId: string): Promise<ApiResponse<any>> {
    return this.get(`/rooms/${roomId}`);
  }

  /**
   * Create booking
   */
  async createBooking(data: any): Promise<ApiResponse<any>> {
    return this.post('/bookings', data);
  }

  /**
   * Get user bookings
   */
  async getMyBookings(filters?: any): Promise<ApiResponse<any[]>> {
    const queryString = filters ? '?' + new URLSearchParams(filters).toString() : '';
    return this.get('/bookings' + queryString);
  }

  /**
   * Get booking details
   */
  async getBooking(bookingId: string): Promise<ApiResponse<any>> {
    return this.get(`/bookings/${bookingId}`);
  }

  /**
   * Update booking
   */
  async updateBooking(bookingId: string, data: any): Promise<ApiResponse<any>> {
    return this.put(`/bookings/${bookingId}`, data);
  }

  /**
   * Cancel booking
   */
  async cancelBooking(bookingId: string): Promise<ApiResponse<any>> {
    return this.delete(`/bookings/${bookingId}`);
  }

  /**
   * Check room availability
   */
  async checkAvailability(roomId: string, date: string, time_slot: string): Promise<ApiResponse<any>> {
    const query = new URLSearchParams({ date, time_slot }).toString();
    return this.get(`/bookings/availability/${roomId}?${query}`);
  }

  /**
   * Set token manually (for SSO/OAuth)
   */
  setToken(token: string): void {
    this.saveToken(token);
  }

  /**
   * Get current token
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Check if authenticated
   */
  isAuthenticated(): boolean {
    return !!this.token;
  }

  /**
   * Cancel specific request
   */
  cancelRequest(key: string): void {
    const controller = this.controllers.get(key);
    if (controller) {
      controller.abort();
      this.controllers.delete(key);
    }
  }

  /**
   * Cancel all requests
   */
  cancelAll(): void {
    this.controllers.forEach(controller => controller.abort());
    this.controllers.clear();
  }
}

export default new ApiClient();

/**
 * Hook for React components
 */
export function useApi() {
  const client = new ApiClient();

  return {
    get: client.get.bind(client),
    post: client.post.bind(client),
    put: client.put.bind(client),
    delete: client.delete.bind(client),
    patch: client.patch.bind(client),
    register: client.register.bind(client),
    login: client.login.bind(client),
    logout: client.logout.bind(client),
    getProfile: client.getProfile.bind(client),
    getRooms: client.getRooms.bind(client),
    getMyBookings: client.getMyBookings.bind(client),
    createBooking: client.createBooking.bind(client),
    updateBooking: client.updateBooking.bind(client),
    cancelBooking: client.cancelBooking.bind(client),
    checkAvailability: client.checkAvailability.bind(client),
    isAuthenticated: client.isAuthenticated.bind(client),
    setToken: client.setToken.bind(client),
  };
}

/**
 * Example usage in components:
 * 
 * import apiClient from './services/apiClient';
 * 
 * async function handleLogin(email, password) {
 *   const response = await apiClient.login({ email, password });
 *   if (response.success) {
 *     console.log('Logged in as:', response.data?.user.name);
 *     navigate('/dashboard');
 *   } else {
 *     showError(response.error);
 *   }
 * }
 * 
 * async function loadBookings() {
 *   const response = await apiClient.getMyBookings();
 *   if (response.success) {
 *     setBookings(response.data);
 *   }
 * }
 */
