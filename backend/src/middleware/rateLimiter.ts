import { Request, Response, NextFunction } from 'express';

interface RateLimitConfig {
  windowMs: number; // مدت زمان به میلی‌ثانیه
  maxRequests: number; // حداکثر درخواست در آن مدت
}

interface ClientData {
  count: number;
  resetTime: number;
}

const clients = new Map<string, ClientData>();

/**
 * Rate limiter middleware
 * محدود کردن درخواست‌های هر IP یا user
 */
export function rateLimiter(config: RateLimitConfig) {
  return (req: Request, res: Response, next: NextFunction) => {
    // استفاده از IP address به عنوان key (یا userId برای احراز‌شدگان)
    const key = (req as any).userId || req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    let clientData = clients.get(key);

    if (!clientData) {
      // اولین درخواست
      clientData = { count: 1, resetTime: now + config.windowMs };
      clients.set(key, clientData);
    } else if (now > clientData.resetTime) {
      // reset
      clientData.count = 1;
      clientData.resetTime = now + config.windowMs;
    } else {
      // درخواست در سطح
      clientData.count++;

      if (clientData.count > config.maxRequests) {
        res.status(429).json({
          error: 'درخواست‌های زیادی برای مدت زمان کوتاهی',
          retryAfter: Math.ceil((clientData.resetTime - now) / 1000),
          timestamp: new Date().toISOString(),
        });
        return;
      }
    }

    res.set('X-RateLimit-Limit', config.maxRequests.toString());
    res.set('X-RateLimit-Remaining', (config.maxRequests - clientData.count).toString());
    res.set('X-RateLimit-Reset', new Date(clientData.resetTime).toISOString());

    next();
  };
}

/**
 * پاک‌کردن داده‌های قدیمی هر ۱۰ دقیقه
 */
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of clients.entries()) {
    if (now > data.resetTime) {
      clients.delete(key);
    }
  }
}, 10 * 60 * 1000);

export default rateLimiter;

