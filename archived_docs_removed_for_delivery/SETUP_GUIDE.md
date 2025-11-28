# Backend Setup Guide

## Prerequisites

- Node.js 16+ and npm
- PostgreSQL 12+
- Git

---

## Installation Steps

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Setup Environment Variables

Copy `.env.example` to `.env` and update with your values:

```bash
cp .env.example .env
```

Edit `.env`:
```bash
# Database (PostgreSQL)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_room_manager
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_super_secret_key_change_this_in_production
JWT_EXPIRY=7d

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 3. Setup PostgreSQL Database

#### On Windows with PostgreSQL installed:

```powershell
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE smart_room_manager;

# Exit psql
\q

# Run migrations
psql -U postgres -d smart_room_manager -f src/migrations/001_initial_schema.sql
```

#### Or using Docker:

```bash
docker run --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:15

docker exec -it postgres psql -U postgres -c "CREATE DATABASE smart_room_manager;"

docker exec -it postgres psql -U postgres -d smart_room_manager -f src/migrations/001_initial_schema.sql
```

### 4. Verify Database Connection

Run health check:
```bash
npm run dev
# Then visit: http://localhost:5000/api/health
```

---

## Development

### Start Development Server

```bash
npm run dev
```

Server will start at `http://localhost:5000`

### Build for Production

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

---

## Database Operations

### View Database

```bash
psql -U postgres -d smart_room_manager
```

### Common Queries

```sql
-- List all users
SELECT * FROM users;

-- List all rooms
SELECT * FROM rooms;

-- List all bookings
SELECT * FROM bookings;

-- Count bookings by room
SELECT room_id, COUNT(*) as booking_count FROM bookings GROUP BY room_id;
```

---

## API Testing

### Using curl

```bash
# Health check
curl http://localhost:5000/api/health

# Register user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@example.com",
    "password": "Admin@123",
    "phone": "09123456789",
    "department": "IT"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "Admin@123"
  }'
```

### Using Postman/Thunder Client

1. Import the API routes from `API_DOCUMENTATION.md`
2. Set environment variables:
   - `base_url`: http://localhost:5000/api
   - `token`: (paste JWT from login response)
3. Use `{{base_url}}` and `Authorization: Bearer {{token}}` in requests

---

## Email Configuration

### Gmail (Easiest)

1. Enable 2-Factor Authentication on Google Account
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Update `.env`:
```
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### Custom SMTP

```bash
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_email@example.com
SMTP_PASS=your_password
```

### Mailgun (Alternative)

```bash
MAILGUN_DOMAIN=mg.example.com
MAILGUN_API_KEY=your_api_key
```

---

## SMS Configuration

### Kavenegar (Iran)

```bash
# Get API key from https://panel.kavenegar.com/
SMS_API_KEY=your_kavenegar_api_key
```

### Twilio (International)

```bash
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

---

## Deployment

### Heroku

```bash
# Login to Heroku
heroku login

# Create app
heroku create smart-meeting-room-manager

# Set environment variables
heroku config:set JWT_SECRET=your_secret_key
heroku config:set DB_HOST=your_postgres_host
# ... set other variables

# Deploy
git push heroku main
```

### DigitalOcean / AWS / Azure

See respective platform documentation for Node.js deployment.

---

## Troubleshooting

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution:**
- Ensure PostgreSQL is running
- Check DB_HOST and DB_PORT in `.env`
- Verify database exists: `psql -U postgres -l`

### Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::5000
```

**Solution:**
```bash
# Change PORT in .env or
netstat -ano | findstr :5000  # Windows
kill -9 <PID>
```

### JWT Secret Not Set

```
Error: JWT_SECRET environment variable is required
```

**Solution:**
- Ensure `.env` file exists with `JWT_SECRET=`

### TypeScript Compilation Error

```bash
npm run build
# Check for syntax errors and fix
```

---

## File Structure

```
backend/
├── src/
│   ├── index.ts              # Express app entry point
│   ├── db.ts                 # Database connection
│   ├── types.ts              # TypeScript interfaces
│   ├── middleware/
│   │   └── auth.ts           # JWT authentication
│   ├── routes/
│   │   ├── auth.ts           # Login/Register
│   │   ├── users.ts          # User management
│   │   ├── rooms.ts          # Room CRUD
│   │   ├── bookings.ts       # Booking management
│   │   ├── equipment.ts      # Equipment CRUD
│   │   └── holidays.ts       # Holiday management
│   └── migrations/
│       └── 001_initial_schema.sql  # Database schema
├── .env                      # Environment variables (not in git)
├── .env.example              # Template for .env
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
└── API_DOCUMENTATION.md      # API reference
```

---

## Next Steps

1. ✅ Setup database and verify connection
2. 🔄 Create admin user through API
3. 🔄 Configure email notifications
4. 🔄 Connect frontend to API
5. 🔄 Setup CI/CD pipeline
6. 🔄 Deploy to production

---

## Support

For issues or questions:
- Check API_DOCUMENTATION.md
- Review error logs in terminal
- Check PostgreSQL logs
- Verify environment variables are set correctly

---

## Security Notes

- Never commit `.env` file
- Use strong `JWT_SECRET` in production
- Enable HTTPS in production
- Use environment-specific database hosts
- Implement rate limiting on auth endpoints
- Add request validation middleware
- Use CORS with specific allowed origins
- Keep dependencies updated: `npm audit`
