import { Request, Response, NextFunction } from 'express';

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public details?: Record<string, any>,
    public requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Global error handler middleware
 * Should be used last in middleware chain
 */
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  const requestId = (req as any).id || 'unknown';
  
  // Log error
  console.error({
    timestamp: new Date().toISOString(),
    requestId,
    method: req.method,
    path: req.path,
    error: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Handle ApiError
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: err.message,
      requestId,
      ...(err.details && { details: err.details }),
      timestamp: new Date().toISOString(),
    });
  }

  // Handle database errors
  if (err.code === '23505') { // Unique constraint violation
    return res.status(409).json({
      error: 'این مقدار قبلا ثبت شده است',
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  if (err.code === '23503') { // Foreign key violation
    return res.status(400).json({
      error: 'مقدار ارجاع شده معتبر نیست',
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  if (err.code === '42P01') { // Undefined table
    return res.status(500).json({
      error: 'خطای دیتابیس',
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'توکن معتبر نیست',
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'توکن منقضی شده است',
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'خطای validation',
      details: err.details,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  // Default error response
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'درخواست با خطا مواجه شد'
    : err.message || 'خطای سرور';

  res.status(statusCode).json({
    error: message,
    requestId,
    ...(process.env.NODE_ENV === 'development' && { 
      debug: {
        error: err.message,
        stack: err.stack,
      }
    }),
    timestamp: new Date().toISOString(),
  });
}

/**
 * Not found handler
 */
export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    error: 'endpoint پیدا نشد',
    method: req.method,
    path: req.path,
    requestId: (req as any).id,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors
 */
export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Safe database query wrapper
 */
export async function safeQuery<T>(
  queryFn: () => Promise<T>,
  errorMessage: string = 'خطای دیتابیس'
): Promise<T> {
  try {
    return await queryFn();
  } catch (error: any) {
    console.error('Database error:', error);
    throw new ApiError(500, errorMessage, undefined, 'db-error');
  }
}

