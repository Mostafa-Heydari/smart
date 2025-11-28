import React, { useState, useEffect } from 'react';
import Icon from './Icon';
import './AdminRoomsPanel.css';

interface Room {
  id: string;
  name: string;
  capacity: number;
  floor: number;
  location: string;
  equipment: string[];
  amenities: string[];
  description: string;
  isActive: boolean;
  hourlyRate: number;
  maxDailyBookings: number;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

interface FormData {
  name: string;
  capacity: string;
  floor: string;
  location: string;
  equipment: string;
  amenities: string;
  description: string;
  hourlyRate: string;
  maxDailyBookings: string;
}

const AdminRoomsPanel: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    capacity: '',
    floor: '',
    location: '',
    equipment: '',
    amenities: '',
    description: '',
    hourlyRate: '100000',
    maxDailyBookings: '5'
  });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('');

  // بارگیری اتاق‌ها
  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/admin/rooms', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('meetingAppToken')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        setRooms(result.data || []);
      }
    } catch (error) {
      console.error('خطا در بارگیری اتاق‌ها:', error);
      setMessage('خطا در بارگیری اتاق‌ها');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // مقدار دهی فرم برای ویرایش
  const handleEdit = (room: Room) => {
    setEditingId(room.id);
    setFormData({
      name: room.name,
      capacity: room.capacity.toString(),
      floor: room.floor.toString(),
      location: room.location,
      equipment: room.equipment.join(', '),
      amenities: room.amenities.join(', '),
      description: room.description,
      hourlyRate: room.hourlyRate.toString(),
      maxDailyBookings: room.maxDailyBookings.toString()
    });
    setShowForm(true);
  };

  // ایجاد/ویرایش اتاق
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const method = editingId ? 'PUT' : 'POST';
      const url = editingId
        ? `http://localhost:5000/api/admin/rooms/${editingId}`
        : 'http://localhost:5000/api/admin/rooms';

      const payload = {
        name: formData.name,
        capacity: Number(formData.capacity),
        floor: Number(formData.floor),
        location: formData.location,
        equipment: formData.equipment.split(',').map(e => e.trim()),
        amenities: formData.amenities.split(',').map(a => a.trim()),
        description: formData.description,
        hourlyRate: Number(formData.hourlyRate),
        maxDailyBookings: Number(formData.maxDailyBookings)
      };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('meetingAppToken')}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const result = await response.json();
        setMessage(result.message);
        setMessageType('success');
        
        setTimeout(() => {
          setShowForm(false);
          setEditingId(null);
          setFormData({
            name: '',
            capacity: '',
            floor: '',
            location: '',
            equipment: '',
            amenities: '',
            description: '',
            hourlyRate: '100000',
            maxDailyBookings: '5'
          });
          fetchRooms();
          setMessage('');
        }, 1500);
      } else {
        const error = await response.json();
        setMessage(error.message || 'خطا در ذخیره‌سازی');
        setMessageType('error');
      }
    } catch (error) {
      console.error('خطا:', error);
      setMessage('خطا در ارتباط با سرور');
      setMessageType('error');
    }
  };

  // حذف اتاق
  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`آیا می‌خواهید اتاق "${name}" را حذف کنید؟`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/admin/rooms/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('meetingAppToken')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        setMessage(result.message);
        setMessageType('success');
        setTimeout(() => {
          fetchRooms();
          setMessage('');
        }, 1500);
      } else {
        const error = await response.json();
        setMessage(error.message || 'خطا در حذف اتاق');
        setMessageType('error');
      }
    } catch (error) {
      console.error('خطا:', error);
      setMessage('خطا در ارتباط با سرور');
      setMessageType('error');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      name: '',
      capacity: '',
      floor: '',
      location: '',
      equipment: '',
      amenities: '',
      description: '',
      hourlyRate: '100000',
      maxDailyBookings: '5'
    });
  };

  return (
    <div className="admin-rooms-panel">
      <div className="panel-header">
        <h2>مدیریت اتاق‌ها</h2>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingId(null);
            setShowForm(true);
          }}
        >
          <Icon name="plus" className="w-5 h-5" /> اتاق جدید
        </button>
      </div>

      {message && (
        <div className={`message ${messageType}`}>
          {message}
        </div>
      )}

      {showForm && (
        <div className="form-container">
          <div className="form-header">
            <h3>{editingId ? 'ویرایش اتاق' : 'اتاق جدید'}</h3>
            <button className="btn-close" onClick={handleCancel}>
              <Icon name="x" className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>نام اتاق *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="مثال: اتاق جلسات"
                />
              </div>

              <div className="form-group">
                <label>ظرفیت *</label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  required
                  placeholder="مثال: 10"
                  min="1"
                />
              </div>

              <div className="form-group">
                <label>طبقه *</label>
                <input
                  type="number"
                  value={formData.floor}
                  onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                  required
                  placeholder="مثال: 2"
                  min="1"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>مکان *</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  required
                  placeholder="مثال: بلوک A"
                />
              </div>

              <div className="form-group">
                <label>هزینه ساعتی (تومان)</label>
                <input
                  type="number"
                  value={formData.hourlyRate}
                  onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                  placeholder="مثال: 150000"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label>حداکثر رزرو روزانه</label>
                <input
                  type="number"
                  value={formData.maxDailyBookings}
                  onChange={(e) => setFormData({ ...formData, maxDailyBookings: e.target.value })}
                  placeholder="مثال: 5"
                  min="1"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label>توضیحات</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="توضیحات اتاق"
                  rows={3}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label>تجهیزات (جدا شده با کاما)</label>
                <input
                  type="text"
                  value={formData.equipment}
                  onChange={(e) => setFormData({ ...formData, equipment: e.target.value })}
                  placeholder="مثال: پروژکتور، تخته سفید، ویدئو کنفرانس"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label>سهولت‌ها (جدا شده با کاما)</label>
                <input
                  type="text"
                  value={formData.amenities}
                  onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
                  placeholder="مثال: WiFi، صندلی‌های راحت، آب سرد"
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-success">
                <Icon name="check" className="w-4 h-4" /> ذخیره
              </button>
              <button type="button" className="btn-secondary" onClick={handleCancel}>
                <Icon name="x" className="w-4 h-4" /> لغو
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="loading">در حال بارگیری...</div>
      ) : rooms.length === 0 ? (
        <div className="empty-state">
          <p>هیچ اتاقی یافت نشد</p>
        </div>
      ) : (
        <div className="rooms-grid">
          {rooms.map((room) => (
            <div key={room.id} className="room-card">
              <div className="room-image">
                <img src={room.imageUrl} alt={room.name} />
                <span className={`status-badge ${room.isActive ? 'active' : 'inactive'}`}>
                  {room.isActive ? 'فعال' : 'غیرفعال'}
                </span>
              </div>

              <div className="room-content">
                <h3>{room.name}</h3>
                <p className="location">{room.location} - طبقه {room.floor}</p>
                <p className="description">{room.description}</p>

                <div className="room-info">
                  <div className="info-item">
                    <span className="label">ظرفیت:</span>
                    <span className="value">{room.capacity} نفر</span>
                  </div>
                  <div className="info-item">
                    <span className="label">هزینه:</span>
                    <span className="value">{room.hourlyRate.toLocaleString()} تومان/ساعت</span>
                  </div>
                  <div className="info-item">
                    <span className="label">حداکثر رزرو:</span>
                    <span className="value">{room.maxDailyBookings} در روز</span>
                  </div>
                </div>

                {room.equipment.length > 0 && (
                  <div className="equipment-list">
                    <label>تجهیزات:</label>
                    <div className="tags">
                      {room.equipment.map((eq, idx) => (
                        <span key={idx} className="tag">{eq}</span>
                      ))}
                    </div>
                  </div>
                )}

                {room.amenities.length > 0 && (
                  <div className="amenities-list">
                    <label>سهولت‌ها:</label>
                    <div className="tags">
                      {room.amenities.map((am, idx) => (
                        <span key={idx} className="tag amenity">{am}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="room-actions">
                  <button
                    className="btn-edit"
                    onClick={() => handleEdit(room)}
                    title="ویرایش"
                  >
                    <Icon name="edit" className="w-4 h-4" /> ویرایش
                  </button>
                  <button
                    className="btn-delete"
                    onClick={() => handleDelete(room.id, room.name)}
                    title="حذف"
                  >
                    <Icon name="trash" className="w-4 h-4" /> حذف
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminRoomsPanel;
