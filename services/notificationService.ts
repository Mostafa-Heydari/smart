/**
 * Notification Service - Frontend
 * ارسال اعلان‌های محلی و ذخیره در localStorage
 */

export interface Notification {
  id: string;
  type: 'booking-confirmation' | 'booking-reminder' | 'booking-cancellation';
  userName: string;
  roomName: string;
  date: string;
  timeSlot: string;
  purpose?: string;
  email: string;
  timestamp: number;
  sent: boolean;
  message: string;
}

const NOTIFICATIONS_STORAGE_KEY = 'meetingRoomNotifications';

/**
 * ذخیره اعلان در localStorage
 */
export const saveNotification = (notification: Omit<Notification, 'id' | 'timestamp'>): Notification => {
  try {
    const allNotifications = getNotifications();
    const newNotification: Notification = {
      ...notification,
      id: `notif-${Date.now()}`,
      timestamp: Date.now(),
    };

    allNotifications.push(newNotification);
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(allNotifications));
    
    console.log('✅ اعلان ذخیره شد:', newNotification);
    return newNotification;
  } catch (error) {
    console.error('خطا در ذخیره اعلان:', error);
    return {
      id: `notif-${Date.now()}`,
      ...notification,
      timestamp: Date.now(),
    };
  }
};

/**
 * دریافت تمام اعلان‌ها - با validation
 */
export const getNotifications = (): Notification[] => {
  try {
    const data = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!data) return [];
    
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    
    // فیلتر کردن اطلاعات نامعتبر و پاک کردن کلیدهای اضافی
    const cleaned = parsed
      .filter((item: any) => {
        // بررسی فیلدهای ضروری
        return item && 
               typeof item.id === 'string' &&
               typeof item.type === 'string' &&
               typeof item.userName === 'string' &&
               typeof item.email === 'string' &&
               typeof item.roomName === 'string' &&
               typeof item.message === 'string';
      })
      .map((item: any) => ({
        // فقط فیلدهای معتبر رو نگه دار، کلیدهای اضافی رو حذف کن
        id: item.id,
        type: item.type,
        userName: item.userName,
        email: item.email,
        roomName: item.roomName,
        date: item.date || '',
        timeSlot: item.timeSlot || '',
        purpose: item.purpose || '',
        timestamp: typeof item.timestamp === 'number' ? item.timestamp : Date.now(),
        sent: item.sent === true,
        message: item.message,
      }));
    
    // اگر داده‌های بسیار قدیمی باشه، صاف کن
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(cleaned));
      console.log(`✅ اعلان‌های نامعتبر تمیز شدند: ${parsed.length - cleaned.length}`);
    }
    
    return cleaned;
  } catch (error) {
    console.error('❌ خطا در دریافت اعلان‌ها:', error);
    // اگر خطا رخ داد، صاف کن و شروع از اول کن
    try {
      localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
    } catch (e) {
      console.error('❌ نتوانستیم localStorage را صاف کنیم');
    }
    return [];
  }
};

/**
 * دریافت اعلان‌های ارسال نشده
 */
export const getUnsentNotifications = (): Notification[] => {
  return getNotifications().filter(n => !n.sent);
};

/**
 * علامت زدن اعلان به عنوان ارسال شده
 */
export const markNotificationAsSent = (notificationId: string): void => {
  try {
    const allNotifications = getNotifications();
    const updated = allNotifications.map(n =>
      n.id === notificationId ? { ...n, sent: true } : n
    );
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('خطا در بروزرسانی اعلان:', error);
  }
};

/**
 * اطلاع رسانی به رزرو کننده - مرحلهٔ اول
 * پیام: رزرو تایید شد و دعوت‌نامه برای شرکت‌کنندگان ارسال شد
 */
