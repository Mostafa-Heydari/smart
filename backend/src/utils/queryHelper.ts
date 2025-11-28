import { Pool, PoolClient, QueryResult } from 'pg';
import logger from './logger.js';

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'smart_room_manager',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  logger.error('Unexpected pool error:', {
    context: { error: err.message },
    stack: err.stack,
  });
});

/**
 * Query wrapper با error handling و logging
 */
export async function query(
  sql: string,
  params?: any[],
  requestId?: string
): Promise<QueryResult> {
  const start = Date.now();
  const id = requestId || 'system';

  try {
    // Log query در debug mode
    if (process.env.LOG_LEVEL === 'DEBUG') {
      logger.debug(`[DB] Executing query: ${sql.substring(0, 100)}...`, {
        requestId: id,
        context: { params },
      });
    }

    const result = await pool.query(sql, params);
    const duration = Date.now() - start;

    // هشدار اگر query کند بود
    if (duration > 1000) {
      logger.logPerformance(id, `Database Query: ${sql.substring(0, 50)}`, duration, 1000);
    }

    return result;
  } catch (error: any) {
    logger.logDatabaseError(id, sql, error, params);
    throw error;
  }
}

/**
 * Transaction wrapper برای operations متعدد
 */
export async function transaction<T>(
  callback: (client: PoolClient, requestId: string) => Promise<T>,
  requestId?: string
): Promise<T> {
  const client = await pool.connect();
  const id = requestId || 'system';

  try {
    await client.query('BEGIN');
    logger.debug('Transaction started', { requestId: id });

    const result = await callback(client, id);

    await client.query('COMMIT');
    logger.debug('Transaction committed', { requestId: id });

    return result;
  } catch (error: any) {
    await client.query('ROLLBACK');
    logger.error('Transaction rolled back', {
      requestId: id,
      context: { error: error.message },
      stack: error.stack,
    });
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Helper برای query کردن با transaction client
 */
export async function queryInTransaction(
  client: PoolClient,
  sql: string,
  params?: any[],
  requestId?: string
): Promise<QueryResult> {
  try {
    return await client.query(sql, params);
  } catch (error: any) {
    logger.logDatabaseError(requestId || 'transaction', sql, error, params);
    throw error;
  }
}

/**
 * Bulk insert operation
 */
export async function bulkInsert(
  table: string,
  columns: string[],
  rows: any[][],
  requestId?: string
): Promise<QueryResult> {
  const placeholders = rows
    .map((_, i) => {
      const rowPlaceholders = columns
        .map((_, j) => `$${i * columns.length + j + 1}`)
        .join(', ');
      return `(${rowPlaceholders})`;
    })
    .join(', ');

  const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders} RETURNING *`;
  const flatParams = rows.flat();

  return query(sql, flatParams, requestId);
}

/**
 * Safe delete with soft delete support
 */
export async function softDelete(
  table: string,
  id: string,
  requestId?: string
): Promise<QueryResult> {
  // بررسی اگر جدول updated_at دارد
  const sql = `UPDATE ${table} SET updated_at = CURRENT_TIMESTAMP, is_deleted = true WHERE id = $1 RETURNING *`;
  return query(sql, [id], requestId);
}

/**
 * Query caching helper (برای استفاده با Redis)
 */
export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  key?: string;
}

// Cache store (می‌تواند Redis باشد)
const queryCache = new Map<string, { data: any; expires: number }>();

export async function cachedQuery(
  sql: string,
  params: any[] = [],
  options: CacheOptions = {},
  requestId?: string
): Promise<QueryResult> {
  const cacheKey = options.key || `${sql}:${JSON.stringify(params)}`;
  const cached = queryCache.get(cacheKey);

  if (cached && cached.expires > Date.now()) {
    logger.debug('Cache hit', {
      requestId: requestId || 'system',
      context: { cacheKey },
    });
    return cached.data;
  }

  const result = await query(sql, params, requestId);

  if (options.ttl) {
    queryCache.set(cacheKey, {
      data: result,
      expires: Date.now() + options.ttl * 1000,
    });
  }

  return result;
}

/**
 * Clear cache
 */
export function clearCache(pattern?: string): void {
  if (!pattern) {
    queryCache.clear();
    return;
  }

  for (const [key] of queryCache) {
    if (key.includes(pattern)) {
      queryCache.delete(key);
    }
  }
}

/**
 * Health check
 */
export async function healthCheck(): Promise<boolean> {
  try {
    await query('SELECT NOW()');
    return true;
  } catch (error) {
    return false;
  }
}

export default pool;

