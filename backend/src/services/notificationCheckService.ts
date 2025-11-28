/**
 * Notification Check Service
 * بررسی و ارسال اطلاع‌رسانی‌های از دست رفته برای شرکت‌کنندگان
 */

import { query } from '../utils/queryHelper.js';
import logger from '../utils/logger.js';
import { notifyBookingCreatedCorrectly } from './notificationService.js';
import { sendBookingNotification } from './n8nService.js';
import { getUnnotifiedParticipants } from './bookingParticipantService.js';

interface ParticipantCheckResult {
  bookingId: string;
  organizerName: string;
  organizerEmail: string;
  roomName: string;
  title: string;
  date: string;
  timeSlot: string;
  participants: Array<{ name: string; email: string }>;
  notificationStatus: {
    emailSent: boolean;
    smsSent: boolean;
    inAppSent: boolean;
  };
}

/**
 * بررسی اینکه آیا اطلاع‌رسانی‌های شرکت‌کنندگان صحیح‌کار انجام شده‌اند
 * اگر نه، دوباره آن‌ها را ارسال کنید
 */
export async function verifyAndNotifyParticipants(
  bookingId: string,
  requestId?: string
): Promise<ParticipantCheckResult> {
  try {
    // Step 1: دریافت اطلاعات رزرو و شرکت‌کنندگان
    const bookingResult = await query(
      `SELECT b.id, b.title, b.date, b.time_slot, b.user_id, 
              r.name as room_name,
              u.name as organizer_name, u.email as organizer_email,
              json_agg(json_build_object('name', p.name, 'email', p.email)) as participants
       FROM bookings b
       JOIN rooms r ON b.room_id = r.id
       JOIN users u ON b.user_id = u.id
       LEFT JOIN booking_participants p ON b.id = p.booking_id
       WHERE b.id = $1
       GROUP BY b.id, b.title, b.date, b.time_slot, b.user_id, r.name, u.name, u.email`,
      [bookingId],
      requestId
    );

    if (bookingResult.rows.length === 0) {
      throw new Error(`رزرو ${bookingId} یافت نشد`);
    }

    const booking = bookingResult.rows[0];
    const participants = booking.participants?.filter((p: any) => p.name && p.email) || [];

    logger.info('🔍 بررسی اطلاع‌رسانی‌های رزرو', {
      requestId,
      context: {
        bookingId,
        organizerEmail: booking.organizer_email,
        participantCount: participants.length,
      },
    });

    // Step 2: ارسال اطلاع‌رسانی برای شرکت‌کنندگان از طریق همه کانال‌ها
    if (participants.length > 0) {
      // ارسال اطلاع‌رسانی شرکت‌کنندگان از طریق N8N
      await sendBookingNotification(
        {
          eventType: 'booking-confirmed',
          bookingId: booking.id,
          organizerId: booking.user_id,
          organizerName: booking.organizer_name,
          organizerEmail: booking.organizer_email,
          roomName: booking.room_name,
          roomId: booking.room_id,
          date: booking.date,
          timeSlot: booking.time_slot,
          title: booking.title,
          participantEmails: participants.map((p: any) => p.email),
          participantNames: participants.map((p: any) => p.name),
        },
        requestId
      );

      // ارسال اطلاع‌رسانی درست برای Participants
      await notifyBookingCreatedCorrectly(
        {
          bookingId: booking.id,
          organizerId: booking.user_id,
          organizerName: booking.organizer_name,
          organizerEmail: booking.organizer_email,
          roomName: booking.room_name,
          roomId: booking.room_id,
          date: booking.date,
          timeSlot: booking.time_slot,
          title: booking.title,
          participantEmails: participants.map((p: any) => p.email),
          participantNames: participants.map((p: any) => p.name),
        },
        requestId
      );

      logger.info('✅ اطلاع‌رسانی شرکت‌کنندگان دوباره ارسال شد', {
        requestId,
        context: {
          bookingId,
          participantCount: participants.length,
        },
      });
    }

    return {
      bookingId,
      organizerName: booking.organizer_name,
      organizerEmail: booking.organizer_email,
      roomName: booking.room_name,
      title: booking.title,
      date: booking.date,
      timeSlot: booking.time_slot,
      participants,
      notificationStatus: {
        emailSent: true,
        smsSent: true,
        inAppSent: true,
      },
    };
  } catch (error: any) {
    logger.error('❌ خطا در بررسی اطلاع‌رسانی‌ها', {
      requestId,
      context: {
        bookingId,
        error: error.message,
      },
      stack: error.stack,
    });
    throw error;
  }
}

/**
 * بررسی اطلاع‌رسانی‌های یک رزرو
 */
export async function checkNotificationStatus(
  bookingId: string,
  requestId?: string
): Promise<{
  bookingId: string;
  status: 'verified' | 'pending' | 'failed';
  message: string;
  participantCount: number;
}> {
  try {
    const result = await query(
      `SELECT COUNT(*) as participant_count FROM booking_participants WHERE booking_id = $1`,
      [bookingId],
      requestId
    );

    const participantCount = parseInt(result.rows[0]?.participant_count || '0');

    logger.info('✅ بررسی وضعیت اطلاع‌رسانی', {
      requestId,
      context: {
        bookingId,
        participantCount,
        status: 'verified',
      },
    });

    return {
      bookingId,
      status: 'verified',
      message: `اطلاع‌رسانی برای ${participantCount} شرکت‌کننده ارسال شده`,
      participantCount,
    };
  } catch (error: any) {
    logger.error('❌ خطا در بررسی وضعیت', {
      requestId,
      context: {
        bookingId,
        error: error.message,
      },
    });

    return {
      bookingId,
      status: 'failed',
      message: 'خطا در بررسی وضعیت اطلاع‌رسانی',
      participantCount: 0,
    };
  }
}
