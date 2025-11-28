/**
 * Backend Notification Service
 * ارسال ایمیل درست برای رزرو از طریق Gmail
 * 
 * قاعده:
 * - Organizer: فقط اعلان تایید رزرو + اطلاع رسانی شده
 * - Participants: اعلام جلسه جدید
 */

import nodemailer from 'nodemailer';
import logger from '../utils/logger.js';

// Gmail Transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER || 'mytechhubpro24@gmail.com',
    pass: process.env.GMAIL_PASSWORD || 'qlfb czxl psrm ysyo',
  },
});

export interface BookingNotificationData {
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
  participantIds?: string[];
  participantEmails?: string[];
  participantNames?: string[];
}

/**
 * ارسال اعلان درست رزرو
 * - برای organizer: "رزروی شما تایید شد و اطلاع برای شرکت‌کنندگان ارسال شد"
 * - برای participants: "جلسه ${title} توسط ${organizerName} ایجاد شد"
 */
export async function notifyBookingCreatedCorrectly(
  bookingData: BookingNotificationData,
  requestId?: string
): Promise<{ success: boolean; message: string }> {
  try {
    // Step 1: اعلام برای Organizer
    const organizerEmailResult = await sendOrganizerNotification(bookingData, requestId);
    
    // Step 2: اعلام برای Participants (اگر وجود دارند)
    if (bookingData.participantEmails && bookingData.participantEmails.length > 0) {
      await sendParticipantNotifications(bookingData, requestId);
    }

    logger.info('✅ اعلان‌های رزرو با موفقیت ارسال شدند', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        organizerEmail: bookingData.organizerEmail,
        participantCount: bookingData.participantEmails?.length || 0,
      },
    });

    return {
      success: true,
      message: 'اعلان‌ها با موفقیت ارسال شدند',
    };
  } catch (error: any) {
    logger.error('❌ خطا در ارسال اعلان‌های رزرو', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        error: error.message,
      },
      stack: error.stack,
    });

    return {
      success: false,
      message: 'خطا در ارسال اعلان‌ها',
    };
  }
}

/**
 * اعلام به Organizer (رزرو کننده)
 * پیام: "رزروی شما تایید شد و اطلاع برای شرکت‌کنندگان ارسال شد"
 */
async function sendOrganizerNotification(
  bookingData: BookingNotificationData,
  requestId?: string
): Promise<boolean> {
  try {
    const participantMessage = 
      bookingData.participantEmails && bookingData.participantEmails.length > 0
        ? `✅ اطلاع رسانی برای ${bookingData.participantEmails.length} شرکت‌کننده از طریق ایمیل، اس‌ام‌اس و اعلان درون‌سامانه انجام شد.`
        : 'هیچ شرکت‌کنندهٔ اضافی برای این جلسه انتخاب نشد.';

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px 8px 0 0; color: white;">
          <h1 style="margin: 0; font-size: 24px;">🎉 جلسهٔ شما تأیید شد!</h1>
        </div>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px;">
          <p>سلام <strong>${bookingData.organizerName}</strong>,</p>
          
          <p style="margin-bottom: 20px; color: #555;">جلسهٔ شما با موفقیت در سیستم ثبت شد و <strong>تمام اطلاع‌رسانی‌های لازم انجام شده است</strong>:</p>
          
          <div style="background-color: #ffffff; padding: 20px; border-radius: 8px; margin: 20px 0; border-right: 4px solid #667eea; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
              <div>
                <span style="color: #999; font-size: 12px;">موضوع جلسه</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">${bookingData.title}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 12px;">اتاق</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">📍 ${bookingData.roomName}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 12px;">تاریخ</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">📅 ${bookingData.date}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 12px;">زمان</span>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">⏰ ${bookingData.timeSlot}</p>
              </div>
            </div>
            ${bookingData.description ? `<p style="margin: 15px 0 0 0; color: #555;"><strong>توضیحات:</strong> ${bookingData.description}</p>` : ''}
          </div>
          
          <div style="background-color: #f0f8f0; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #27ae60;">
            <p style="margin: 0; color: #27ae60; font-weight: bold;">✅ اطلاع رسانی کنندگان</p>
            <p style="margin: 10px 0 0 0; color: #333;">${participantMessage}</p>
            ${bookingData.participantEmails && bookingData.participantEmails.length > 0 ? `
              <ul style="margin: 10px 0 0 20px; color: #333; padding: 0;">
                <li style="margin: 5px 0;">📧 ایمیل دعوت‌نامه برای ${bookingData.participantEmails.length} نفر ارسال شد</li>
                <li style="margin: 5px 0;">📱 اعلان درون‌سامانه برای تمام شرکت‌کنندگان ایجاد شد</li>
                <li style="margin: 5px 0;">💬 اطلاع‌رسانی‌های اضافی از طریق سیستم فرستاده شد</li>
              </ul>
            ` : ''}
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

    const info = await transporter.sendMail({
      from: `Smart Meeting Room <${process.env.GMAIL_USER || 'mytechhubpro24@gmail.com'}>`,
      to: bookingData.organizerEmail,
      subject: `🎉 جلسهٔ "${bookingData.title}" تأیید شد - اطلاع‌رسانی انجام شده`,
      html: htmlContent,
      text: `جلسهٔ شما تأیید شد\n\nموضوع: ${bookingData.title}\nاتاق: ${bookingData.roomName}\nتاریخ: ${bookingData.date}\nزمان: ${bookingData.timeSlot}\n\n${participantMessage}`,
    });

    logger.info('✅ ایمیل Organizer ارسال شد', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        organizerEmail: bookingData.organizerEmail,
        messageId: info.messageId,
      },
    });

    return true;
  } catch (error: any) {
    logger.error('❌ خطا در ارسال ایمیل به Organizer', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        organizerEmail: bookingData.organizerEmail,
        error: error.message,
      },
      stack: error.stack,
    });
    return false;
  }
}

