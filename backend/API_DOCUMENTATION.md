# Smart Meeting Room Manager - API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## Auth Endpoints

### Register User
**POST** `/auth/register`

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "phone": "09123456789",
  "department": "HR"
}
```

**Response:** `201 Created`
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  },
  "token": "eyJhbGc..."
}
```

### Login
**POST** `/auth/login`

**Body:**
```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:** `200 OK`
```json
{
  "message": "Login successful",
  "user": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  },
  "token": "eyJhbGc..."
}
```

---

## User Endpoints

### Get Current User Profile
**GET** `/users/profile`
- **Auth Required:** Yes
- **Response:** `200 OK`
```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "09123456789",
  "department": "HR",
  "role": "user",
  "is_active": true,
  "created_at": "2024-01-15T10:30:00Z"
}
```

### Update User Profile
**PUT** `/users/profile`
- **Auth Required:** Yes
- **Body:**
```json
{
  "name": "Jane Doe",
  "phone": "09987654321",
  "department": "IT"
}
```
- **Response:** `200 OK`

### List All Users (Admin Only)
**GET** `/users`
- **Auth Required:** Yes (Admin only)
- **Response:** `200 OK` - Array of users

### Delete User (Admin Only)
**DELETE** `/users/:id`
- **Auth Required:** Yes (Admin only)
- **Response:** `200 OK`

---

## Room Endpoints

### Get All Rooms
**GET** `/rooms`
- **Auth Required:** No
- **Response:** `200 OK` - Array of rooms with equipment count and booking count

### Get Single Room
**GET** `/rooms/:id`
- **Auth Required:** No
- **Response:** `200 OK`
```json
{
  "id": "uuid",
  "name": "Conference Room A",
  "location": "Building 1, Floor 2",
  "capacity": 20,
  "amenities": ["projector", "whiteboard", "ac"],
  "hourly_rate": 500000,
  "description": "Large conference room",
  "is_active": true,
  "created_at": "2024-01-15T10:30:00Z",
  "equipment": [
    {
      "id": "uuid",
      "name": "Projector",
      "quantity": 1,
      "condition": "good"
    }
  ]
}
```

### Create Room (Admin Only)
**POST** `/rooms`
- **Auth Required:** Yes (Admin only)
- **Body:**
```json
{
  "name": "Conference Room A",
  "location": "Building 1, Floor 2",
  "capacity": 20,
  "amenities": ["projector", "whiteboard"],
  "hourly_rate": 500000,
  "description": "Large conference room"
}
```
- **Response:** `201 Created`

### Update Room (Admin Only)
**PUT** `/rooms/:id`
- **Auth Required:** Yes (Admin only)
- **Body:** Same as create (partial update)
- **Response:** `200 OK`

### Delete Room (Admin Only)
**DELETE** `/rooms/:id`
- **Auth Required:** Yes (Admin only)
- **Response:** `200 OK`

---

## Equipment Endpoints

### Get Room Equipment
**GET** `/equipment/room/:roomId`
- **Auth Required:** No
- **Response:** `200 OK` - Array of equipment

### Add Equipment (Admin Only)
**POST** `/equipment`
- **Auth Required:** Yes (Admin only)
- **Body:**
```json
{
  "room_id": "uuid",
  "name": "Projector",
  "quantity": 2,
  "condition": "good"
}
```
- **Response:** `201 Created`

### Update Equipment (Admin Only)
**PUT** `/equipment/:id`
- **Auth Required:** Yes (Admin only)
- **Body:** Same as create (partial update)
- **Response:** `200 OK`

### Delete Equipment (Admin Only)
**DELETE** `/equipment/:id`
- **Auth Required:** Yes (Admin only)
- **Response:** `200 OK`

---

## Booking Endpoints

### Get User's Bookings
**GET** `/bookings`
- **Auth Required:** Yes
- **Response:** `200 OK` - Array of user's bookings with room details

### Check Room Availability
**GET** `/bookings/availability/:roomId`
- **Auth Required:** No
- **Query Parameters:**
  - `startDate` (required): ISO date string
  - `endDate` (required): ISO date string
- **Response:** `200 OK`
```json
{
  "isAvailable": true,
  "conflicts": 0
}
```

### Create Booking
**POST** `/bookings`
- **Auth Required:** Yes
- **Body:**
```json
{
  "room_id": "uuid",
  "start_date": "2024-02-15T14:00:00Z",
  "end_date": "2024-02-15T16:00:00Z",
  "title": "Team Meeting",
  "description": "Monthly team sync",
  "attendees": ["user1@example.com", "user2@example.com"],
  "is_recurring": false,
  "recurrence_pattern": null
}
```
- **Response:** `201 Created`

### Update Booking
**PUT** `/bookings/:id`
- **Auth Required:** Yes (Owner only)
- **Body:** Same as create (partial update)
- **Response:** `200 OK`

### Cancel Booking
**DELETE** `/bookings/:id`
- **Auth Required:** Yes (Owner only)
- **Response:** `200 OK`
```json
{
  "message": "Booking cancelled successfully",
  "booking": { ... }
}
```

---

## Holiday Endpoints

### Get All Holidays
**GET** `/holidays`
- **Auth Required:** No
- **Response:** `200 OK` - Array of holidays

### Get Holidays in Date Range
**GET** `/holidays/range`
- **Auth Required:** No
- **Query Parameters:**
  - `startDate` (required): ISO date string
  - `endDate` (required): ISO date string
- **Response:** `200 OK` - Array of holidays

### Add Holiday (Admin Only)
**POST** `/holidays`
- **Auth Required:** Yes (Admin only)
- **Body:**
```json
{
  "date": "2024-02-11",
  "name": "Islamic Revolution Day",
  "description": "National holiday",
  "is_working_day": false
}
```
- **Response:** `201 Created`

### Update Holiday (Admin Only)
**PUT** `/holidays/:id`
- **Auth Required:** Yes (Admin only)
- **Body:** Same as create (partial update)
- **Response:** `200 OK`

### Delete Holiday (Admin Only)
**DELETE** `/holidays/:id`
- **Auth Required:** Yes (Admin only)
- **Response:** `200 OK`

---

## Health Check

### Server Status
**GET** `/health`
- **Auth Required:** No
- **Response:** `200 OK`
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00Z",
  "message": "Server is running and database is connected"
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Room and dates are required"
}
```