export const notifyBookerConfirmation = (
  bookerName: string,
  bookerEmail: string,
  roomName: string,
  purpose: string,
  timeSlot: string,
  date: string,
  participantCount: number = 0
): Notification => {
  const participantNotice = participantCount > 0 
    ? `✅ اطلاع رسانی برای ${participantCount} شرکت‌کننده انجام شد.`
    : '';
  
  const message = `🎉 جلسهٔ "${purpose}" شما برای اتاق ${roomName} در ${date} ساعت ${timeSlot} تایید شد. ${participantNotice}`;
  
  const notification = saveNotification({
    type: 'booking-confirmation',
    userName: bookerName,
    email: bookerEmail,
    roomName,
    date,
    timeSlot,
    purpose,
    message,
    sent: false,
  });

  // ارسال ایمیل تأیید به رزرو کننده
  sendEmailToBooker(bookerEmail, bookerName, roomName, purpose, timeSlot, date, participantCount);

  return notification;
};

/**
 * ارسال ایمیل تأیید به رزرو کننده
 */
const sendEmailToBooker = async (
  email: string,
  bookerName: string,
  roomName: string,
  purpose: string,
  timeSlot: string,
  date: string,
  participantCount: number
) => {
  try {    const token = localStorage.getItem('meetingAppToken');
    console.log('🔑 Token retrieved:', token ? `${token.substring(0, 20)}...` : 'EMPTY');
        const participantNotice = participantCount > 0 
      ? `<p style="color: #27ae60; font-weight: bold;">✅ اطلاع رسانی برای ${participantCount} شرکت‌کننده از طریق ایمیل، اس‌ام‌اس و اعلان درون‌سامانه انجام شد.</p>`
      : '';

    const html = `
      <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px 8px 0 0; color: white;">
          <h1 style="margin: 0; font-size: 24px;">🎉 جلسهٔ شما تأیید شد!</h1>
        </div>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px;">
          <p>سلام <strong>${bookerName}</strong>,</p>
          
          <p style="margin-bottom: 20px; color: #555;">جلسهٔ شما با موفقیت در سیستم ثبت شد و <strong>تمام اطلاع‌رسانی‌های لازم انجام شده است</strong>:</p>
          
          <div style="background-color: #ffffff; padding: 20px; border-radius: 8px; margin: 20px 0; border-right: 4px solid #667eea; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
              <div>
                <span style="color: #999; font-size: 12px;">موضوع جلسه</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">${purpose}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 12px;">اتاق</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">📍 ${roomName}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 12px;">تاریخ</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">📅 ${date}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 12px;">زمان</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">⏰ ${timeSlot}</p>
              </div>
            </div>
          </div>
          
          <div style="background-color: #f0f8f0; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #27ae60;">
            <p style="margin: 0; color: #27ae60; font-weight: bold;">✅ اطلاع رسانی کنندگان</p>
            ${participantNotice}
            ${participantCount > 0 ? `
              <ul style="margin: 10px 0 0 20px; color: #333; padding: 0;">
                <li style="margin: 5px 0;">📧 ایمیل دعوت‌نامه برای ${participantCount} نفر ارسال شد</li>
                <li style="margin: 5px 0;">📱 اعلان درون‌سامانه برای تمام شرکت‌کنندگان ایجاد شد</li>
                ${participantCount > 0 ? '<li style="margin: 5px 0;">💬 پیام اطلاع‌رسانی اضافی فرستاده شد</li>' : ''}
              </ul>
            ` : '<p style="margin: 10px 0 0 0; color: #555;">هیچ شرکت‌کنندهٔ اضافی برای این جلسه انتخاب نشد.</p>'}
          </div>
          
          <hr style="margin: 25px 0; border: none; border-top: 1px solid #ddd;">
          
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px; margin: 20px 0; color: white; text-align: center;">
            <div style="font-size: 16px; font-weight: bold; margin-bottom: 10px;">
              🏢 Smart Meeting Room Manager
            </div>
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.3); margin: 10px 0;">
            <p style="margin: 8px 0; font-size: 13px;">
              <strong>توسعه‌دهنده:</strong> مصطفی حیدری
            </p>
            <p style="margin: 5px 0; font-size: 13px;">
              📞 <a href="tel:09393714493" style="color: white; text-decoration: none;">09393714493</a>
            </p>
            <p style="margin: 5px 0; font-size: 13px;">
              <a href="https://linkedin.com/in/mostafa-heydari" style="color: white; text-decoration: none;">LinkedIn</a>
            </p>
          </div>
        </div>
      </div>
    `;

    const response = await fetch('http://localhost:5000/api/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('meetingAppToken') || ''}`,
      },
      body: JSON.stringify({
        to: email,
        subject: `🎉 جلسهٔ "${purpose}" تأیید شد - اطلاع‌رسانی انجام شده`,
        html,
        text: `رزروی شما تأیید شد\n\nموضوع: ${purpose}\nاتاق: ${roomName}\nتاریخ: ${date}\nزمان: ${timeSlot}\n\nاطلاع رسانی برای ${participantCount} شرکت‌کننده انجام شد.`,
      }),
    });

    if (response.ok) {
      console.log(`✅ ایمیل تأیید به ${email} ارسال شد`);
    } else {
      console.error(`❌ خطا در ارسال ایمیل تأیید به ${email}`);
    }
  } catch (error) {
    console.error('❌ خطا در ارسال ایمیل تأیید:', error);
  }
};

