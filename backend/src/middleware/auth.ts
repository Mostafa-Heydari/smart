import { Request, Response, NextFunction } from 'express';

import * as jwt from 'jsonwebtoken';
import { query } from '../utils/queryHelper.js';
import { ApiError, asyncHandler } from './errorHandler.js';
import logger from '../utils/logger.js';
import cacheService from '../services/cacheService.js';

if (!process.env.JWT_SECRET) {
  logger.critical('JWT_SECRET not set');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET;

export interface AuthRequest extends Request {
  userId?: string;
  email?: string;
  userRole?: string;
}

export const verifyToken = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const requestId = (req as any).id;
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    logger.logAuthError(requestId, 'Missing authorization header');
    throw new ApiError(401, 'Authorization header missing');
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    logger.logAuthError(requestId, 'Invalid authorization format');
    throw new ApiError(401, 'Invalid authorization format');
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const cacheKey = `user:${decoded.userId}`;
    let user = cacheService.get<any>(cacheKey, requestId);

    if (!user) {
      const userResult = await query(
        'SELECT id, email, role, is_active FROM users WHERE id = $1',
        [decoded.userId],
        requestId
      );

      if (userResult.rows.length === 0) {
        logger.logAuthError(requestId, 'User not found', { userId: decoded.userId });
        throw new ApiError(401, 'User not found');
      }

      user = userResult.rows[0];
      cacheService.set(cacheKey, user, 1800, requestId);
    }

    if (!user.is_active) {
      logger.logAuthError(requestId, 'User is inactive', { userId: decoded.userId });
      throw new ApiError(403, 'User account is inactive');
    }

    (req as any).userId = user.id;
    (req as any).email = user.email;
    (req as any).userRole = user.role;

    next();
  } catch (error: any) {
    // Log the raw error for diagnostics
    logger.debug('JWT verification error', {
      requestId,
      context: { name: error?.name, message: error?.message, stack: error?.stack },
    });

    if (error instanceof ApiError) {
      throw error;
    } else if (error?.name === 'TokenExpiredError') {
      logger.logAuthError(requestId, 'Token expired');
      throw new ApiError(401, 'Token expired');
    } else if (error?.name === 'JsonWebTokenError') {
      logger.logAuthError(requestId, 'Invalid token');
      throw new ApiError(401, 'Invalid token');
    } else {
      throw new ApiError(500, 'Authentication error');
    }
  }
});

export function checkRole(...roles: string[]) {
  return asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
    const requestId = (req as any).id;
    const userRole = (req as any).userRole;
    
    if (!userRole || !roles.includes(userRole)) {
      logger.logAuthError(requestId, 'Insufficient role', {
        requiredRoles: roles,
        userRole,
      });
      throw new ApiError(403, 'Insufficient permissions');
    }
    next();
  });
}

export const checkAdmin = checkRole('admin');
export const checkManager = checkRole('admin', 'manager');

/**
 * Middleware برای تأیید Admin با فایل‌های JSON
 */
export const verifyAdmin = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userRole = (req as any).userRole;
    
    if (userRole !== 'admin') {
      logger.logAuthError((req as any).id, 'Admin access denied', {
        userRole,
      });
      throw new ApiError(403, 'فقط مدیران می‌توانند این عملیات را انجام دهند');
    }
    next();
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(500, 'خطا در تأیید مجوزها');
  }
});

/**
 * Middleware برای تأیید Manager یا Admin
 */
export const verifyManager = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userRole = (req as any).userRole;
    
    if (!['admin', 'manager'].includes(userRole)) {
      logger.logAuthError((req as any).id, 'Manager access denied', {
        userRole,
      });
      throw new ApiError(403, 'فقط مدیران می‌توانند این عملیات را انجام دهند');
    }
    next();
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(500, 'خطا در تأیید مجوزها');
  }
});

export const optionalAuth = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const requestId = (req as any).id;
  
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      next();
      return;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      next();
      return;
    }

    const token = parts[1];
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    const cacheKey = `user:${decoded.userId}`;
    let user = cacheService.get<any>(cacheKey, requestId);

    if (!user) {
      const userResult = await query(
        'SELECT id, email, role, is_active FROM users WHERE id = $1',
        [decoded.userId],
        requestId
      );

      if (userResult.rows.length > 0) {
        user = userResult.rows[0];
        if (user.is_active) {
          cacheService.set(cacheKey, user, 1800, requestId);
        }
      }
    }

    if (user && user.is_active) {
      (req as any).userId = user.id;
      (req as any).email = user.email;
      (req as any).userRole = user.role;
    }
  } catch (error: any) {
    logger.debug(`Optional auth failed: ${error.message}`, {
      requestId,
      context: { error: error.message },
    });
  }

  next();
});

