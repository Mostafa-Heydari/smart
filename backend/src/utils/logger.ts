import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir = path.join(__dirname, '../../logs');

// تأکید از وجود دایرکتوری logs
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL',
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  requestId?: string;
  message: string;
  context?: Record<string, any>;
  stack?: string;
  duration?: number;
}

/**
 * سیستم Logging جامع
 * 
 * فیچرها:
 * - Structured logging
 * - سطح‌های مختلف Log
 * - ذخیره‌سازی در فایل
 * - File rotation روزانه
 * - Context و request tracking
 */
class Logger {
  private serviceName: string;

  constructor(serviceName: string = 'SmartRoom') {
    this.serviceName = serviceName;
  }

  private getTimestamp(): string {
    return new Date().toISOString();
  }

  private getLogFile(): string {
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0];
    return path.join(logsDir, `app-${dateStr}.log`);
  }

  private writeToFile(entry: LogEntry): void {
    try {
      const logFile = this.getLogFile();
      const logLine = JSON.stringify(entry) + '\n';
      fs.appendFileSync(logFile, logLine, 'utf8');
    } catch (error) {
      console.error('خطا در نوشتن لاگ:', error);
    }
  }

  private format(entry: LogEntry): string {
    const { timestamp, level, requestId, message, context, stack } = entry;
    const requestIdStr = requestId ? ` [${requestId}]` : '';
    const contextStr = context ? ` ${JSON.stringify(context)}` : '';
    const stackStr = stack ? `\n${stack}` : '';
    
    return `[${timestamp}] ${level}${requestIdStr} - ${message}${contextStr}${stackStr}`;
  }

  private log(level: LogLevel, message: string, context?: any): void {
    const entry: LogEntry = {
      timestamp: this.getTimestamp(),
      level,
      message,
      context: context?.context,
      requestId: context?.requestId,
      stack: context?.stack,
      duration: context?.duration,
    };

    // چاپ در console
    const formatted = this.format(entry);
    const consoleMethod = level === LogLevel.ERROR || level === LogLevel.CRITICAL 
      ? 'error' 
      : level === LogLevel.WARN 
      ? 'warn' 
      : 'log';
    (console as any)[consoleMethod](formatted);

    // ذخیره در فایل
    this.writeToFile(entry);
  }

  debug(message: string, context?: any): void {
    // Always log debug for diagnostics during local development
    this.log(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: any): void {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: any): void {
    this.log(LogLevel.WARN, message, context);
  }

  error(message: string, context?: any): void {
    this.log(LogLevel.ERROR, message, context);
  }

  critical(message: string, context?: any): void {
    this.log(LogLevel.CRITICAL, message, context);
  }

  /**
   * لاگ کردن درخواست HTTP
   */
  logRequest(
    requestId: string,
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    userId?: string
  ): void {
    this.info(`${method} ${path} - ${statusCode}`, {
      requestId,
      context: { method, path, statusCode, duration, userId },
      duration,
    });
  }

  /**
   * لاگ کردن خطای database
   */
  logDatabaseError(
    requestId: string,
    query: string,
    error: Error,
    params?: any[]
  ): void {
    this.error(`Database Error: ${error.message}`, {
      requestId,
      context: { query, params, error: error.message },
      stack: error.stack,
    });
  }

  /**
   * لاگ کردن عملیات مهم
   */
  logAudit(
    requestId: string,
    userId: string,
    action: string,
    entityType: string,
    entityId: string,
    details?: Record<string, any>
  ): void {
    this.info(`AUDIT: ${action} on ${entityType}`, {
      requestId,
      context: { userId, action, entityType, entityId, ...details },
    });
  }

  /**
   * لاگ کردن performance metrics
   */
  logPerformance(
    requestId: string,
    operation: string,
    duration: number,
    threshold?: number
  ): void {
    const level = threshold && duration > threshold ? LogLevel.WARN : LogLevel.DEBUG;
    const message = `Performance: ${operation} took ${duration}ms`;
    
    this.log(level, message, {
      requestId,
      context: { operation, duration },
      duration,
    });
  }

  /**
   * لاگ کردن خطای auth
   */
  logAuthError(
    requestId: string,
    reason: string,
    context?: Record<string, any>
  ): void {
    this.warn(`AUTH_ERROR: ${reason}`, {
      requestId,
      context: { reason, ...context },
    });
  }
}

export default new Logger();

/**
 * Middleware برای logging درخواست‌ها
 */
export function createRequestLogger() {
  return (req: any, res: any, next: any) => {
    const start = Date.now();
    const requestId = req.id || 'unknown';

    res.on('finish', () => {
      const duration = Date.now() - start;
      const logger = new Logger();
      logger.logRequest(
        requestId,
        req.method,
        req.path,
        res.statusCode,
        duration,
        req.userId
      );

      // هشدار اگر درخواست خیلی کند بود
      if (duration > 5000) {
        logger.logPerformance(requestId, `${req.method} ${req.path}`, duration, 5000);
      }
    });

    next();
  };
}