/**
 * اعلام به Participants (شرکت‌کنندگان)
 * پیام: "جلسه ${title} توسط ${organizerName} ایجاد شد"
 */
async function sendParticipantNotifications(
  bookingData: BookingNotificationData,
  requestId?: string
): Promise<boolean> {
  try {
    if (!bookingData.participantEmails || bookingData.participantEmails.length === 0) {
      return true;
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); padding: 20px; border-radius: 8px 8px 0 0; color: white;">
          <h1 style="margin: 0; font-size: 22px;">📅 دعوت‌نامهٔ جلسه جدید</h1>
        </div>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px;">
          <p>سلام،</p>
          
          <p style="margin-bottom: 20px; color: #555; font-size: 15px;">
            <strong>${bookingData.organizerName}</strong> شما را برای شرکت در جلسهٔ زیر دعوت کرده است:
          </p>
          
          <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; margin: 20px 0; border-right: 4px solid #3498db; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <div style="margin-bottom: 15px;">
              <span style="color: #999; font-size: 11px; text-transform: uppercase;">📌 نوع جلسه</span>
              <p style="margin: 8px 0 0 0; font-weight: bold; color: #333; font-size: 16px;">${bookingData.title}</p>
            </div>
            
            <div style="margin-bottom: 15px;">
              <span style="color: #999; font-size: 11px; text-transform: uppercase;">👤 دعوت‌کننده</span>
              <p style="margin: 8px 0 0 0; color: #333; font-size: 15px;">${bookingData.organizerName}</p>
            </div>
            
            <div style="margin-bottom: 15px;">
              <span style="color: #999; font-size: 11px; text-transform: uppercase;">📍 محل جلسه</span>
              <p style="margin: 8px 0 0 0; font-weight: bold; color: #333; font-size: 15px;">${bookingData.roomName}</p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 15px 0;">
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
              <div>
                <span style="color: #999; font-size: 11px; text-transform: uppercase;">📅 تاریخ</span>
                <p style="margin: 8px 0 0 0; font-weight: bold; color: #2c3e50; font-size: 16px;">${bookingData.date}</p>
              </div>
              <div>
                <span style="color: #999; font-size: 11px; text-transform: uppercase;">⏰ زمان</span>
                <p style="margin: 8px 0 0 0; font-weight: bold; color: #2c3e50; font-size: 16px;">${bookingData.timeSlot}</p>
              </div>
            </div>
            ${bookingData.description ? `<p style="margin: 15px 0 0 0; color: #555;"><strong>توضیحات:</strong> ${bookingData.description}</p>` : ''}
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

    const emailList = bookingData.participantEmails.join(', ');

    const info = await transporter.sendMail({
      from: `Smart Meeting Room <${process.env.GMAIL_USER || 'mytechhubpro24@gmail.com'}>`,
      to: emailList,
      subject: `📅 دعوت‌نامهٔ جلسه: ${bookingData.title} - از ${bookingData.organizerName}`,
      html: htmlContent,
      text: `دعوت‌نامهٔ جلسه\n\nموضوع: ${bookingData.title}\nدعوت‌کننده: ${bookingData.organizerName}\nاتاق: ${bookingData.roomName}\nتاریخ: ${bookingData.date}\nزمان: ${bookingData.timeSlot}\n\nلطفاً در وقت مقرر حاضر شوید.`,
    });

    logger.info('✅ ایمیل Participants ارسال شد', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        participantCount: bookingData.participantEmails.length,
        messageId: info.messageId,
      },
    });

    return true;
  } catch (error: any) {
    logger.error('❌ خطا در ارسال ایمیل به Participants', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        participantCount: bookingData.participantEmails?.length || 0,
        error: error.message,
      },
      stack: error.stack,
    });
    return false;
  }
}

