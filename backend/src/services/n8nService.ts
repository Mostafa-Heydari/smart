/**
 * N8N Integration Service
 * ارسال اعلان‌ها و ایمیل‌های رزروی اتاق از طریق N8N webhook
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || 'http://localhost:5678/webhook/meeting-room-notifications';

export interface BookingNotificationPayload {
  eventType: 'booking-created' | 'booking-confirmed' | 'booking-cancelled' | 'booking-reminder';
  bookingId: string;
  organizerId: string;
  organizerName: string;
  organizerEmail: string;
  roomName: string;
  roomId: string;
  date: string;
  timeSlot: string;
  title: string;
  description?: string;
  participantEmails?: string[];
  participantNames?: string[];
}

/**
 * ارسال اعلان رزرو به N8N workflow
 * N8N برای اطلاع‌رسانی خودکار (Email, SMS, Notifications)
 */
export async function sendBookingNotification(
  payload: BookingNotificationPayload,
  requestId?: string
): Promise<{ success: boolean; message: string; error?: string }> {
  try {
    logger.info('🔔 درخواست ارسال اعلان به N8N', {
      requestId,
      context: {
        eventType: payload.eventType,
        bookingId: payload.bookingId,
        organizerEmail: payload.organizerEmail,
        roomName: payload.roomName,
        participantCount: payload.participantEmails?.length || 0,
      },
    });

    // Check if N8N is configured
    if (!N8N_WEBHOOK_URL || N8N_WEBHOOK_URL.includes('localhost:5678')) {
      logger.warn('⚠️ N8N webhook تنظیم نشده است', {
        requestId,
        context: { webhookUrl: N8N_WEBHOOK_URL },
      });
      return {
        success: false,
        message: 'N8N webhook تنظیم نشده است',
        error: 'N8N_WEBHOOK_URL not configured',
      };
    }

    // بهتر شده‌ی payload برای ارسال اطلاع‌رسانی صحیح
    const enrichedPayload = {
      ...payload,
      notificationChannels: ['email', 'sms', 'in-app'], // تمام کانال‌های اطلاع‌رسانی
      timestamp: new Date().toISOString(),
      retryAttempts: 0,
    };

    const response = await axios.post(N8N_WEBHOOK_URL, enrichedPayload, {
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    logger.info('✅ اعلان با موفقیت به N8N ارسال شد', {
      requestId,
      context: {
        eventType: payload.eventType,
        responseStatus: response.status,
        bookingId: payload.bookingId,
        participantCount: payload.participantEmails?.length || 0,
      },
    });

    return {
      success: true,
      message: 'اعلان با موفقیت ارسال شد',
    };
  } catch (error: any) {
    logger.error('❌ خطا در ارسال اعلان به N8N', {
      requestId,
      context: {
        eventType: payload.eventType,
        organizerEmail: payload.organizerEmail,
        error: error.message,
      },
      stack: error.stack,
    });

    return {
      success: false,
      message: 'خطا در ارسال اعلان',
      error: error.message,
    };
  }
}

/**
 * ارسال اعلان رزرو جدید (Organizer + Participants)
 * - برای organizer: تأیید رزرو + اطلاع رسانی شرکت‌کنندگان
 * - برای participants: دعوت‌نامه جلسه  
 * - اطلاع‌رسانی از طریق: Email, SMS, In-app Notifications
 */
export async function notifyBookingCreated(
  booking: {
    id: string;
    title: string;
    description?: string;
    date: string;
    time_slot: string;
    room_id: string;
    user_id: string;
  },
  organizer: {
    id: string;
    name: string;
    email: string;
  },
  room: {
    id: string;
    name: string;
    capacity: number;
  },
  participants?: Array<{ name: string; email: string }>,
  requestId?: string
): Promise<void> {
  try {
    // Step 1: ارسال اعلان تأیید رزرو به organizer
    // پیام: "رزروی شما تأیید شد و اطلاع برای شرکت‌کنندگان ارسال شد"
    await sendBookingNotification(
      {
        eventType: 'booking-created',
        bookingId: booking.id,
        organizerId: organizer.id,
        organizerName: organizer.name,
        organizerEmail: organizer.email,
        roomName: room.name,
        roomId: room.id,
        date: booking.date,
        timeSlot: booking.time_slot,
        title: booking.title,
        description: booking.description,
      },
      requestId
    );

    // Step 2: اگر شرکت‌کنندگان وجود دارند، اعلام کن
    // پیام: "جلسهٔ ${title} توسط ${organizerName} در ${room} در ${date} ${time} برگزار خواهد شد"
    if (participants && participants.length > 0) {
      await sendBookingNotification(
        {
          eventType: 'booking-confirmed',
          bookingId: booking.id,
          organizerId: organizer.id,
          organizerName: organizer.name,
          organizerEmail: organizer.email,
          roomName: room.name,
          roomId: room.id,
          date: booking.date,
          timeSlot: booking.time_slot,
          title: booking.title,
          description: booking.description,
          participantEmails: participants.map(p => p.email),
          participantNames: participants.map(p => p.name),
        },
        requestId
      );
    }

    logger.info('✅ اعلان‌های رزرو موفقیت‌آمیز ارسال شدند', {
      requestId,
      context: {
        bookingId: booking.id,
        organizerEmail: organizer.email,
        participantCount: participants?.length || 0,
      },
    });
  } catch (error: any) {
    logger.error('❌ خطا در ارسال اعلان‌های رزرو', {
      requestId,
      context: {
        bookingId: booking.id,
        organizerEmail: organizer.email,
        error: error.message,
      },
      stack: error.stack,
    });
  }
}

/**
 * ارسال اعلان لغو رزرو
 */
export async function notifyBookingCancelled(
  booking: {
    id: string;
    title: string;
    date: string;
    time_slot: string;
    room_id: string;
  },
  organizer: {
    id: string;
    name: string;
    email: string;
  },
  room: {
    id: string;
    name: string;
  },
  requestId?: string
): Promise<void> {
  try {
    await sendBookingNotification(
      {
        eventType: 'booking-cancelled',
        bookingId: booking.id,
        organizerId: organizer.id,
        organizerName: organizer.name,
        organizerEmail: organizer.email,
        roomName: room.name,
        roomId: room.id,
        date: booking.date,
        timeSlot: booking.time_slot,
        title: booking.title,
      },
      requestId
    );
  } catch (error: any) {
    logger.error('❌ خطا در اعلام لغو رزرو', {
      requestId,
      context: {
        bookingId: booking.id,
        error: error.message,
      },
      stack: error.stack,
    });
  }
}
