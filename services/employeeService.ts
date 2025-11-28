// نمونه دادهٔ کارمندان برای autocomplete
// این سرویس کاربران ثبت شده را از localStorage می‌خواند

export interface Employee {
  id: string;
  name: string;
  email: string;
  department?: string;
}

const USERS_STORAGE_KEY = 'meetingAppRegisteredUsers';

interface StoredUser {
  username: string;
  password: string;
  email: string;
  mobile: string;
}

// دریافت کاربران ثبت شده از localStorage
const getRegisteredUsers = (): Employee[] => {
  try {
    const data = localStorage.getItem(USERS_STORAGE_KEY);
    if (!data) {
      return [];
    }
    const users: StoredUser[] = JSON.parse(data);
    return users.map((user, index) => ({
      id: `user-${index}`,
      name: user.username,
      email: user.email,
      department: undefined,
    }));
  } catch (error) {
    console.error('خطا در خواندن کاربران:', error);
    return [];
  }
};

// تابع جستجو - فارسی و انگلیسی دونوں را support کند
export const searchEmployees = (query: string): Employee[] => {
  if (!query || query.trim().length === 0) {
    return [];
  }

  const searchQuery = query.trim();
  const registeredUsers = getRegisteredUsers();
  
  if (registeredUsers.length === 0) {
    return [];
  }
  
  return registeredUsers.filter(emp => {
    const nameIncludes = emp.name.includes(searchQuery);
    const nameStartsWith = emp.name.startsWith(searchQuery);
    const emailMatch = emp.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    return nameIncludes || nameStartsWith || emailMatch;
  }).sort((a, b) => {
    const aStartsWith = a.name.startsWith(searchQuery);
    const bStartsWith = b.name.startsWith(searchQuery);
    
    if (aStartsWith && !bStartsWith) return -1;
    if (!aStartsWith && bStartsWith) return 1;
    return a.name.localeCompare(b.name);
  });
};

// تابع دریافت کارمند با ID
export const getEmployeeById = (id: string): Employee | undefined => {
  const registeredUsers = getRegisteredUsers();
  return registeredUsers.find(emp => emp.id === id);
};

// تابع دریافت ایمیل بر اساس نام
export const getEmailByName = (name: string): string | undefined => {
  const registeredUsers = getRegisteredUsers();
  const employee = registeredUsers.find(emp => emp.name === name);
  return employee?.email;
};
