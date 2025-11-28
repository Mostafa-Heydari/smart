/**
 * Email Service
 * Supports multiple email providers:
 * 1. Gmail (Personal)
 * 2. Outlook (Organization)
 * 3. SendGrid
 * 4. Mailgun
 */

import nodemailer from 'nodemailer';

export type EmailProvider = 'gmail' | 'outlook' | 'sendgrid' | 'mailgun';

export interface EmailConfig {
  provider: EmailProvider;
  // Gmail/Outlook
  email?: string;
  password?: string;
  
  // SendGrid
  sendgridApiKey?: string;
  
  // Mailgun
  mailgunApiKey?: string;
  mailgunDomain?: string;
  
  // General
  fromName?: string;
  fromEmail?: string;
}

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailOptions {
  to: string[] | string;
  subject: string;
  html: string;
  text?: string;
  cc?: string[];
  bcc?: string[];
}

class EmailService {
  private config: EmailConfig | null = null;
  private transporter: any = null;

  /**
   * Initialize email service with configuration
   */
  setConfig(config: EmailConfig) {
    this.config = config;
    this.initializeTransporter();
  }

  /**
   * Get current configuration (for display in admin panel)
   */
  getConfig(): EmailConfig | null {
    return this.config ? {
      provider: this.config.provider,
      fromName: this.config.fromName,
      fromEmail: this.config.fromEmail,
      // Don't return sensitive data
    } as EmailConfig : null;
  }

  /**
   * Initialize the appropriate transporter based on provider
   */
  private initializeTransporter() {
    if (!this.config) return;

    try {
      switch (this.config.provider) {
        case 'gmail':
          this.transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
              user: this.config.email,
              pass: this.config.password,
            },
          });
          break;

        case 'outlook':
          this.transporter = nodemailer.createTransport({
            host: 'smtp-mail.outlook.com',
            port: 587,
            secure: false,
            auth: {
              user: this.config.email,
              pass: this.config.password,
            },
          });
          break;

        case 'sendgrid':
          this.transporter = nodemailer.createTransport({
            host: 'smtp.sendgrid.net',
            port: 587,
            auth: {
              user: 'apikey',
              pass: this.config.sendgridApiKey,
            },
          });
          break;

        case 'mailgun':
          this.transporter = nodemailer.createTransport({
            host: `smtp.mailgun.org`,
            port: 587,
            auth: {
              user: `postmaster@${this.config.mailgunDomain}`,
              pass: this.config.mailgunApiKey,
            },
          });
          break;

        default:
          throw new Error(`Unknown email provider: ${this.config.provider}`);
      }

      console.log(`✅ Email service initialized with ${this.config.provider}`);
    } catch (error) {
      console.error('❌ Failed to initialize email transporter:', error);
      this.transporter = null;
    }
  }

  /**
   * Send email
   */
  async sendEmail(options: SendEmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.transporter) {
      return {
        success: false,
        error: 'Email service not configured. Please configure email settings in admin panel.',
      };
    }

    try {
      const mailOptions = {
        from: `${this.config?.fromName || 'Meeting Room Manager'} <${this.config?.fromEmail || this.config?.email}>`,
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || '',
        cc: options.cc ? (Array.isArray(options.cc) ? options.cc.join(', ') : options.cc) : undefined,
        bcc: options.bcc ? (Array.isArray(options.bcc) ? options.bcc.join(', ') : options.bcc) : undefined,
      };

      const info = await this.transporter.sendMail(mailOptions);

      console.log(`✅ Email sent successfully to ${options.to}`);
      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (error: any) {
      console.error('❌ Failed to send email:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send email to multiple recipients
   */
  async sendBulkEmails(
    recipients: Array<{ email: string; name?: string }>,
    subject: string,
    html: string,
    text?: string
  ): Promise<{ success: boolean; sent: number; failed: number; errors: string[] }> {
    const results = {
      success: true,
      sent: 0,
      failed: 0,
      errors: [] as string[],
    };

    for (const recipient of recipients) {
      const result = await this.sendEmail({
        to: recipient.email,
        subject,
        html,
        text,
      });

      if (result.success) {
        results.sent++;
      } else {
        results.failed++;
        results.errors.push(`${recipient.email}: ${result.error}`);
        results.success = false;
      }
    }

    return results;
  }

  /**
   * Test email configuration
   */
  async testConnection(): Promise<{ success: boolean; message: string }> {
    if (!this.transporter) {
      return {
        success: false,
        message: 'Email service not configured',
      };
    }

    try {
      await this.transporter.verify();
      return {
        success: true,
        message: `✅ Connected to ${this.config?.provider} successfully`,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `❌ Connection failed: ${error.message}`,
      };
    }
  }
}

// Export singleton instance
export const emailService = new EmailService();

// Store config in localStorage (frontend) or process.env (backend)
export function loadEmailConfigFromEnv() {
  const provider = (process.env.EMAIL_PROVIDER || 'gmail') as EmailProvider;

  const config: EmailConfig = {
    provider,
    fromName: process.env.EMAIL_FROM_NAME || 'Meeting Room Manager',
    fromEmail: process.env.EMAIL_FROM_EMAIL,
  };

  switch (provider) {
    case 'gmail':
      config.email = process.env.GMAIL_EMAIL;
      config.password = process.env.GMAIL_PASSWORD;
      break;

    case 'outlook':
      config.email = process.env.OUTLOOK_EMAIL;
      config.password = process.env.OUTLOOK_PASSWORD;
      break;

    case 'sendgrid':
      config.sendgridApiKey = process.env.SENDGRID_API_KEY;
      break;

    case 'mailgun':
      config.mailgunApiKey = process.env.MAILGUN_API_KEY;
      config.mailgunDomain = process.env.MAILGUN_DOMAIN;
      break;
  }

  emailService.setConfig(config);
  return config;
}
