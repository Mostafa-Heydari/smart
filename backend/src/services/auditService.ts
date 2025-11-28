import { query } from '../utils/queryHelper.js';
import logger from '../utils/logger.js';

/**
 * Audit Logging Service
 * ثبت تمام تغییرات مهم برای compliance و security
 */

export type AuditAction = 
  | 'CREATE'
  | 'READ'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'CHANGE_PASSWORD'
  | 'CHANGE_ROLE'
  | 'APPROVE'
  | 'REJECT'
  | 'EXPORT'
  | 'IMPORT'
  | 'CONFIG_CHANGE';

export type AuditEntityType = 'user' | 'room' | 'booking' | 'equipment' | 'holiday' | 'system';

export interface AuditLog {
  id?: string;
  user_id?: string;
  action: AuditAction;
  entity_type: AuditEntityType;
  entity_id: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  status: 'success' | 'failed';
  error_message?: string;
  metadata?: Record<string, any>;
  created_at?: Date;
}

class AuditService {
  /**
   * ثبت عملیات audit
   */
  async log(
    auditLog: AuditLog,
    requestId?: string
  ): Promise<void> {
    try {
      const { 
        user_id, 
        action, 
        entity_type, 
        entity_id, 
        old_values, 
        new_values, 
        ip_address, 
        user_agent,
        status,
        error_message,
        metadata 
      } = auditLog;

      await query(`
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          old_values,
          new_values,
          ip_address,
          user_agent,
          status,
          error_message,
          metadata,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP)
      `, [
        user_id,
        action,
        entity_type,
        entity_id,
        old_values ? JSON.stringify(old_values) : null,
        new_values ? JSON.stringify(new_values) : null,
        ip_address,
        user_agent,
        status,
        error_message,
        metadata ? JSON.stringify(metadata) : null,
      ], requestId);

      logger.debug(`Audit logged: ${action} on ${entity_type}`, {
        requestId,
        context: { user_id, action, entity_type, entity_id, status },
      });
    } catch (error: any) {
      logger.error(`Audit log failed: ${error.message}`, {
        requestId,
        context: { auditLog, error: error.message },
        stack: error.stack,
      });
    }
  }

  /**
   * ثبت عملیات ایجاد
   */
  async logCreate(
    userId: string | undefined,
    entityType: AuditEntityType,
    entityId: string,
    newValues: Record<string, any>,
    context?: { ipAddress?: string; userAgent?: string; requestId?: string }
  ): Promise<void> {
    await this.log({
      user_id: userId,
      action: 'CREATE',
      entity_type: entityType,
      entity_id: entityId,
      new_values: newValues,
      ip_address: context?.ipAddress,
      user_agent: context?.userAgent,
      status: 'success',
    }, context?.requestId);
  }

  /**
   * ثبت عملیات بروزرسانی
   */
  async logUpdate(
    userId: string | undefined,
    entityType: AuditEntityType,
    entityId: string,
    oldValues: Record<string, any>,
    newValues: Record<string, any>,
    context?: { ipAddress?: string; userAgent?: string; requestId?: string }
  ): Promise<void> {
    await this.log({
      user_id: userId,
      action: 'UPDATE',
      entity_type: entityType,
      entity_id: entityId,
      old_values: oldValues,
      new_values: newValues,
      ip_address: context?.ipAddress,
      user_agent: context?.userAgent,
      status: 'success',
    }, context?.requestId);
  }

  /**
   * ثبت عملیات حذف
   */
  async logDelete(
    userId: string | undefined,
    entityType: AuditEntityType,
    entityId: string,
    oldValues: Record<string, any>,
    context?: { ipAddress?: string; userAgent?: string; requestId?: string }
  ): Promise<void> {
    await this.log({
      user_id: userId,
      action: 'DELETE',
      entity_type: entityType,
      entity_id: entityId,
      old_values: oldValues,
      ip_address: context?.ipAddress,
      user_agent: context?.userAgent,
      status: 'success',
    }, context?.requestId);
  }

  /**
   * ثبت عملیات Login
   */
  async logLogin(
    userId: string,
    success: boolean,
    context?: { ipAddress?: string; userAgent?: string; requestId?: string; errorMessage?: string }
  ): Promise<void> {
    await this.log({
      user_id: userId,
      action: 'LOGIN',
      entity_type: 'user',
      entity_id: userId,
      ip_address: context?.ipAddress,
      user_agent: context?.userAgent,
      status: success ? 'success' : 'failed',
      error_message: context?.errorMessage,
    }, context?.requestId);
  }

