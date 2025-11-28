/**
 * Equipment Management Service
 * Manages equipment inventory, allocation, and usage tracking
 */

export interface Equipment {
  id: string;
  name: string;
  category: 'projector' | 'camera' | 'microphone' | 'whiteboard' | 'hdmi-cable' | 'adapter' | 'other';
  quantity: number;
  available: number;
  location: string;
  lastMaintenance: string; // Jalaali date
  nextMaintenance: string; // Jalaali date
  condition: 'excellent' | 'good' | 'fair' | 'poor';
  notes: string;
}

const STORAGE_KEY = 'meetingRoomEquipment';

const DEFAULT_EQUIPMENT: Equipment[] = [
  {
    id: 'eq-001',
    name: 'پروژکتور HD',
    category: 'projector',
    quantity: 3,
    available: 2,
    location: 'اتاق جلسات 1',
    lastMaintenance: '1403-08-15',
    nextMaintenance: '1404-02-15',
    condition: 'excellent',
    notes: 'پروژکتور نو، کیفیت بالا',
  },
  {
    id: 'eq-002',
    name: 'دوربین وب',
    category: 'camera',
    quantity: 5,
    available: 4,
    location: 'قفسه ریسیپشن',
    lastMaintenance: '1403-07-01',
    nextMaintenance: '1404-01-01',
    condition: 'good',
    notes: 'برای جلسات ویدیویی',
  },
  {
    id: 'eq-003',
    name: 'میکروفون بی‌سیم',
    category: 'microphone',
    quantity: 4,
    available: 3,
    location: 'کمد تجهیزات',
    lastMaintenance: '1403-09-01',
    nextMaintenance: '1404-03-01',
    condition: 'good',
    notes: 'برای جلسات بزرگ',
  },
  {
    id: 'eq-004',
    name: 'تخته سفید',
    category: 'whiteboard',
    quantity: 6,
    available: 5,
    location: 'اتاق‌های مختلف',
    lastMaintenance: '1403-06-01',
    nextMaintenance: '1404-06-01',
    condition: 'fair',
    notes: 'برخی نیاز به تمیزکاری دارند',
  },
  {
    id: 'eq-005',
    name: 'کابل HDMI',
    category: 'hdmi-cable',
    quantity: 12,
    available: 10,
    location: 'کشو تجهیزات',
    lastMaintenance: '1403-05-01',
    nextMaintenance: '1404-05-01',
    condition: 'excellent',
    notes: 'متری 2 و 5',
  },
];

/**
 * Get all equipment from localStorage
 */
export function getEquipment(): Equipment[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      saveEquipment(DEFAULT_EQUIPMENT);
      return DEFAULT_EQUIPMENT;
    }
    return JSON.parse(stored);
  } catch (error) {
    console.error('Error loading equipment:', error);
    return DEFAULT_EQUIPMENT;
  }
}

/**
 * Save equipment to localStorage
 */
export function saveEquipment(equipment: Equipment[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(equipment));
  } catch (error) {
    console.error('Error saving equipment:', error);
  }
}

/**
 * Add new equipment
 */
export function addEquipment(equipment: Omit<Equipment, 'id'>): Equipment {
  const all = getEquipment();
  const newEquipment: Equipment = {
    ...equipment,
    id: `eq-${Date.now()}`,
  };
  all.push(newEquipment);
  saveEquipment(all);
  return newEquipment;
}

/**
 * Update existing equipment
 */
export function updateEquipment(id: string, updates: Partial<Equipment>): Equipment | null {
  const all = getEquipment();
  const index = all.findIndex(e => e.id === id);
  if (index === -1) return null;
  
  const updated = { ...all[index], ...updates, id };
  all[index] = updated;
  saveEquipment(all);
  return updated;
}

/**
 * Delete equipment
 */
export function deleteEquipment(id: string): boolean {
  const all = getEquipment();
  const filtered = all.filter(e => e.id !== id);
  if (filtered.length === all.length) return false;
  saveEquipment(filtered);
  return true;
}

/**
 * Get equipment by ID
 */
export function getEquipmentById(id: string): Equipment | null {
  const all = getEquipment();
  return all.find(e => e.id === id) || null;
}

/**
 * Get equipment by category
 */
export function getEquipmentByCategory(category: Equipment['category']): Equipment[] {
  return getEquipment().filter(e => e.category === category);
}

/**
 * Allocate equipment (decrease available)
 */
export function allocateEquipment(id: string, quantity: number): boolean {
  const equipment = getEquipmentById(id);
  if (!equipment || equipment.available < quantity) return false;
  
  updateEquipment(id, {
    available: equipment.available - quantity,
  });
  return true;
}

/**
 * Release equipment (increase available)
 */
export function releaseEquipment(id: string, quantity: number): boolean {
  const equipment = getEquipmentById(id);
  if (!equipment || equipment.available + quantity > equipment.quantity) return false;
  
  updateEquipment(id, {
    available: equipment.available + quantity,
  });
  return true;
}

/**
 * Get equipment requiring maintenance
 */
export function getMaintenanceDue(): Equipment[] {
  const today = new Date().toISOString().split('T')[0];
  return getEquipment().filter(e => e.nextMaintenance <= today);
}

/**
 * Get equipment availability summary
 */
export function getAvailabilitySummary(): {
  totalEquipment: number;
  totalAvailable: number;
  availabilityRate: number;
  byCondition: { [key: string]: number };
} {
  const equipment = getEquipment();
  const totalEquipment = equipment.reduce((sum, e) => sum + e.quantity, 0);
  const totalAvailable = equipment.reduce((sum, e) => sum + e.available, 0);
  
  const byCondition: { [key: string]: number } = {};
  equipment.forEach(e => {
    byCondition[e.condition] = (byCondition[e.condition] || 0) + 1;
  });

  return {
    totalEquipment,
    totalAvailable,
    availabilityRate: totalEquipment > 0 ? (totalAvailable / totalEquipment) * 100 : 0,
    byCondition,
  };
}

/**
 * Reset to default equipment
 */
export function resetToDefaults(): void {
  saveEquipment(DEFAULT_EQUIPMENT);
}
