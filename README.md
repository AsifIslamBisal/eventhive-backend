# EventHive Backend

EventHive is a REST API for an event and ticket booking platform. I built this project with Node.js, TypeScript, Express 5, and PostgreSQL. The API supports attendee and organizer roles, event management, and seat booking with transaction safety.

## Submission

- Google Drive link: https://drive.google.com/drive/folders/1cJEwyQ1ZpkQ3TSzhdSBsa6koIUkZmK07?usp=sharing
- Live URL: `https://YOUR-RAILWAY-APP.up.railway.app`
- GitHub repo: https://github.com/AsifIslamBisal/eventhive-backend
- Video: `ADD_YOUR_VIDEO_LINK_HERE`

## Tech Stack

- Node.js 22+
- TypeScript (strict mode)
- Express 5
- PostgreSQL
- `pg` (node-postgres)
- `bcrypt`
- `jsonwebtoken`
- `dotenv`
- `cors`
- `zod`

## Features

- User signup and login
- Password hashing with bcrypt
- JWT authentication
- Role-based access for `attendee` and `organizer`
- Event create, list, details, update, delete
- Event search by title, category, or location
- Ticket booking and cancellation
- Transaction-safe booking flow with row locking
- Centralized error handling

## Project Structure

```text
src/
  app.ts
  server.ts
  config/
  middleware/
  modules/
    auth/
    event/
    booking/
  routes/
  utils/
  types/
db/
  migrations/
postman/
scripts/
```

## Setup

### 1. Install packages

```bash
npm install
```

### 2. Create `.env`

Copy `.env.example` to `.env` and fill values:

```env
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require
JWT_SECRET=change_me_to_a_long_random_string
JWT_EXPIRES_IN=7d
DB_POOL_MAX=10
```

### 3. Run migration

```bash
npm run migrate
```

### 4. Start development server

```bash
npm run dev
```

### 5. Build and run production

```bash
npm run build
npm run start
```

### 6. Type check

```bash
npm run typecheck
```

## Database Schema

### users

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | Primary key |
| name | VARCHAR(100) | Required |
| email | VARCHAR(255) | Required, unique |
| password | TEXT | Required, bcrypt hash |
| role | VARCHAR(20) | `attendee` or `organizer` |
| created_at | TIMESTAMPTZ | Default now |
| updated_at | TIMESTAMPTZ | Auto update trigger |

### events

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | Primary key |
| title | VARCHAR(200) | Required |
| description | TEXT | Required |
| category | VARCHAR(50) | Required |
| date | TIMESTAMPTZ | Required |
| location | VARCHAR(255) | Required |
| total_seats | INTEGER | Must be > 0 |
| available_seats | INTEGER | 0 to total_seats |
| price | NUMERIC(10,2) | Must be >= 0 |
| organizer_id | INTEGER | FK to users.id |
| created_at | TIMESTAMPTZ | Default now |
| updated_at | TIMESTAMPTZ | Auto update trigger |

### bookings

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | Primary key |
| event_id | INTEGER | FK to events.id, cascade delete |
| attendee_id | INTEGER | FK to users.id |
| tickets_booked | INTEGER | Must be > 0 |
| total_price | NUMERIC(10,2) | Must be >= 0 |
| status | VARCHAR(20) | `confirmed` or `cancelled` |
| created_at | TIMESTAMPTZ | Default now |
| updated_at | TIMESTAMPTZ | Auto update trigger |

## API Endpoints

Base URL: `http://localhost:5000`

Success response:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

Error response:

```json
{
  "success": false,
  "message": "Error message"
}
```

### 1. User Registration

- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public

Request:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "attendee"
}
```

Success `201`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "attendee",
    "created_at": "2026-01-01T00:00:00.000Z"
  }
}
```

Errors: `400`, `409`

### 2. User Login

- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public

Request:

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

