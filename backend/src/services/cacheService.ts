import logger from '../utils/logger.js';

/**
 * In-Memory Cache Service
 * برای محیط‌های کوچک و متوسط
 * می‌توان به Redis migrate کرد
 */

interface CacheItem<T> {
  data: T;
  expires: number;
  hits: number;
  created: number;
}

class CacheService {
  private cache: Map<string, CacheItem<any>> = new Map();
  private maxSize: number = 1000;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    // تمیز‌کاری خودکار هر 10 دقیقه
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 10 * 60 * 1000);
  }

  /**
   * قرار دادن مقدار در cache
   */
  set<T>(
    key: string,
    data: T,
    ttlSeconds: number = 300, // 5 دقیقه پیش‌فرض
    requestId?: string
  ): void {
    try {
      // حذف items قدیمی اگر cache پر شد
      if (this.cache.size >= this.maxSize) {
        this.evictLRU();
      }

      this.cache.set(key, {
        data,
        expires: Date.now() + ttlSeconds * 1000,
        hits: 0,
        created: Date.now(),
      });

      logger.debug(`Cache set: ${key}`, {
        requestId,
        context: { ttl: ttlSeconds, cacheSize: this.cache.size },
      });
    } catch (error: any) {
      logger.warn(`Cache set error: ${error.message}`, {
        requestId,
        context: { key, error: error.message },
      });
    }
  }

  /**
   * گرفتن مقدار از cache
   */
  get<T>(key: string, requestId?: string): T | null {
    try {
      const item = this.cache.get(key);

      if (!item) {
        logger.debug(`Cache miss: ${key}`, { requestId });
        return null;
      }

      // بررسی انقضا
      if (item.expires < Date.now()) {
        this.cache.delete(key);
        logger.debug(`Cache expired: ${key}`, { requestId });
        return null;
      }

      // به‌روزرسانی hits
      item.hits++;

      logger.debug(`Cache hit: ${key}`, {
        requestId,
        context: { hits: item.hits },
      });

      return item.data as T;
    } catch (error: any) {
      logger.warn(`Cache get error: ${error.message}`, {
        requestId,
        context: { key, error: error.message },
      });
      return null;
    }
  }

  /**
   * حذف key از cache
   */
  delete(key: string, requestId?: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      logger.debug(`Cache deleted: ${key}`, { requestId });
    }
    return deleted;
  }

  /**
   * حذف pattern‌های مشابه
   */
  deletePattern(pattern: string, requestId?: string): number {
    const regex = new RegExp(pattern);
    let count = 0;

    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
        count++;
      }
    }

    if (count > 0) {
      logger.debug(`Cache deleted pattern: ${pattern}`, {
        requestId,
        context: { count },
      });
    }

    return count;
  }

  /**
   * خالی کردن کل cache
   */
  clear(requestId?: string): void {
    const size = this.cache.size;
    this.cache.clear();
    logger.info(`Cache cleared`, {
      requestId,
      context: { itemsCleared: size },
    });
  }

  /**
   * حذف Least Recently Used item
   */
  private evictLRU(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    for (const [key, item] of this.cache) {
      if (item.created < oldestTime) {
        oldestTime = item.created;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
      logger.debug(`Cache evicted LRU: ${oldestKey}`);
    }
  }

  /**
   * تمیز‌کاری items منقضی
   */
  private cleanup(): void {
    const now = Date.now();
    let count = 0;

    for (const [key, item] of this.cache) {
      if (item.expires < now) {
        this.cache.delete(key);
        count++;
      }
    }

    if (count > 0) {
      logger.debug(`Cache cleanup completed`, {
        context: { itemsRemoved: count, cacheSize: this.cache.size },
      });
    }
  }

  /**
   * گرفتن آمار cache
   */
  getStats() {
    let totalHits = 0;
    let totalSize = 0;

    for (const item of this.cache.values()) {
      totalHits += item.hits;
      totalSize += JSON.stringify(item.data).length;
    }

    return {
      itemCount: this.cache.size,
      totalHits,
      approximateSizeKB: Math.round(totalSize / 1024),
      maxSize: this.maxSize,
      utilization: Math.round((this.cache.size / this.maxSize) * 100),
    };
  }

  /**
   * متوقف کردن cleanup
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.cache.clear();
  }
}

export default new CacheService();

/**
 * Decorator برای caching خودکار
 */
export function Cacheable(ttlSeconds: number = 300, keyPrefix?: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const cacheKey = `${keyPrefix || propertyKey}:${JSON.stringify(args)}`;
      
      // بررسی cache
      const cached = new CacheService().get(cacheKey);
      if (cached !== null) {
        return cached;
      }

      // اجرای method
      const result = await originalMethod.apply(this, args);

      // ذخیره در cache
      new CacheService().set(cacheKey, result, ttlSeconds);

      return result;
    };

    return descriptor;
  };
}

