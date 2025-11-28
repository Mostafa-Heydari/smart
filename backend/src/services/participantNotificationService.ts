/**
 * Participant Notification Service
 * ارسال اطلاع‌رسانی‌های فوری به شرکت‌کنندگان
 */

import { query } from '../utils/queryHelper.js';
import logger from '../utils/logger.js';
import { smsService } from './smsService.js';
import nodemailer from 'nodemailer';

// Gmail Transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER || 'mytechhubpro24@gmail.com',
    pass: process.env.GMAIL_PASSWORD || 'qlfb czxl psrm ysyo',
  },
});

interface ParticipantNotificationRequest {
  bookingId: string;
  participantEmails: string[];
  participantPhones?: string[];
}

/**
 * ارسال اطلاع‌رسانی فوری به تمام شرکت‌کنندگان از طریق تمام کانال‌ها
 */
export async function sendUrgentParticipantNotifications(
  bookingId: string,
  requestId?: string
): Promise<{
  success: boolean;
  emailsSent: number;
  smsSent: number;
  message: string;
}> {
  try {
    // دریافت اطلاعات رزرو و شرکت‌کنندگان
    const bookingResult = await query(
      `SELECT b.id, b.title, b.date, b.time_slot, b.user_id,
              r.name as room_name,
              u.name as organizer_name, u.email as organizer_email,
              json_agg(json_build_object('name', p.name, 'email', p.email, 'phone', p.phone)) as participants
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

    if (participants.length === 0) {
      logger.warn('⚠️ هیچ شرکت‌کننده‌ای برای اطلاع رسانی یافت نشد', {
        requestId,
        context: { bookingId },
      });
      return {
        success: true,
        emailsSent: 0,
        smsSent: 0,
        message: 'هیچ شرکت‌کننده‌ای برای اطلاع‌رسانی یافت نشد',
      };
    }

    let emailsSent = 0;
    let smsSent = 0;

    // Step 1: ارسال ایمیل‌ها
    for (const participant of participants) {
      try {
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); padding: 20px; border-radius: 8px 8px 0 0; color: white;">
              <h1 style="margin: 0; font-size: 22px;">📅 یادآوری جلسه</h1>
            </div>
            
            <div style="background-color: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px;">
              <p>سلام <strong>${participant.name}</strong>,</p>
              
              <p style="margin-bottom: 20px; color: #555;">یادآوری: جلسهٔ <strong>"${booking.title}"</strong> توسط <strong>${booking.organizer_name}</strong> فراموش نشود!</p>
              
              <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; margin: 20px 0; border-right: 4px solid #3498db; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <div style="margin-bottom: 15px;">
                  <span style="color: #999; font-size: 11px;">📌 نوع جلسه</span>
                  <p style="margin: 8px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">${booking.title}</p>
                </div>
                
                <div style="margin-bottom: 15px;">
                  <span style="color: #999; font-size: 11px;">👤 برگزارکننده</span>
                  <p style="margin: 8px 0 0 0; color: #333; font-size: 15px;">${booking.organizer_name}</p>
                </div>
                
                <div style="margin-bottom: 15px;">
                  <span style="color: #999; font-size: 11px;">📍 محل</span>
                  <p style="margin: 8px 0 0 0; font-weight: bold; color: #333; font-size: 15px;">${booking.room_name}</p>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 15px 0;">
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                  <div>
                    <span style="color: #999; font-size: 11px;">📅 تاریخ</span>
                    <p style="margin: 8px 0 0 0; font-weight: bold; color: #2c3e50; font-size: 16px;">${booking.date}</p>
                  </div>
                  <div>
                    <span style="color: #999; font-size: 11px;">⏰ زمان</span>
                    <p style="margin: 8px 0 0 0; font-weight: bold; color: #2c3e50; font-size: 16px;">${booking.time_slot}</p>
                  </div>
                </div>
              </div>
              
              <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #ff9800;">
                <p style="margin: 0; color: #ff6f00; font-weight: bold;">⚠️ لطفاً در وقت مقرر حاضر شوید</p>
              </div>
            </div>
          </div>
        `;

        await transporter.sendMail({
          from: `Smart Meeting Room <${process.env.GMAIL_USER || 'mytechhubpro24@gmail.com'}>`,
          to: participant.email,
          subject: `📅 یادآوری جلسه: ${booking.title}`,
          html: emailHtml,
          text: `یادآوری جلسه\n\nموضوع: ${booking.title}\nبرگزارکننده: ${booking.organizer_name}\nاتاق: ${booking.room_name}\nتاریخ: ${booking.date}\nزمان: ${booking.time_slot}`,
        });

        emailsSent++;
        logger.info('✅ ایمیل یادآوری ارسال شد', {
          requestId,
          context: { bookingId, participantEmail: participant.email },
        });
      } catch (error: any) {
        logger.error('❌ خطا در ارسال ایمیل', {
          requestId,
          context: { participantEmail: participant.email, error: error.message },
        });
      }
    }

    // Step 2: ارسال اس‌ام‌اس (اگر شماره موجود باشد)
    const phonesWithNumbers = participants.filter((p: any) => p.phone);
    if (phonesWithNumbers.length > 0) {
      const smsMessage = `یادآوری: جلسهٔ "${booking.title}" در اتاق ${booking.room_name} در ${booking.date} ساعت ${booking.time_slot}`;
      
      for (const participant of phonesWithNumbers) {
        try {
          const result = await smsService.send({
            to: participant.phone,
            message: smsMessage,
          });
          if (result) {
            smsSent++;
          }
        } catch (error: any) {
          logger.warn('⚠️ خطا در ارسال اس‌ام‌اس', {
            requestId,
            context: { phone: participant.phone, error: error.message },
          });
        }
      }
    }

    logger.info('✅ اطلاع‌رسانی‌های فوری ارسال شدند', {
      requestId,
      context: {
        bookingId,
        emailsSent,
        smsSent,
        totalParticipants: participants.length,
      },
    });

    return {
      success: true,
      emailsSent,
      smsSent,
      message: `اطلاع‌رسانی برای ${emailsSent} شرکت‌کننده از طریق ایمیل ارسال شد${smsSent > 0 ? ` و ${smsSent} پیام اس‌ام‌اس` : ''}`,
    };
  } catch (error: any) {
    logger.error('❌ خطا در ارسال اطلاع‌رسانی‌های فوری', {
      requestId,
      context: {
        bookingId,
        error: error.message,
      },
      stack: error.stack,
    });

    return {
      success: false,
      emailsSent: 0,
      smsSent: 0,
      message: 'خطا در ارسال اطلاع‌رسانی‌ها',
    };
  }
}