### 401 Unauthorized
```json
{
  "error": "Authorization header is missing"
}
```

### 403 Forbidden
```json
{
  "error": "Only admins can create rooms"
}
```

### 404 Not Found
```json
{
  "error": "Room not found"
}
```

### 409 Conflict
```json
{
  "error": "Room is not available for the selected time period"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal Server Error",
  "message": "Detailed error message"
}
```

---

## Authentication Flow

1. **Register** - Send email/password to `/auth/register`
2. **Receive Token** - Get JWT token in response
3. **Store Token** - Save in localStorage or sessionStorage
4. **Use Token** - Include in Authorization header for protected requests
5. **Token Expiry** - Default 7 days, refresh by logging in again

---

## Testing with curl

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com","password":"123456"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"123456"}'

# Get Profile (replace TOKEN with actual JWT)
curl -X GET http://localhost:5000/api/users/profile \
  -H "Authorization: Bearer TOKEN"

# List Rooms
curl -X GET http://localhost:5000/api/rooms

# Check Availability
curl -X GET "http://localhost:5000/api/bookings/availability/room-uuid?startDate=2024-02-15T14:00:00Z&endDate=2024-02-15T16:00:00Z"
```

---

## Environment Variables Required

```
DATABASE_URL=postgresql://user:password@localhost:5432/smart_room
JWT_SECRET=your-secret-key
JWT_EXPIRY=7d
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
PORT=5000
```

---

## Database Schema

See `src/migrations/001_initial_schema.sql` for complete database schema with 10 tables:
- `users` - User accounts and profiles
- `rooms` - Meeting room inventory
- `equipment` - Equipment in each room
- `bookings` - Room reservations
- `holidays` - Non-working days
- `audit_logs` - Activity tracking
- `notifications` - User notifications
- `settings` - System configuration
