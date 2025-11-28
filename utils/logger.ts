/**
 * Logger Utility
 * بہتر console logging کے ساتھ environment checks
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogOptions {
  context?: string;
  data?: any;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';

  private getTimestamp(): string {
    return new Date().toISOString();
  }

  private formatMessage(level: LogLevel, message: string, options?: LogOptions): string {
    const timestamp = this.getTimestamp();
    const context = options?.context ? ` [${options.context}]` : '';
    return `[${timestamp}]${context} ${message}`;
  }

  debug(message: string, options?: LogOptions): void {
    if (this.isDevelopment) {
      console.debug(this.formatMessage('debug', message, options), options?.data || '');
    }
  }

  info(message: string, options?: LogOptions): void {
    console.info(this.formatMessage('info', message, options), options?.data || '');
  }

  warn(message: string, options?: LogOptions): void {
    console.warn(this.formatMessage('warn', message, options), options?.data || '');
  }

  error(message: string, error?: Error | any, options?: LogOptions): void {
    console.error(this.formatMessage('error', message, options));
    if (error) {
      console.error('خطا:', error instanceof Error ? error.message : error);
      if (this.isDevelopment && error instanceof Error) {
        console.error('Stack:', error.stack);
      }
    }
  }

  /**
   * API calls کو log کریں
   */
  logApiCall(method: string, url: string, status: number, duration: number): void {
    const message = `${method} ${url} - ${status} (${duration}ms)`;
    status >= 400 ? this.warn(message, { context: 'API' }) : this.debug(message, { context: 'API' });
  }

  /**
   * Performance metric log کریں
   */
  logPerformance(label: string, duration: number): void {
    this.debug(`⏱️ ${label}: ${duration}ms`, { context: 'Performance' });
  }
}

export default new Logger();