/**
 * اعلان تأیید رزرو برای شرکت‌کنندگان
 * پیام: شامل نوع جلسه، دعوت‌کننده، تاریخ، زمان و توضیحات
 */
export const notifyBookingConfirmation = (
  userName: string,
  roomName: string,
  purpose: string,
  timeSlot: string,
  date: string,
  participants?: any[],
  bookerEmail?: string
): void => {
  if (!participants || participants.length === 0) {
    // No participants, just return
    return;
  }

  for (const participant of participants) {
    if (participant.email && participant.email !== bookerEmail) {
      // فقط notification برای شرکت‌کنندگانی که رزرو کننده نیستند
      
      // Message should include: type, inviter, date, time, etc.
      const message = `${userName} شما را برای جلسهٔ "${purpose}" در اتاق ${roomName} در ${date} ساعت ${timeSlot} دعوت کرده است.`;
      
      const notification = saveNotification({
        type: 'booking-confirmation',
        userName: participant.name,
        email: participant.email,
        roomName,
        date,
        timeSlot,
        purpose,
        message,
        sent: false,
      });

      // ارسال ایمیل از طریق backend
      sendEmailToParticipant(participant.email, participant.name, roomName, purpose, timeSlot, date, userName);
    }
  }
};

/**
 * ارسال ایمیل به شرکت‌کننده با تمام جزئیات
 * شامل: نوع جلسه، دعوت‌کننده، تاریخ، زمان، اتاق
 */