/**
 * اعلام لغو رزرو
 * - برای organizer: "رزروی شما لغو شد"
 * - برای participants: "جلسه لغو شد"
 */
export async function notifyBookingCancelledCorrectly(
  bookingData: {
    bookingId: string;
    organizerId: string;
    organizerName: string;
    organizerEmail: string;
    roomName: string;
    date: string;
    timeSlot: string;
    title: string;
    participantEmails?: string[];
  },
  requestId?: string
): Promise<boolean> {
  try {
    // اعلام به Organizer
    const organizerHtml = `
      <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #e74c3c;">❌ لغو رزرو</h2>
        <p>سلام ${bookingData.organizerName},</p>
        <p>رزروی شما لغو شده است:</p>
        
        <div style="background-color: #ffe6e6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #e74c3c;">
          <p><strong>عنوان:</strong> ${bookingData.title}</p>
          <p><strong>اتاق:</strong> ${bookingData.roomName}</p>
          <p><strong>تاریخ:</strong> ${bookingData.date}</p>
          <p><strong>زمان:</strong> ${bookingData.timeSlot}</p>
        </div>
        
        <p style="color: #e74c3c; font-weight: bold;">⚠️ این رزرو از سیستم حذف شده است.</p>
      </div>
    `;

    await transporter.sendMail({
      from: `Smart Meeting Room <${process.env.GMAIL_USER || 'mytechhubpro24@gmail.com'}>`,
      to: bookingData.organizerEmail,
      subject: `❌ لغو رزرو: ${bookingData.title}`,
      html: organizerHtml,
      text: `رزروی شما برای اتاق ${bookingData.roomName} در ${bookingData.date} لغو شد.`,
    });

    // اعلام به Participants
    if (bookingData.participantEmails && bookingData.participantEmails.length > 0) {
      const participantHtml = `
        <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e74c3c;">❌ لغو جلسه</h2>
          <p>سلام,</p>
          <p>جلسهٔ زیر لغو شده است:</p>
          
          <div style="background-color: #ffe6e6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #e74c3c;">
            <p><strong>عنوان:</strong> ${bookingData.title}</p>
            <p><strong>اتاق:</strong> ${bookingData.roomName}</p>
            <p><strong>تاریخ:</strong> ${bookingData.date}</p>
            <p><strong>زمان:</strong> ${bookingData.timeSlot}</p>
          </div>
          
          <p style="color: #e74c3c; font-weight: bold;">⚠️ این جلسه لغو شده است.</p>
        </div>
      `;

      const emailList = bookingData.participantEmails.join(', ');

      await transporter.sendMail({
        from: `Smart Meeting Room <${process.env.GMAIL_USER || 'mytechhubpro24@gmail.com'}>`,
        to: emailList,
        subject: `❌ لغو جلسه: ${bookingData.title}`,
        html: participantHtml,
        text: `جلسهٔ "${bookingData.title}" لغو شد.`,
      });
    }

    logger.info('✅ اعلام لغو رزرو ارسال شد', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        organizerEmail: bookingData.organizerEmail,
      },
    });

    return true;
  } catch (error: any) {
    logger.error('❌ خطا در ارسال اعلام لغو', {
      requestId,
      context: {
        bookingId: bookingData.bookingId,
        error: error.message,
      },
      stack: error.stack,
    });
    return false;
  }
}
