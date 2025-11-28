/**
 * SMS Service
 * Supports multiple SMS providers:
 * 1. Kavenegar (Iran)
 * 2. Farapayamak (Iran)
 * 3. Custom API
 */

import axios from 'axios';

export type SMSProvider = 'kavenegar' | 'farapayamak' | 'custom';

export interface SMSConfig {
  provider: SMSProvider;
  apiKey?: string;
  senderId?: string;
  customApiUrl?: string;
  enabled: boolean;
}

export interface SendSMSOptions {
  to: string | string[];
  message: string;
  senderId?: string;
}

class SMSService {
  private config: SMSConfig;

  constructor() {
    this.config = this.loadConfigFromEnv();
  }

  /**
   * Load SMS config from environment variables
   */
  private loadConfigFromEnv(): SMSConfig {
    const provider = (process.env.SMS_PROVIDER || 'kavenegar') as SMSProvider;

    return {
      provider,
      apiKey: process.env.SMS_API_KEY,
      senderId: process.env.SMS_SENDER_ID,
      customApiUrl: process.env.SMS_CUSTOM_API_URL,
      enabled: process.env.ENABLE_SMS_NOTIFICATIONS !== 'false',
    };
  }

  /**
   * Send SMS via Kavenegar
   */
  private async sendViaKavenegar(options: SendSMSOptions): Promise<boolean> {
    if (!this.config.apiKey) {
      console.error('❌ Kavenegar API Key not configured');
      return false;
    }

    try {
      const phoneNumbers = Array.isArray(options.to) ? options.to.join(',') : options.to;

      const response = await axios.get('https://api.kavenegar.com/v1/' + this.config.apiKey + '/sms/send.json', {
        params: {
          receptor: phoneNumbers,
          message: options.message,
          sender: this.config.senderId || 'SENDER',
        },
      });

      if (response.data.result && response.data.result[0]?.status === 1) {
        console.log(`✅ SMS sent via Kavenegar to ${phoneNumbers}`);
        return true;
      } else {
        console.error('❌ Kavenegar API error:', response.data);
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to send SMS via Kavenegar:', error);
      return false;
    }
  }

  /**
   * Send SMS via Farapayamak
   */
  private async sendViaFarapayamak(options: SendSMSOptions): Promise<boolean> {
    if (!this.config.apiKey) {
      console.error('❌ Farapayamak API Key not configured');
      return false;
    }

    try {
      const phoneNumbers = Array.isArray(options.to) ? options.to : [options.to];

      // Farapayamak requires separate request for each number
      for (const phone of phoneNumbers) {
        const response = await axios.post('https://ippanel.com/api/select', {
          op: 'send',
          user: this.config.apiKey,
          pass: this.config.senderId, // Farapayamak uses pass as sender
          fromNum: this.config.senderId,
          toNum: phone,
          message: options.message,
        });

        if (!response.data || response.data.status !== 1) {
          console.warn(`⚠️ Farapayamak warning for ${phone}:`, response.data);
        }
      }

      console.log(`✅ SMS sent via Farapayamak to ${phoneNumbers.join(', ')}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send SMS via Farapayamak:', error);
      return false;
    }
  }

  /**
   * Send SMS via custom API
   */
  private async sendViaCustom(options: SendSMSOptions): Promise<boolean> {
    if (!this.config.customApiUrl) {
      console.error('❌ Custom SMS API URL not configured');
      return false;
    }

    try {
      const phoneNumbers = Array.isArray(options.to) ? options.to : [options.to];

      const response = await axios.post(this.config.customApiUrl, {
        apiKey: this.config.apiKey,
        to: phoneNumbers,
        message: options.message,
        senderId: this.config.senderId,
      });

      console.log(`✅ SMS sent via custom API to ${phoneNumbers.join(', ')}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send SMS via custom API:', error);
      return false;
    }
  }

  /**
   * Send SMS through configured provider
   */
  async send(options: SendSMSOptions): Promise<boolean> {
    if (!this.config.enabled) {
      console.warn('⚠️ SMS notifications are disabled');
      return false;
    }

    try {
      switch (this.config.provider) {
        case 'kavenegar':
          return await this.sendViaKavenegar(options);

        case 'farapayamak':
          return await this.sendViaFarapayamak(options);

        case 'custom':
          return await this.sendViaCustom(options);

        default:
          console.error(`❌ Unknown SMS provider: ${this.config.provider}`);
          return false;
      }
    } catch (error) {
      console.error('❌ SMS service error:', error);
      return false;
    }
  }

  /**
   * Send SMS to multiple recipients
   */
  async sendBulk(
    recipients: string[],
    message: string
  ): Promise<{ success: boolean; sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    for (const recipient of recipients) {
      const result = await this.send({ to: recipient, message });
      if (result) {
        sent++;
      } else {
        failed++;
      }
    }

    return { success: failed === 0, sent, failed };
  }

  /**
   * Test SMS configuration
   */
  async testConnection(): Promise<{ success: boolean; message: string }> {
    if (!this.config.enabled) {
      return { success: false, message: 'SMS notifications are disabled' };
    }

    try {
      // Send test message to a test number (provider-specific)
      const testNumber = '+989000000000'; // Generic Iranian test number

      const result = await this.send({
        to: testNumber,
        message: 'تست سرویس پیامک - Test SMS Service',
      });

      if (result) {
        return { success: true, message: `✅ Connected to ${this.config.provider} successfully` };
      } else {
        return { success: false, message: `❌ Failed to send test SMS via ${this.config.provider}` };
      }
    } catch (error: any) {
      return { success: false, message: `❌ Connection failed: ${error.message}` };
    }
  }

  /**
   * Get current configuration (non-sensitive)
   */
  getConfig(): Partial<SMSConfig> {
    return {
      provider: this.config.provider,
      senderId: this.config.senderId,
      enabled: this.config.enabled,
    };
  }
}

// Export singleton instance
export const smsService = new SMSService();

