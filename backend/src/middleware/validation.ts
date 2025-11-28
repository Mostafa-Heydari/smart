import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

/**
 * Request validation middleware
 * Validates request body/query/params against zod schema
 */
export function validateRequest(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated;
      next();
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.issues.forEach((issue: any) => {
          const path = issue.path.join('.');
          errors[path] = issue.message;
        });
        res.status(400).json({
          error: 'خطای validation',
          details: errors,
          timestamp: new Date().toISOString(),
        });
      } else {
        res.status(400).json({
          error: 'خطای نامعلوم',
          timestamp: new Date().toISOString(),
        });
      }
    }
  };
}

/**
 * Request ID middleware
 * Adds unique request ID for tracking
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = req.headers['x-request-id'] as string || uuidv4();
  (req as any).id = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
}

/**
 * Request timeout middleware
 * Prevents long-running requests
 */
export function timeoutMiddleware(timeout: number = 30000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const timer = setTimeout(() => {
      res.status(408).json({
        error: 'درخواست timeout شد',
        requestId: (req as any).id,
        timestamp: new Date().toISOString(),
      });
    }, timeout);

    res.on('finish', () => clearTimeout(timer));
    next();
  };
}

/**
 * Response sanitization middleware
 * Removes sensitive data from responses
 */
export function sanitizeResponseMiddleware(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);

  res.json = function (data: any) {
    // Remove sensitive fields
    if (data && typeof data === 'object') {
      // Remove password from user objects
      if (data.password_hash) delete data.password_hash;
      if (data.user?.password_hash) delete data.user.password_hash;
      
      // Remove database internal fields
      if (data.internal_notes) delete data.internal_notes;
    }

    return originalJson(data);
  };

  next();
}

/**
 * Query parameter validation
 */
export function validateQuery(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.query);
      req.query = validated as any;
      next();
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.issues.forEach((issue: any) => {
          const path = issue.path.join('.');
          errors[path] = issue.message;
        });
        res.status(400).json({
          error: 'خطای query parameters',
          details: errors,
          timestamp: new Date().toISOString(),
        });
      }
    }
  };
}

/**
 * Size limit middleware
 */
export function sizeLimit(maxSizeInMB: number = 10) {
  const maxBytes = maxSizeInMB * 1024 * 1024;
  
  return (req: Request, res: Response, next: NextFunction) => {
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    
    if (contentLength > maxBytes) {
      res.status(413).json({
        error: `درخواست بیش از ${maxSizeInMB}MB است`,
        requestId: (req as any).id,
        timestamp: new Date().toISOString(),
      });
    } else {
      next();
    }
  };
}

