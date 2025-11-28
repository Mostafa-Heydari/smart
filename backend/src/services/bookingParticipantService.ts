/**
 * Booking Participants Service
 * مدیریت شرکت‌کنندگان رزرو‌ها
 */

import { query, transaction, queryInTransaction } from '../utils/queryHelper.js';
import logger from '../utils/logger.js';

export interface BookingParticipant {
  id: string;
  bookingId: string;
  name: string;
  email: string;
  phone?: string;
  status: 'invited' | 'accepted' | 'declined' | 'maybe';
  emailSent: boolean;
  smsSent: boolean;
  inAppNotified: boolean;
  responseAt?: string;
  createdAt: string;
}

/**
 * اضافه کردن شرکت‌کننده به رزرو
 */
export async function addParticipant(
  bookingId: string,
  participant: {
    name: string;
    email: string;
    phone?: string;
  },
  requestId?: string
): Promise<BookingParticipant> {
  try {
    const result = await query(
      `INSERT INTO booking_participants (booking_id, name, email, phone, status)
       VALUES ($1, $2, $3, $4, 'invited')
       RETURNING id, booking_id as "bookingId", name, email, phone, status,
                 email_sent as "emailSent", sms_sent as "smsSent", 
                 in_app_notified as "inAppNotified", response_at as "responseAt",
                 created_at as "createdAt"`,
      [bookingId, participant.name, participant.email, participant.phone || null],
      requestId
    );

    logger.info('✅ شرکت‌کننده اضافه شد', {
      requestId,
      context: {
        bookingId,
        participantEmail: participant.email,
      },
    });

    return result.rows[0];
  } catch (error: any) {
    logger.error('❌ خطا در اضافه کردن شرکت‌کننده', {
      requestId,
      context: {
        bookingId,
        participantEmail: participant.email,
        error: error.message,
      },
    });
    throw error;
  }
}

/**
 * دریافت شرکت‌کنندگان یک رزرو
 */
export async function getBookingParticipants(
  bookingId: string,
  requestId?: string
): Promise<BookingParticipant[]> {
  try {
    const result = await query(
      `SELECT id, booking_id as "bookingId", name, email, phone, status,
              email_sent as "emailSent", sms_sent as "smsSent", 
              in_app_notified as "inAppNotified", response_at as "responseAt",
              created_at as "createdAt"
       FROM booking_participants
       WHERE booking_id = $1
       ORDER BY created_at ASC`,
      [bookingId],
      requestId
    );

    return result.rows;
  } catch (error: any) {
    logger.error('❌ خطا در دریافت شرکت‌کنندگان', {
      requestId,
      context: {
        bookingId,
        error: error.message,
      },
    });
    throw error;
  }
}

/**
 * حذف یک شرکت‌کننده
 */
export async function removeParticipant(
  participantId: string,
  requestId?: string
): Promise<boolean> {
  try {
    await query(
      'DELETE FROM booking_participants WHERE id = $1',
      [participantId],
      requestId
    );

    logger.info('✅ شرکت‌کننده حذف شد', {
      requestId,
      context: { participantId },
    });

    return true;
  } catch (error: any) {
    logger.error('❌ خطا در حذف شرکت‌کننده', {
      requestId,
      context: {
        participantId,
        error: error.message,
      },
    });
    throw error;
  }
}

/**
 * به‌روزرسانی وضعیت ارسال (Email, SMS, In-app)
 */
export async function updateNotificationStatus(
  participantId: string,
  notificationType: 'email' | 'sms' | 'in-app',
  sent: boolean = true,
  requestId?: string
): Promise<boolean> {
  try {
    let updateColumn = '';
    switch (notificationType) {
      case 'email':
        updateColumn = 'email_sent';
        break;
      case 'sms':
        updateColumn = 'sms_sent';
        break;
      case 'in-app':
        updateColumn = 'in_app_notified';
        break;
    }

    await query(
      `UPDATE booking_participants SET ${updateColumn} = $1 WHERE id = $2`,
      [sent, participantId],
      requestId
    );

    logger.info(`✅ وضعیت ${notificationType} به‌روزرسانی شد`, {
      requestId,
      context: {
        participantId,
        notificationType,
        sent,
      },
    });

    return true;
  } catch (error: any) {
    logger.error(`❌ خطا در به‌روزرسانی وضعیت ${notificationType}`, {
      requestId,
      context: {
        participantId,
        error: error.message,
      },
    });
    throw error;
  }
}

/**
 * دریافت شرکت‌کننده‌های ارسال‌نشده برای ایمیل
 */
export async function getUnnotifiedParticipants(
  bookingId: string,
  notificationType: 'email' | 'sms' | 'in-app',
  requestId?: string
): Promise<BookingParticipant[]> {
  try {
    let whereClause = '';
    switch (notificationType) {
      case 'email':
        whereClause = 'email_sent = false';
        break;
      case 'sms':
        whereClause = 'sms_sent = false AND phone IS NOT NULL';
        break;
      case 'in-app':
        whereClause = 'in_app_notified = false';
        break;
    }

    const result = await query(
      `SELECT id, booking_id as "bookingId", name, email, phone, status,
              email_sent as "emailSent", sms_sent as "smsSent", 
              in_app_notified as "inAppNotified", response_at as "responseAt",
              created_at as "createdAt"
       FROM booking_participants
       WHERE booking_id = $1 AND ${whereClause}`,
      [bookingId],
      requestId
    );

    return result.rows;
  } catch (error: any) {
    logger.error(`❌ خطا در دریافت شرکت‌کندگان ارسال‌نشده (${notificationType})`, {
      requestId,
      context: {
        bookingId,
        error: error.message,
      },
    });
    throw error;
  }
}

/**
 * اضافه کردن چندین شرکت‌کننده به صورت گروهی
 */
export async function addParticipantsBulk(
  bookingId: string,
  participants: Array<{
    name: string;
    email: string;
    phone?: string;
  }>,
  requestId?: string
): Promise<BookingParticipant[]> {
  try {
    const result = await transaction(async (client, txId) => {
      const addedParticipants: BookingParticipant[] = [];

      for (const participant of participants) {
        const queryResult = await queryInTransaction(
          client,
          `INSERT INTO booking_participants (booking_id, name, email, phone, status)
           VALUES ($1, $2, $3, $4, 'invited')
           RETURNING id, booking_id as "bookingId", name, email, phone, status,
                     email_sent as "emailSent", sms_sent as "smsSent", 
                     in_app_notified as "inAppNotified", response_at as "responseAt",
                     created_at as "createdAt"`,
          [bookingId, participant.name, participant.email, participant.phone || null],
          txId
        );
        addedParticipants.push(queryResult.rows[0]);
      }

      return addedParticipants;
    }, requestId);

    logger.info('✅ شرکت‌کنندگان گروهی اضافه شدند', {
      requestId,
      context: {
        bookingId,
        count: participants.length,
      },
    });

    return result;
  } catch (error: any) {
    logger.error('❌ خطا در اضافه کردن شرکت‌کنندگان گروهی', {
      requestId,
      context: {
        bookingId,
        participantCount: participants.length,
        error: error.message,
      },
    });
    throw error;
  }
}
