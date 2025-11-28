/**
 * EMAIL SERVICE - سرویس ارسال ایمیل
 * استفاده از Nodemailer + قالب‌های HTML ثابت + امضا ثابت
 */

import nodemailer from 'nodemailer';
import logger from '../utils/logger';
import { EMAIL_TEMPLATES } from '../config/emailTemplates';
import { EMAIL_SIGNATURE_CONFIG } from '../config/emailSignature';

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  cc?: string[];
  bcc?: string[];
  replyTo?: string;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private isConfigured: boolean = false;
  private config: EmailConfig | null = null;

  /**
   * تنظیم سرویس ایمیل
   */
  configure(emailConfig: EmailConfig): void {
    try {
      this.config = emailConfig;
      this.transporter = nodemailer.createTransport(emailConfig);
      this.isConfigured = true;
      logger.info('Email service configured successfully', {
        context: { host: emailConfig.host, port: emailConfig.port }
      });
    } catch (error) {
      logger.error('Failed to configure email service', {
        context: { error: String(error) }
      });
    }
  }

  /**
   * ارسال ایمیل تأیید ثبت‌نام
   */
  async sendConfirmRegistration(
    email: string,
    userName: string,
    tempPassword: string
  ): Promise<boolean> {
    try {
      if (!this.isConfigured) {
        logger.warn('Email service not configured, skipping email send', {
          context: { email, type: 'confirmRegistration' }
        });
        return false;
      }

      const html = EMAIL_TEMPLATES.confirmRegistration(userName, email, tempPassword);
      
      await this.send({
        to: email,
        subject: '✅ خوش آمدید - حساب کاربری شما ایجاد شد',
        html
      });

      logger.info('Confirmation email sent', {
        context: { email, userName }
      });

      return true;
    } catch (error) {
      logger.error('Failed to send confirmation email', {
        context: { email, error: String(error) },
        stack: error instanceof Error ? error.stack : undefined
      });
      return false;
    }
  }

  /**
   * ارسال ایمیل تأیید بکنگ
   */
  async sendConfirmBooking(
    email: string,
    userName: string,
    roomName: string,
    date: string,
    time: string,
    duration: number
  ): Promise<boolean> {
    try {
      if (!this.isConfigured) {
        logger.warn('Email service not configured, skipping email send', {
          context: { email, type: 'confirmBooking' }
        });
        return false;
      }

      const html = EMAIL_TEMPLATES.confirmBooking(userName, roomName, date, time, duration);
      
      await this.send({
        to: email,
        subject: `✅ بکنگ تأیید شد - ${roomName}`,
        html
      });

      logger.info('Booking confirmation email sent', {
        context: { email, roomName, date, time }
      });

      return true;
    } catch (error) {
      logger.error('Failed to send booking confirmation email', {
        context: { email, error: String(error) },
        stack: error instanceof Error ? error.stack : undefined
      });
      return false;
    }
  }

  /**
   * ارسال ایمیل رد بکنگ
   */
  async sendRejectBooking(
    email: string,
    userName: string,
    roomName: string,
    date: string,
    reason: string
  ): Promise<boolean> {
    try {
      if (!this.isConfigured) {
        logger.warn('Email service not configured, skipping email send', {
          context: { email, type: 'rejectBooking' }
        });
        return false;
      }

      const html = EMAIL_TEMPLATES.rejectBooking(userName, roomName, date, reason);
      
      await this.send({
        to: email,
        subject: `❌ درخواست رزرو رد شد - ${roomName}`,
        html
      });

      logger.info('Booking rejection email sent', {
        context: { email, roomName, date }
      });

      return true;
    } catch (error) {
      logger.error('Failed to send rejection email', {
        context: { email, error: String(error) },
        stack: error instanceof Error ? error.stack : undefined
      });
      return false;
    }
  }

  /**
   * ارسال ایمیل یادآوری
   */
  async sendReminderBooking(
    email: string,
    userName: string,
    roomName: string,
    date: string,
    time: string
  ): Promise<boolean> {
    try {
      if (!this.isConfigured) {
        logger.warn('Email service not configured, skipping email send', {
          context: { email, type: 'reminderBooking' }
        });
        return false;
      }

      const html = EMAIL_TEMPLATES.reminderBooking(userName, roomName, date, time);
      
      await this.send({
        to: email,
        subject: `🔔 یادآوری - جلسه فردا در ${roomName}`,
        html
      });

      logger.info('Reminder email sent', {
        context: { email, roomName, date, time }
      });

      return true;
    } catch (error) {
      logger.error('Failed to send reminder email', {
        context: { email, error: String(error) },
        stack: error instanceof Error ? error.stack : undefined
      });
      return false;
    }
  }

  /**
   * ارسال ایمیل بازنشانی رمز عبور
   */
  async sendResetPassword(
    email: string,
    userName: string,
    resetLink: string,
    expiryTime: string = '۲۴ ساعت'
  ): Promise<boolean> {
    try {
      if (!this.isConfigured) {
        logger.warn('Email service not configured, skipping email send', {
          context: { email, type: 'resetPassword' }
        });
        return false;
      }

      const html = EMAIL_TEMPLATES.resetPassword(userName, resetLink, expiryTime);
      
      await this.send({
        to: email,
        subject: '🔐 بازنشانی رمز عبور',
        html
      });

      logger.info('Password reset email sent', {
        context: { email }
      });

      return true;
    } catch (error) {
      logger.error('Failed to send password reset email', {
        context: { email, error: String(error) },
        stack: error instanceof Error ? error.stack : undefined
      });
      return false;
    }
  }

  /**
   * ارسال ایمیل دسته‌ای اطلاع‌رسانی
   */
  async sendBulkNotification(
    emails: string[],
    subject: string,
    html: string,
    context?: { [key: string]: string }
  ): Promise<{ success: number; failed: number }> {
    let successCount = 0;
    let failedCount = 0;

    for (const email of emails) {
      try {
        if (!this.isConfigured) {
          logger.warn('Email service not configured', {
            context: { email, type: 'bulkNotification' }
          });
          failedCount++;
          continue;
        }

        let personalizedHtml = html;
        if (context) {
          Object.entries(context).forEach(([key, value]) => {
            personalizedHtml = personalizedHtml.replace(
              new RegExp(`{{${key}}}`, 'g'),
              value
            );
          });
        }

        await this.send({
          to: email,
          subject,
          html: personalizedHtml
        });

        successCount++;
        logger.debug('Bulk notification sent', {
          context: { email }
        });
      } catch (error) {
        failedCount++;
        logger.error('Failed to send bulk notification', {
          context: { email, error: String(error) }
        });
      }
    }

    logger.info('Bulk notification completed', {
      context: { total: emails.length, success: successCount, failed: failedCount }
    });

    return { success: successCount, failed: failedCount };
  }

  /**
   * ارسال ایمیل عمومی
   */
  private async send(options: SendEmailOptions): Promise<void> {
    if (!this.transporter) {
      throw new Error('Email service not configured');
    }

    const mailOptions = {
      from: this.config!.auth.user,
      ...options
    };

    await this.transporter.sendMail(mailOptions);
  }

  /**
   * تست ارتباط با سرور ایمیل
   */
  async testConnection(): Promise<boolean> {
    if (!this.transporter) {
      logger.error('Email service not configured');
      return false;
    }

    try {
      await this.transporter.verify();
      logger.info('Email connection verified successfully');
      return true;
    } catch (error) {
      logger.error('Email connection verification failed', {
        context: { error: String(error) }
      });
      return false;
    }
  }

  /**
   * دریافت تنظیمات فعلی (بدون رمز)
   */
  getConfig(): EmailConfig | null {
    if (!this.config) {
      return null;
    }

    return {
      ...this.config,
      auth: {
        ...this.config.auth,
        pass: '***'
      }
    };
  }

  /**
   * دریافت اطلاعات امضا (فقط خواندن)
   */
  getSignatureInfo(): typeof EMAIL_SIGNATURE_CONFIG {
    return EMAIL_SIGNATURE_CONFIG;
  }
}

// صادور کردن instance
export const emailService = new EmailService();

export default emailService;

