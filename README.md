# Yoliday Experiences Marketplace Backend API

Backend for the Yoliday experiences marketplace assessment. It includes authentication, RBAC, experience management, bookings, validation, and a minimal automated test suite.

## Tech Stack

- Node.js
- Express
- TypeScript
- SQLite with `better-sqlite3`
- JWT with `jsonwebtoken`
- Password hashing with `bcryptjs`
- Request validation with `zod`
- Testing with Jest and Supertest

## Prerequisites

- Node.js 18+
- npm 8+

## Setup Instructions

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file from `.env.example` and fill in values:

```bash
cp .env.example .env
```

Example:

```env
PORT=3000
DATABASE_URL=./dev.db
JWT_SECRET=change_this_to_a_long_random_secret
```

### 3. Run migrations

```bash
npm run migrate
```

### 4. Seed the admin user

```bash
npm run seed
```

Default seeded admin credentials:

- Email: `admin@yoliday.com`
- Password: `admin123`

### 5. Start the development server

```bash
npm run dev
```

Server runs on `http://localhost:3000` by default.

## Environment Variables

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Port used by the HTTP server | `3000` |
| `DATABASE_URL` | SQLite database file path | `./dev.db` |
| `JWT_SECRET` | Secret used to sign JWTs | `change_this_to_a_long_random_secret` |

## Available Scripts

```bash
npm run dev
npm run build
npm start
npm run migrate
npm run seed
npm test
```

## Database Setup

Migrations can be run manually with `npm run migrate`, and the app also applies migrations on startup.

Schema overview:

- `users`
  - `id`
  - `email` unique
  - `password_hash`
  - `role` in `admin | host | user`
  - `created_at`
- `experiences`
  - `id`
  - `title`
  - `description`
  - `location`
  - `price`
  - `start_time`
  - `created_by` foreign key to `users.id`
  - `status` in `draft | published | blocked`
  - `created_at`
- `bookings`
  - `id`
  - `experience_id` foreign key to `experiences.id`
  - `user_id` foreign key to `users.id`
  - `seats`
  - `status` in `confirmed | cancelled`
  - `created_at`
  - unique constraint on `(user_id, experience_id)`

### Database Indexes

| Index | Columns | Rationale |
| --- | --- | --- |
| `idx_experiences_location_starttime` | `location, start_time` | Speeds up public browsing queries filtered by location and date range |
| `idx_bookings_user_experience` | `user_id, experience_id` | Speeds up duplicate booking checks and future user booking lookups |

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | No | Register as `user` or `host` |
| `POST` | `/auth/login` | No | Login and receive JWT |
| `POST` | `/experiences` | JWT | Create experience as `host` or `admin` |
| `GET` | `/experiences` | No | List published experiences |
| `PATCH` | `/experiences/:id/publish` | JWT | Publish as owner or admin |
| `PATCH` | `/experiences/:id/block` | JWT | Block as admin only |
| `POST` | `/bookings/:id` | JWT | Book an experience |
| `GET` | `/health` | No | Basic health response |

## Example curl Requests

### Signup

```bash
curl -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"host@example.com","password":"pass123","role":"host"}'
```

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"host@example.com","password":"pass123"}'
```

### Create Experience

```bash
curl -X POST http://localhost:3000/experiences \
  -H "Authorization: Bearer <HOST_JWT>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Sunset Kayaking","description":"Paddle at golden hour","location":"Goa","price":1500,"start_time":"2026-12-01T17:00:00Z"}'
```

### Publish Experience

```bash
curl -X PATCH http://localhost:3000/experiences/1/publish \
  -H "Authorization: Bearer <HOST_JWT>"
```

### Block Experience

```bash
curl -X PATCH http://localhost:3000/experiences/1/block \
  -H "Authorization: Bearer <ADMIN_JWT>"
```

### List Published Experiences

```bash
curl "http://localhost:3000/experiences?location=Goa&from=2026-11-01T00:00:00Z&to=2026-12-31T23:59:59Z&page=1&limit=10&sort=asc"
```

### Book an Experience

```bash
curl -X POST http://localhost:3000/bookings/1 \
  -H "Authorization: Bearer <USER_JWT>" \
  -H "Content-Type: application/json" \
  -d '{"seats":2}'
```

## RBAC Rules Implemented

- Signup only allows `user` and `host`. `admin` cannot be self-assigned through the API.
- Experience creation requires authentication and allows only `host` or `admin`.
- `created_by` is always derived from the authenticated JWT, never from request input.
- New experiences always start in `draft` status.
- Publishing requires the owner of the experience or an admin.
- Blocking is admin-only.
- Public listing returns only `published` experiences.
- Booking requires authentication.
- A host can book other hosts' published experiences, but cannot book their own.
- Duplicate confirmed bookings for the same user and experience are rejected.

## Validation and Error Shape

All API errors follow this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": []
  }
}
```

Examples of handled error cases:

- invalid request body or query params -> `400`
- missing or invalid JWT -> `401`
- wrong role or ownership failure -> `403`
- missing resource -> `404`
- duplicate email or duplicate booking -> `409`

## Tests

Minimal verification is implemented with Jest and Supertest.

Covered flows:

- auth signup/login flow
- rejecting admin signup
- host create and publish experience flow
- user blocked from creating an experience
- user blocked from admin-only block action
- admin allowed to block an experience

Run tests with:

```bash
npm test
```

Current result:

- `3` test suites passing
- `9` tests passing

## Project Notes

- The project is implemented against SQLite for this submission.
- Migrations run on startup and can also be executed manually.
- `app.ts` exports the Express app for tests, and `server.ts` is the only file that starts the HTTP listener.

## AI Usage Disclosure

In this submission, AI was utilized strictly as a development assistant to accelerate the coding process. The core engineering including the implementation plan, logic building, security architecture, API endpoint design, debugging, testing, and environment setup was entirely human-driven. AI tools were employed primarily to draft the baseline code syntax based on these predefined structural and logical requirements.