const sendEmailToParticipant = async (
  email: string,
  name: string,
  roomName: string,
  purpose: string,
  timeSlot: string,
  date: string,
  bookerName: string
) => {
  try {
    const token = localStorage.getItem('meetingAppToken');
    console.log('🔑 Token retrieved for participant email:', token ? `${token.substring(0, 20)}...` : 'EMPTY');
    
    const html = `
      <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); padding: 20px; border-radius: 8px 8px 0 0; color: white;">
          <h1 style="margin: 0; font-size: 22px;">📅 دعوت‌نامهٔ جلسه جدید</h1>
        </div>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px;">
          <p>سلام <strong>${name}</strong>,</p>
          
          <p style="margin-bottom: 20px; color: #555; font-size: 15px;">
            <strong>${bookerName}</strong> شما را برای شرکت در جلسهٔ زیر دعوت کرده است:
          </p>
          
          <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; margin: 20px 0; border-right: 4px solid #3498db; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <div style="margin-bottom: 15px;">
              <span style="color: #999; font-size: 11px; text-transform: uppercase;">📌 نوع جلسه</span>
              <p style="margin: 8px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">${purpose}</p>
            </div>
            
            <div style="margin-bottom: 15px;">
              <span style="color: #999; font-size: 11px; text-transform: uppercase;">👤 دعوت‌کننده</span>
              <p style="margin: 8px 0 0 0; color: #333; font-size: 15px;">${bookerName}</p>
            </div>
            
            <div style="margin-bottom: 15px;">
              <span style="color: #999; font-size: 11px; text-transform: uppercase;">📍 محل جلسه</span>
              <p style="margin: 8px 0 0 0; font-weight: bold; color: #333; font-size: 15px;">${roomName}</p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 15px 0;">
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
              <div>
                <span style="color: #999; font-size: 11px; text-transform: uppercase;">📅 تاریخ</span>
                <p style="margin: 8px 0 0 0; font-weight: bold; color: #2c3e50; font-size: 16px;">${date}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 11px; text-transform: uppercase;">⏰ زمان</span>
                <p style="margin: 8px 0 0 0; font-weight: bold; color: #2c3e50; font-size: 16px;">${timeSlot}</p>
              </div>
            </div>
          </div>
          
          <div style="background-color: #eff6ff; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #3498db;">
            <p style="margin: 0; color: #2c3e50; font-weight: bold;">✅ شما در این جلسه حضور دارید</p>
            <p style="margin: 10px 0 0 0; color: #555; font-size: 13px;">لطفاً در وقت مقرر حاضر شوید.</p>
          </div>
          
          <hr style="margin: 25px 0; border: none; border-top: 1px solid #ddd;">
          
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px; margin: 20px 0; color: white; text-align: center;">
            <div style="font-size: 16px; font-weight: bold; margin-bottom: 15px;">
              🏢 Smart Meeting Room Manager
            </div>
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.3); margin: 15px 0;">
            <p style="margin: 8px 0; font-size: 14px;">
              توسعه‌دهنده: مصطفی حیدری
            </p>
            <p style="margin: 8px 0; font-size: 13px;">
              📞 <a href="tel:09393714493" style="color: white; text-decoration: none;">09393714493</a>
            </p>
            <p style="margin: 8px 0; font-size: 13px;">
              🔗 <a href="https://linkedin.com/in/mostafa-heydari" style="color: white; text-decoration: none;">Linkedin: https://linkedin.com/in/mostafa-heydari</a>
            </p>
          </div>
        </div>
      </div>
    `;

    const response = await fetch('http://localhost:5000/api/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('meetingAppToken') || ''}`,
      },
      body: JSON.stringify({
        to: email,
        subject: `📅 دعوت‌نامهٔ جلسه: ${purpose} - از ${bookerName}`,
        html,
        text: `دعوت‌نامهٔ جلسه\n\nموضوع: ${purpose}\nدعوت‌کننده: ${bookerName}\nاتاق: ${roomName}\nتاریخ: ${date}\nزمان: ${timeSlot}\n\nلطفاً در وقت مقرر حاضر شوید.`,
      }),
    });

    if (response.ok) {
      console.log(`✅ ایمیل دعوت‌نامه به ${email} ارسال شد`);
    } else {
      console.error(`❌ خطا در ارسال ایمیل دعوت‌نامه به ${email}`);
    }
  } catch (error) {
    console.error('❌ خطا در ارسال ایمیل دعوت‌نامه:', error);
  }
};

/**
 * اعلان یادآوری جلسه
 */
export const notifyBookingReminder = (
  userName: string,
  userEmail: string,
  roomName: string,
  date: string,
  timeSlot: string,
  purpose: string,
  hoursUntil: number
): Notification => {
  const message = `یادآوری: جلسه شما در اتاق ${roomName} در ${timeSlot} برگزار خواهد شد (${hoursUntil} ساعت دیگر).`;

  return saveNotification({
    type: 'booking-reminder',
    userName,
    email: userEmail,
    roomName,
    date,
    timeSlot,
    purpose,
    message,
    sent: false,
  });
};

/**
 * اعلان لغو رزرو
 */
export const notifyBookingCancellation = (
  userName: string,
  userEmail: string,
  roomName: string,
  date: string,
  timeSlot: string
): Notification => {
  const message = `رزرو اتاق ${roomName} برای ${date} ساعت ${timeSlot} لغو شده است.`;

  return saveNotification({
    type: 'booking-cancellation',
    userName,
    email: userEmail,
    roomName,
    date,
    timeSlot,
    message,
    sent: false,
  });
};

/**
 * حذف اعلان
 */
export const deleteNotification = (notificationId: string): void => {
  try {
    const allNotifications = getNotifications();
    const filtered = allNotifications.filter(n => n.id !== notificationId);
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('خطا در حذف اعلان:', error);
  }
};

/**
 * پاک کردن تمام اعلان‌ها
 */
export const clearAllNotifications = (): void => {
  try {
    localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
  } catch (error) {
    console.error('خطا در پاک کردن اعلان‌ها:', error);
  }
};
