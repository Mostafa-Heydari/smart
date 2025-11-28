import React, { useState, useMemo } from 'react';
import type { Room, EquipmentName } from '../types';
import { getEquipment } from '../services/equipmentService';
import JalaaliDatePicker from './JalaaliDatePicker';
import Icon from './Icon';

interface RoomManagementProps {
  rooms: Room[];
  onUpdateRoom: (room: Room) => void;
  onAddRoom?: (room: Omit<Room, 'id'>) => void;
  onDeleteRoom?: (roomId: string) => void;
}

const RoomManagement: React.FC<RoomManagementProps> = ({ rooms, onUpdateRoom, onAddRoom, onDeleteRoom }) => {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id || '');
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Get equipment dynamically from service
  const availableEquipment = useMemo(() => {
    const equipment = getEquipment();
    // Extract unique equipment names from service
    return Array.from(new Set(equipment.map(e => e.name)));
  }, []);

  const selectedRoom = useMemo(() => {
    return rooms.find(r => r.id === selectedRoomId);
  }, [rooms, selectedRoomId]);

  const [formData, setFormData] = useState({
    name: '',
    capacity: 0,
    description: '',
    equipment: [] as EquipmentName[],
  });

  const handleEditStart = (room: Room) => {
    setFormData({
      name: room.name,
      capacity: room.capacity,
      description: room.description || '',
      equipment: room.equipment.map(e => e.name),
    });
    setEditingRoom(room);
    setShowForm(true);
  };

  const handleSave = () => {
    if (!formData.name.trim() || formData.capacity < 1) {
      setMessage({ type: 'error', text: 'لطفاً نام و ظرفیت را پر کنید' });
      return;
    }

    if (isAddingNew && onAddRoom) {
      // Creating new room
      const newRoom: Omit<Room, 'id'> = {
        name: formData.name,
        capacity: formData.capacity,
        description: formData.description,
        equipment: formData.equipment.map(name => ({
          id: `eq-${Date.now()}`,
          name,
        })),
        bookings: [],
        imageUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1632&q=80',
      };
      onAddRoom(newRoom);
      setMessage({ type: 'success', text: 'اتاق جدید با موفقیت اضافه شد' });
    } else if (editingRoom && !isAddingNew) {
      // Updating existing room
      const updatedRoom: Room = {
        ...editingRoom,
        name: formData.name,
        capacity: formData.capacity,
        description: formData.description,
        equipment: formData.equipment.map(name => {
          // Keep existing equipment with same name, or create new
          const existing = editingRoom.equipment.find(e => e.name === name);
          return existing || { id: `eq-${Date.now()}`, name };
        }),
      };
      onUpdateRoom(updatedRoom);
      setMessage({ type: 'success', text: 'اتاق با موفقیت بروزرسانی شد' });
    }
    setShowForm(false);
    setEditingRoom(null);
    setIsAddingNew(false);
  };

  const toggleEquipment = (eq: EquipmentName) => {
    setFormData(prev => ({
      ...prev,
      equipment: prev.equipment.includes(eq)
        ? prev.equipment.filter(e => e !== eq)
        : [...prev.equipment, eq],
    }));
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Room List */}
        <div className="lg:col-span-1 bg-gray-50 p-4 rounded-lg border space-y-2">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold text-gray-800">📋 اتاق‌ها</h3>
            <button
              onClick={() => {
                setFormData({ name: '', capacity: 0, description: '', equipment: [] });
                setIsAddingNew(true);
                setEditingRoom(null);
                setShowForm(true);
              }}
              className="px-2 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
              title="اضافه کردن اتاق جدید"
            >
              ➕ جدید
            </button>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {rooms.map(room => (
              <div
                key={room.id}
                className={`p-3 rounded-lg border-2 transition-all ${
                  selectedRoomId === room.id
                    ? 'border-purple-600 bg-purple-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <button
                  onClick={() => {
                    setSelectedRoomId(room.id);
                    setShowForm(false);
                    setIsAddingNew(false);
                  }}
                  className="w-full text-right"
                >
                  <p className="font-medium text-gray-800">{room.name}</p>
                  <p className="text-xs text-gray-500">👥 ظرفیت: {room.capacity}</p>
                </button>
                <div className="flex gap-1 mt-2">
                  <button
                    onClick={() => handleEditStart(room)}
                    className="flex-1 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                  >
                    ✏️ ویرایش
                  </button>
                  <button
                    onClick={() => {
                      if (onDeleteRoom && window.confirm(`آیا می‌خواهید اتاق "${room.name}" را حذف کنید؟`)) {
                        onDeleteRoom(room.id);
                        setMessage({ type: 'success', text: 'اتاق با موفقیت حذف شد' });
                        setSelectedRoomId(rooms[0]?.id || '');
                      }
                    }}
                    className="flex-1 px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                  >
                    🗑️ حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Room Details / Edit Form */}
        <div className="lg:col-span-2 bg-gray-50 p-6 rounded-lg border">
          {showForm ? (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">{isAddingNew ? '➕ اضافه کردن اتاق جدید' : '✏️ ویرایش اتاق'}</h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">نام اتاق</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ظرفیت</label>
                    <input
                      type="number"
                      min="1"
                      value={formData.capacity}
                      onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="توضیحات در مورد اتاق..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">🔧 تجهیزات</label>
                  <div className="space-y-2">
                    {availableEquipment.length > 0 ? (
                      availableEquipment.map(eq => (
                        <label key={eq} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.equipment.includes(eq as EquipmentName)}
                            onChange={() => toggleEquipment(eq as EquipmentName)}
                            className="w-4 h-4 rounded"
                          />
                          <span className="text-sm text-gray-700">{eq}</span>
                        </label>
                      ))
                    ) : (
                      <p className="text-xs text-gray-500">هیچ تجهیزی موجود نیست. ابتدا در تب مدیریت تجهیزات اضافه کنید.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowForm(false);
                    setEditingRoom(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
                >
                  ذخیره تغییرات
                </button>
              </div>
            </div>
          ) : selectedRoom ? (
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{selectedRoom.name}</h3>
                  <p className="text-gray-500 text-sm">📍 {selectedRoom.imageUrl}</p>
                </div>
                <button
                  onClick={() => handleEditStart(selectedRoom)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
                >
                  <Icon name="edit" className="w-4 h-4" />
                  ویرایش
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-3 rounded-lg border">
                  <p className="text-xs text-gray-500">👥 ظرفیت</p>
                  <p className="text-2xl font-bold text-purple-600">{selectedRoom.capacity}</p>
                </div>
                <div className="bg-white p-3 rounded-lg border">
                  <p className="text-xs text-gray-500">📅 رزروها</p>
                  <p className="text-2xl font-bold text-blue-600">{selectedRoom.bookings.length}</p>
                </div>
              </div>

              {selectedRoom.description && (
                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-sm text-gray-600">{selectedRoom.description}</p>
                </div>
              )}

              {selectedRoom.equipment && selectedRoom.equipment.length > 0 && (
                <div className="bg-white p-4 rounded-lg border">
                  <h4 className="font-medium text-gray-800 mb-2">🔧 تجهیزات</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedRoom.equipment.map(eq => (
                      <span key={eq.id} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                        {eq.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">اتاقی انتخاب کنید</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default RoomManagement;
