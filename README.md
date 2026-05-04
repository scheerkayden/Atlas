# Atlas — Student Life Calendar Platform

Mobile-first student life calendar: one app for classes, school events, groups, campus map, and deals.

## Stack

- **Backend:** FastAPI (Python) + **Supabase** (PostgreSQL)
- **Auth:** JWT (register/login via API; token stored in app). Account creation via **student email** (optional domain allowlist). **Encrypted admin login** via `POST /auth/admin/login` with `admin_secret` second factor.
- **Security:** CORS, security headers (X-Content-Type-Options, X-Frame-Options, etc.), rate limiting on auth, password minimum 8 characters.
- **Mobile:** React Native (Expo)
- **Role model (Gap 1.1):** Option B — `User.role` is `student` or `school_admin`; "Coach" = owner of a group.
- **Campus map (Gap 2.2):** Tabor College map image with tappable pins; list of locations.

## Setup

### 1. Backend (PowerShell)

1. Create a [Supabase](https://supabase.com) project. In the SQL Editor, run the contents of `backend/supabase_schema.sql` to create tables and the default school.
2. In Supabase Dashboard → Settings → API: copy **Project URL** and **service_role** key (keep secret).

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env: set SUPABASE_URL, SUPABASE_SERVICE_KEY, JWT_SECRET, and optionally ADMIN_SECRET and STUDENT_EMAIL_DOMAINS
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

In a **new PowerShell window** (with the same venv activated), load sample events, dining, deals, and campus locations:

```powershell
cd backend
.\venv\Scripts\Activate.ps1
python seed_db.py
```

### 2. Mobile app (Expo)

```powershell
cd app
npm install
```

Create `app/.env` (or set in app.json `extra`):

- `EXPO_PUBLIC_API_URL` — Backend URL (e.g. `http://localhost:8000` or your machine IP for device)

**Campus map:** Place the Tabor College campus map image at `app/assets/images/campus-map.png`, or set `EXPO_PUBLIC_CAMPUS_MAP_URI` to a public URL of the image.

```powershell
npx expo start
```

Run on iOS simulator, Android emulator, or device (Expo Go).

## Features

- **Auth:** Register (with **student email**; optional domain allowlist via `STUDENT_EMAIL_DOMAINS`) and sign in via API; JWT stored in app and sent as `Authorization: Bearer <token>`. **Admin:** `POST /auth/admin/login` with `email`, `password`, and `admin_secret` for school_admin access.
- **Calendar:** Month view, tap day for event list. Color-coded categories. Feed toggles in Profile. Pull to refresh to see new group events (no realtime with SQLite).
- **Groups:** Create group (owner = “coach”), join with 6-letter code, leave. Only group owner can post events to that group.
- **Events:** Personal events; group events (owner posts → all members see after refresh); school feed (admin-managed).
- **Map:** Tabor College map with numbered pins; tap pin or list row for name, type, hours, storm/emergency badges.
- **Deals:** List coupons; claim to reveal code; save favorites.
- **Dining:** Daily menu (by date/meal) on Calendar for the selected day.

## Demo

1. Start backend, run `python seed_db.py`.
2. Start app, register a user with Tabor College.
3. Create a group, share join code, join from another account (or same).
4. As group owner, add an event (Calendar → Add event, choose group); members see it after pulling to refresh.
5. Open Map, tap a location. Open Deals, claim a coupon.

## API

All endpoints use JSON. Authenticated requests send `Authorization: Bearer <access_token>`. Register and login return `access_token` and `user_id`; use the token for all other API calls. Admin login: `POST /auth/admin/login` with body `{ "email", "password", "admin_secret" }`.

No secrets in source; config via environment variables. Industry-standard security: CORS, security headers, rate limiting on auth, password policy.