  /**
   * ثبت عملیات تغییر رمز عبور
   */
  async logPasswordChange(
    userId: string,
    context?: { ipAddress?: string; userAgent?: string; requestId?: string }
  ): Promise<void> {
    await this.log({
      user_id: userId,
      action: 'CHANGE_PASSWORD',
      entity_type: 'user',
      entity_id: userId,
      ip_address: context?.ipAddress,
      user_agent: context?.userAgent,
      status: 'success',
    }, context?.requestId);
  }

  /**
   * ثبت عملیات تغییر نقش
   */
  async logRoleChange(
    userId: string | undefined,
    targetUserId: string,
    oldRole: string,
    newRole: string,
    context?: { ipAddress?: string; userAgent?: string; requestId?: string }
  ): Promise<void> {
    await this.log({
      user_id: userId,
      action: 'CHANGE_ROLE',
      entity_type: 'user',
      entity_id: targetUserId,
      old_values: { role: oldRole },
      new_values: { role: newRole },
      ip_address: context?.ipAddress,
      user_agent: context?.userAgent,
      status: 'success',
    }, context?.requestId);
  }

  /**
   * دریافت لاگ‌های audit برای یک entity
   */
  async getAuditLogs(
    entityType: AuditEntityType,
    entityId: string,
    limit: number = 50,
    requestId?: string
  ): Promise<AuditLog[]> {
    const result = await query(`
      SELECT * FROM audit_logs
      WHERE entity_type = $1 AND entity_id = $2
      ORDER BY created_at DESC
      LIMIT $3
    `, [entityType, entityId, limit], requestId);

    return result.rows.map(row => ({
      ...row,
      old_values: row.old_values ? JSON.parse(row.old_values) : undefined,
      new_values: row.new_values ? JSON.parse(row.new_values) : undefined,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    }));
  }

  /**
   * دریافت لاگ‌های audit برای یک کاربر
   */
  async getUserAuditLogs(
    userId: string,
    limit: number = 50,
    requestId?: string
  ): Promise<AuditLog[]> {
    const result = await query(`
      SELECT * FROM audit_logs
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `, [userId, limit], requestId);

    return result.rows.map(row => ({
      ...row,
      old_values: row.old_values ? JSON.parse(row.old_values) : undefined,
      new_values: row.new_values ? JSON.parse(row.new_values) : undefined,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    }));
  }

  /**
   * دریافت لاگ‌های نامعمول
   */
  async getAnomalies(
    days: number = 7,
    requestId?: string
  ): Promise<AuditLog[]> {
    const result = await query(`
      SELECT * FROM audit_logs
      WHERE status = 'failed'
        AND created_at > NOW() - INTERVAL '${days} days'
      ORDER BY created_at DESC
    `, [], requestId);

    return result.rows.map(row => ({
      ...row,
      old_values: row.old_values ? JSON.parse(row.old_values) : undefined,
      new_values: row.new_values ? JSON.parse(row.new_values) : undefined,
    }));
  }

  /**
   * دریافت آمار audit
   */
  async getStats(
    days: number = 7,
    requestId?: string
  ): Promise<{ 
    total: number; 
    byAction: Record<string, number>;
    byEntity: Record<string, number>;
    failures: number;
  }> {
    const result = await query(`
      SELECT 
        COUNT(*) as total,
        action,
        entity_type,
        status
      FROM audit_logs
      WHERE created_at > NOW() - INTERVAL '${days} days'
      GROUP BY action, entity_type, status
    `, [], requestId);

    const stats = {
      total: 0,
      byAction: {} as Record<string, number>,
      byEntity: {} as Record<string, number>,
      failures: 0,
    };

    for (const row of result.rows) {
      stats.total += parseInt(row.total);
      
      if (!stats.byAction[row.action]) {
        stats.byAction[row.action] = 0;
      }
      stats.byAction[row.action] += parseInt(row.total);

      if (!stats.byEntity[row.entity_type]) {
        stats.byEntity[row.entity_type] = 0;
      }
      stats.byEntity[row.entity_type] += parseInt(row.total);

      if (row.status === 'failed') {
        stats.failures += parseInt(row.total);
      }
    }

    return stats;
  }

  /**
   * پاکسازی لاگ‌های قدیمی (اختیاری)
   */
  async cleanup(daysToKeep: number = 90, requestId?: string): Promise<number> {
    const result = await query(`
      DELETE FROM audit_logs
      WHERE created_at < NOW() - INTERVAL '${daysToKeep} days'
    `, [], requestId);

    logger.info(`Audit logs cleaned up`, {
      requestId,
      context: { rowsDeleted: result.rowCount, daysToKeep },
    });

    return result.rowCount || 0;
  }
}

export default new AuditService();