Success `200`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "jwt_token_here",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "attendee"
    }
  }
}
```

Errors: `400`, `401`

### 3. Create Event

- **Endpoint:** `POST /api/v1/events`
- **Access:** Private (organizer only)

Headers:

```text
Authorization: Bearer <jwt_token>
```

Request:

```json
{
  "title": "Tech Conference 2026",
  "description": "Annual technology conference",
  "category": "technology",
  "date": "2026-06-15T10:00:00Z",
  "location": "Dhaka, Bangladesh",
  "total_seats": 500,
  "price": 1500
}
```

Success `201`: returns the created event with `available_seats = total_seats`.

Errors: `400`, `401`, `403`

### 4. Get All Events

- **Endpoint:** `GET /api/v1/events`
- **Access:** Public
- **Query:** `search` (optional)

Example:

```text
GET /api/v1/events?search=tech
```

Success `200`: returns event list. Search matches `title`, `category`, or `location` (case-insensitive).

### 5. Get Event Details

- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public

Success `200`: returns event details with organizer info.

```json
{
  "id": 1,
  "title": "Tech Conference 2026",
  "organizer": {
    "id": 2,
    "name": "Jane Smith",
    "email": "jane@example.com"
  }
}
```

Errors: `404`

### 6. Update Event

- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Private (organizer only, own event)

Headers:

```text
Authorization: Bearer <jwt_token>
```

Request (partial):

```json
{
  "title": "Tech Conference 2026 - Updated",
  "price": 2000
}
```

Rules:

- Only the event organizer can update.
- If `total_seats` changes, `available_seats` is recalculated.
- Price change affects future bookings only.

Errors: `400`, `401`, `403`, `404`

### 7. Delete Event

- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Private (organizer only, own event)

Headers:

```text
Authorization: Bearer <jwt_token>
```

Success `200`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Rules:

- Only organizer who created the event can delete it.
- Event cannot be deleted if it has confirmed bookings.

Errors: `400`, `401`, `403`, `404`

### 8. Book Tickets

- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Private (attendee only)

Headers:

```text
Authorization: Bearer <jwt_token>
```

Request:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Success `201`: returns booking with `total_price = event.price * tickets_booked`.

Rules:

- Attendee only.
- Organizer cannot book own event.
- Booking uses transaction and row lock to prevent overbooking.

Errors: `400`, `401`, `403`, `404`, `409`

### 9. Get User Bookings

- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Private

Headers:

```text
Authorization: Bearer <jwt_token>
```

Success `200`: returns logged-in user's bookings with nested event details.

### 10. Cancel Booking

- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Private (booking owner only)

Headers:

```text
Authorization: Bearer <jwt_token>
```

Success `200`: returns cancelled booking.

Rules:

- Only booking owner can cancel.
- Seats are restored.
- Already cancelled booking returns `409`.

Errors: `401`, `403`, `404`, `409`

## Error Status Codes

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 400 | Bad request / validation error |
| 401 | Unauthorized / invalid token |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict |
| 500 | Internal server error |

## Testing

Postman collection and environment are in the `postman/` folder.

- Collection: `postman/collections/EventHive/`
- Environment: `postman/environments/EventHive Local.environment.yaml`

Run with Postman CLI:

```bash
postman login --with-api-key $POSTMAN_API_KEY
postman collection run postman/collections/EventHive -e "postman/environments/EventHive Local.environment.yaml"
```

Concurrency check script:

```bash
node scripts/concurrent-booking.mjs
```

## Deployment (Railway)

This project is prepared for Railway deployment.

1. Push the repository to GitHub.
2. In Railway, create a new project and deploy from the GitHub repo.
3. Set **Root Directory** to `/`.
4. Set **Build Command** to:

```bash
npm install --include=dev && npm run build
```

5. Set **Start Command** to:

```bash
npm start
```

6. Set **Healthcheck Path** to:

```text
/health
```

7. Add environment variables:
   - `DATABASE_URL` — Neon pooled connection string
   - `JWT_SECRET` — long random secret
   - `JWT_EXPIRES_IN=7d`
   - `DB_POOL_MAX=5`
   - `NODE_ENV=production`

Do not set `PORT`; Railway provides it automatically.

8. Migration runs through the pre-deploy command in `railway.json`:

```bash
node dist/config/migrate.js
```

You can also run it locally before deploying:

```bash
npm run migrate
```

9. Generate a public domain in Railway and test:

```text
https://YOUR-RAILWAY-APP.up.railway.app/health
```

## Notes

- `express.json()` is used for request parsing.
- SQL queries use parameterized `pg` queries.
- Booking and cancellation use database transactions with row locks.
- Passwords and secrets are never returned in API responses.
