import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pool from './db.js';
import { errorHandler, notFoundHandler, ApiError } from './middleware/errorHandler.js';
import { requestIdMiddleware, timeoutMiddleware, sanitizeResponseMiddleware, sizeLimit } from './middleware/validation.js';

// Routes
import userRoutes from './routes/users-file.js';
import roomRoutes from './routes/rooms-file.js';
import bookingRoutes from './routes/bookings-file.js';
import equipmentRoutes from './routes/equipment.js';
import holidayRoutes from './routes/holidays.js';
// Use DB+JWT based auth routes by default to ensure middleware compatibility
import authRoutes from './routes/auth.js';
import emailRoutes from './routes/email.js';
import adminUsersRoutes from './routes/admin-users.js';
import adminAuditLogsRoutes from './routes/admin-audit-logs.js';
import adminReportsRoutes from './routes/admin-reports.js';
import adminRoomsRoutes from './routes/admin-rooms.js';
import adminRolesRoutes from './routes/admin-roles.js';
import notificationsRoutes from './routes/notifications.js';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;

// ============ SECURITY MIDDLEWARE ============

// Helmet.js - HTTP headers security
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
}));

// Rate limiting - Prevent brute force attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'خیلی درخواست‌های زیادی از این IP',
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
});

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'خیلی تلاش ناموفق. بعدا دوباره امتحان کنید',
  skipSuccessfulRequests: true,
});

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  maxAge: 86400, // 24 hours
}));

// Body size limit
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Custom middleware
app.use(requestIdMiddleware); // Add request ID for tracking
app.use(timeoutMiddleware(30000)); // 30 second timeout
app.use(sanitizeResponseMiddleware); // Remove sensitive data from responses
app.use(sizeLimit(10)); // 10MB size limit

// Apply rate limiting (exclude health check)
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/api/health') {
    next();
  } else {
    limiter(req, res, next);
  }
});

// ============ LOGGING MIDDLEWARE ============

// Request logging with details
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const requestId = (req as any).id;

  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log({
      timestamp: new Date().toISOString(),
      requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      userId: (req as any).userId || 'anonymous',
      ip: req.ip,
    });
  });

  next();
});

// Health Check
app.get('/api/health', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: 'ok',
      timestamp: result.rows[0].now,
      message: 'Server is running and database is connected',
      requestId: (req as any).id,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Database connection failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      requestId: (req as any).id,
    });
  }
});

// ============ API ROUTES ============

// Root path
app.get('/', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'مدیریت هوشمند اتاق جلسات - Smart Meeting Room Manager',
    version: '4.0.0',
    status: '✅ Server is running',
    documentation: 'http://localhost:5000/api/health',
    timestamp: new Date().toISOString(),
  });
});

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: 'connected',
  });
});

// Apply auth limiter to auth routes
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/login', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin/users', adminUsersRoutes);
app.use('/api/admin/audit-logs', adminAuditLogsRoutes);
app.use('/api/admin/reports', adminReportsRoutes);
app.use('/api/admin/rooms', adminRoomsRoutes);
app.use('/api/admin/roles', adminRolesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/holidays', holidayRoutes);
app.use('/api/email', emailRoutes);

// ============ ERROR HANDLING ============

// 404 Handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// ============ SERVER STARTUP ============

// Bind explicitly to 0.0.0.0 to ensure IPv4 reachability on Windows hosts
const LISTEN_PORT = Number(PORT) || 5000;
app.listen(LISTEN_PORT, '0.0.0.0', () => {
  console.log(`✅ Server is running on http://0.0.0.0:${LISTEN_PORT}`);
  console.log(`📍 Frontend: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  console.log(`🗄️  Database: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
  console.log(`🔐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;