# CampusTrace — Smart Campus Recovery System

A full-stack campus lost-and-found recovery platform built with React, Vite, Tailwind CSS, Express.js, Mongoose/MongoDB, JWT authentication, and bcrypt password hashing.

## Architecture

- **Frontend (`src/`)**: React 19, Vite, Tailwind CSS v4, Lucide React icons, `@supabase/supabase-js`, custom History API SPA router, and responsive SVG analytics charts.
- **Backend (`backend/` + `server.ts`)**: Express REST API on port 3000 with Vite dev middleware, JWT + HttpOnly cookie auth, bcryptjs password hashing, role-based access control (`student` & `admin`), Multer image upload storage (`backend/uploads/`), and transparent multi-factor smart matching (`backend/services/matchingService.ts`).
- **Database (`backend/config/db.ts` & `supabase/schema.sql`)**: Connects to Supabase PostgreSQL (`users`, `lost_items`, `found_items`, `recovery_requests`, `notifications`) as primary backend when the schema is applied, or MongoDB via `MONGODB_URI`, with automatic persistent local storage fallback when neither external database is ready.

## Supabase Setup

1. Open your Supabase project (`mhvzaqjsojwgueleyovj`) → **SQL Editor**.
2. Paste and run the contents of `supabase/schema.sql` to create the 5 tables (`users`, `lost_items`, `found_items`, `recovery_requests`, `notifications`) and policies.
3. Once created, the backend automatically connects to Supabase and stores all registrations, lost/found reports, recovery requests, and notifications directly in your Supabase tables.

## Environment Variables

Copy `.env.example` to `.env` and configure optional values:

- `SUPABASE_URL` / `VITE_SUPABASE_URL`: Your Supabase project URL (`https://mhvzaqjsojwgueleyovj.supabase.co`).
- `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY`: Your Supabase publishable key.
- `SUPABASE_SERVICE_ROLE_KEY`: Optional server-only Supabase service role key for tightened RLS policies.
- `MONGODB_URI`: Optional MongoDB connection string.
- `ADMIN_PASSCODE`: Optional administrator passcode. When unset, the `/admin/login` page presents a secure one-time **First-Run Admin Setup** form to claim the administrator account.

## Installation & Execution

```bash
# Install dependencies
npm install

# Run full-stack development server (Express API + Vite frontend on port 3000)
npm run dev

# Type-check & build production frontend bundle
npm run lint
npm run build

# Run production server
NODE_ENV=production npm start
```

## Key API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo-student`, `GET /api/auth/admin/status`, `POST /api/auth/admin/claim`, `POST /api/auth/admin/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/change-password`
- **Lost & Found Items**: `GET/POST /api/lost`, `GET/PUT/DELETE /api/lost/:id`, `GET/POST /api/found`, `GET/PUT/DELETE /api/found/:id`, `POST /api/upload`
- **Smart Matching**: `GET /api/matches/my-matches`, `GET /api/matches/:itemId`
- **Recovery Requests**: `POST /api/recovery`, `GET /api/recovery/my-requests`, `GET /api/recovery`, `PUT /api/recovery/:id/status`
- **Notifications**: `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`
- **Admin**: `GET /api/admin/dashboard`, `GET /api/admin/users`, `PUT /api/admin/users/:id/status`, `GET /api/admin/reports`, `PUT /api/admin/items/:type/:id/moderate`, `GET /api/admin/analytics`
