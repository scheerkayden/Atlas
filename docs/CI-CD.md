# Atlas — CI/CD and Deployment Readiness

This document describes what must be verified before Atlas is safe to deploy. It is derived from the current repository layout, configuration, and runtime behavior. Automated CI runs via [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) on every push/PR to `main` or `master`. See [GITHUB-ACTIONS.md](./GITHUB-ACTIONS.md) for job details and secrets. Some checks (full Supabase integration) still require manual sign-off or repository secrets.

---

## 1. System overview

Atlas is a student-life platform with three deployable surfaces:

| Component | Path | Stack | Role |
|-----------|------|-------|------|
| **API** | `backend/` | FastAPI, Uvicorn, Supabase (PostgreSQL) | REST API, JWT auth, rate limiting, security headers |
| **Mobile app** | `app/` | React Native (Expo 55) | Primary product: calendar, groups, map, deals, dining |
| **Web UI (prototype)** | `atlasUI_extracted/` | Vite 6, React 19, TypeScript | Optional web client; uses `VITE_ATLAS_API_URL` |

**Data store:** Production API code expects Supabase tables defined in `backend/supabase_schema.sql` (TEXT IDs, `users` table with `password_hash`). The `supabase/migrations/` folder describes an alternate schema (`profiles` linked to `auth.users`, UUID types). **Do not mix them.** CI and deploy must apply the schema the backend actually uses (`backend/supabase_schema.sql` per README).

**Default school ID (seed):** `a0000000-0000-0000-0000-000000000001` (Tabor College).

---

## 2. Environments and secrets

### 2.1 Backend (`backend/.env`)

| Variable | Required | Production rule |
|----------|----------|-----------------|
| `SUPABASE_URL` | Yes | Project URL from Supabase dashboard |
| `SUPABASE_SERVICE_KEY` | Yes | **Service role** key — never commit; CI uses GitHub secrets |
| `JWT_SECRET` | Yes | Strong random value; not `change-me-in-production` |
| `JWT_ALGORITHM` | No | Default `HS256` |
| `ADMIN_SECRET` | Yes (if admin login used) | Strong secret; required for `POST /auth/admin/login` |
| `ALLOWED_ORIGINS` | Yes | Comma-separated app origins; **not** `*` in production |
| `AUTH_RATE_LIMIT_PER_MINUTE` | No | Default `10` |
| `STUDENT_EMAIL_DOMAINS` | Optional | Comma-separated domains (e.g. `tabor.edu`) |

Startup fails on DB access if Supabase is unset (`db.get_supabase()` raises). `/health` does **not** check database connectivity.

### 2.2 Mobile (`app/.env` or Expo `extra`)

| Variable | Required | Notes |
|----------|----------|-------|
| `EXPO_PUBLIC_API_URL` | Yes | HTTPS API URL in production |
| `EXPO_PUBLIC_CAMPUS_MAP_URI` | Optional | Public map image URL if not bundling `app/assets/images/campus-map.png` |

### 2.3 Web UI (`atlasUI_extracted/.env`)

| Variable | Required | Notes |
|----------|----------|-------|
| `VITE_ATLAS_API_URL` | Yes for API features | Default `http://localhost:8000` |
| `GEMINI_API_KEY` | Only if AI features enabled | From `.env.example`; not used by core Atlas API flows |

### 2.4 Secrets hygiene (gate)

- [ ] No `.env` files in git (`.gitignore` covers `.env`, `.env.local`)
- [ ] `JWT_SECRET`, `ADMIN_SECRET`, `SUPABASE_SERVICE_KEY` injected via CI/CD or host secrets only
- [ ] Service role key never shipped to mobile or web clients
- [ ] OpenAPI `/docs` disabled or protected in production if required by policy

---

## 3. Database and migrations

### 3.1 Schema apply (required once per environment)

1. Create Supabase project.
2. Run **`backend/supabase_schema.sql`** in the SQL Editor (documented in README).
3. Optionally run **`python seed_db.py`** from `backend/` for demo data (school, map pins, events, dining, deals).

### 3.2 CI checks

- [ ] SQL in `backend/supabase_schema.sql` applies cleanly on empty DB
- [ ] Default school row exists or seed creates `a0000000-0000-0000-0000-000000000001`
- [ ] **Schema drift:** `supabase/migrations/001_initial_schema.sql` is **not** the backend’s source of truth; flag any PR that changes migrations without updating `backend/supabase_schema.sql`

### 3.3 Tables used by API

`schools`, `users`, `user_calendar_preferences`, `groups`, `group_members`, `events`, `dining_menus`, `coupon_deals`, `user_favorite_deals`, `campus_locations` (see `backend/supabase_schema.sql`).

---

## 4. Recommended CI pipeline stages

Until GitHub Actions exist, run these locally or in your CI provider on every PR and before release.

### Stage A — Static analysis and install

| Job | Directory | Command | Pass criteria |
|-----|-----------|---------|---------------|
| Backend deps | `backend/` | `pip install -r requirements.txt` | No install errors |
| Backend lint (recommended) | `backend/` | `pip install ruff mypy` then `ruff check .` | Add when adopted; not in repo today |
| Mobile install | `app/` | `npm ci` | Lockfile consistent |
| Mobile typecheck | `app/` | `npx tsc --noEmit` | Zero TS errors (`strict: true`) |
| Web install | `atlasUI_extracted/` | `npm ci` | Lockfile consistent |
| Web typecheck | `atlasUI_extracted/` | `npm run lint` (`tsc --noEmit`) | Zero TS errors |
| Web build | `atlasUI_extracted/` | `npm run build` | `dist/` produced |

### Stage B — Backend smoke (requires Supabase test project)

Use a dedicated Supabase **test** project; never production credentials in PR CI.

| Step | Command / action | Pass criteria |
|------|------------------|---------------|
| Health | `GET /health` | `{"status":"ok"}` |
| Root | `GET /` | Contains `health`, `docs` |
| Auth script | `python check_auth.py` | Exit 0; password verify OK |
| OpenAPI | Fetch `/openapi.json` | All routers present (see §6) |

### Stage C — API contract / integration (automated target)

No pytest suite exists; **recommended** additions: `httpx` + `pytest` against `TestClient(main.app)` with env pointing at test Supabase.

Minimum scenarios to automate:

1. **Auth:** register → login → `GET /auth/me` with Bearer token  
2. **Auth negative:** duplicate register (400), bad password (401), password &lt; 8 chars (422)  
3. **Admin:** `POST /auth/admin/login` with wrong `admin_secret` (401); valid admin user + secret (200)  
4. **Schools (public):** `GET /schools`, `GET /schools/{id}`  
5. **Groups:** create → join with code → `GET /groups/my` → leave  
6. **Events:** create personal → `GET /events/my`; group owner posts group event; member sees after refresh query  
7. **Map:** `GET /map/locations/school/{school_id}` sorted by `number`  
8. **Dining:** `GET /dining/school/{school_id}?date=YYYY-MM-DD`  
9. **Deals:** list → favorite → `GET /deals/favorites`  
10. **Profile:** `GET/PATCH /profile/{user_id}`, preferences PUT/GET  
11. **Security headers:** any API response includes `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`  
12. **CORS:** preflight from allowed origin succeeds; blocked origin fails when `ALLOWED_ORIGINS` is restricted  
13. **Rate limit:** exceed `AUTH_RATE_LIMIT_PER_MINUTE` on `/auth/login` → 429  

### Stage D — Mobile / web build artifacts

| Artifact | Command | Deployment notes |
|----------|---------|------------------|
| Expo | EAS Build (`eas build`) or `npx expo export` | Store `EXPO_PUBLIC_API_URL` at build time |
| Web static | `cd atlasUI_extracted && npm run build` | Host `dist/` on CDN; set `VITE_ATLAS_API_URL` at build time |

### Stage E — Security and compliance gates

- [ ] `ALLOWED_ORIGINS` does not include `*` in staging/production  
- [ ] `JWT_SECRET` length ≥ 32 random bytes  
- [ ] `STUDENT_EMAIL_DOMAINS` enforced in prod if registration must be campus-only  
- [ ] Auth routes rate-limited (`slowapi` on `/auth/register`, `/auth/login`, `/auth/admin/login`)  
- [ ] Password policy: minimum 8 characters (`RegisterBody` validator)  
- [ ] Bcrypt password hashing (`auth_jwt.hash_password`)  
- [ ] Review **authorization gaps** before production (see §8)  

---

## 5. API surface (deployment smoke checklist)

Base URL: `{API_URL}`. Authenticated routes: `Authorization: Bearer <access_token>`.

### 5.1 Public / unauthenticated

| Method | Path | Notes |
|--------|------|-------|
| GET | `/` | API info |
| GET | `/health` | Liveness only; no DB ping |
| GET | `/docs`, `/openapi.json` | Swagger |
| GET | `/schools` | Lists schools (hits Supabase) |
| GET | `/schools/{school_id}` | 404 if missing |

### 5.2 Auth (`/auth`)

| Method | Path | Body / notes |
|--------|------|----------------|
| POST | `/auth/register` | `email`, `password` (≥8), `full_name`, `school_id`, optional `role` |
| POST | `/auth/login` | `email`, `password` |
| POST | `/auth/admin/login` | `email`, `password`, `admin_secret`; user must be `school_admin` |
| GET | `/auth/me` | Bearer required |

**Domain allowlist:** If `STUDENT_EMAIL_DOMAINS` is set, registration rejects other domains (400).

### 5.3 Authenticated domains

| Prefix | Key operations |
|--------|----------------|
| `/profile/{user_id}` | GET/PATCH own profile only (403 otherwise) |
| `/profile/{user_id}/preferences` | GET/PUT calendar category toggles |
| `/events` | GET `/my`, GET `/school/{school_id}`, POST create, PATCH/DELETE by id |
| `/groups` | CRUD-ish: list by school, create, join, leave, `/my`, `/{group_id}` |
| `/deals` | List, favorites, POST create deal |
| `/dining` | GET by school (+ optional `date`), POST upsert menu |
| `/map` | Campus locations by school; single location by id |

**Event categories:** `classes`, `school_events`, `sports`, `group`, `personal`, `dining`.

**Roles (data model):** `student` | `school_admin`; group “coach” = group `owner_id`.

---

## 6. End-to-end manual test plan (release QA)

Mirrors README “Demo” and core product flows. Run against **staging** API + staging mobile build.

### 6.1 Backend bootstrap

1. Apply `backend/supabase_schema.sql`.  
2. Set `backend/.env` with staging Supabase + secrets.  
3. `uvicorn main:app --host 0.0.0.0 --port 8000`  
4. `python seed_db.py`  
5. `python check_auth.py` — note test credentials printed  

### 6.2 Auth and profile

- [ ] Register student with allowed email domain (if configured)  
- [ ] Login; token stored in app (`app/lib/auth.ts` → AsyncStorage)  
- [ ] `GET /auth/me` returns correct `school_id`, `role`  
- [ ] Update profile name; preferences save and reload  

### 6.3 Calendar and events

- [ ] Month view loads `GET /events/my?school_id=...`  
- [ ] Create personal event; appears on calendar  
- [ ] School feed events visible (seed: Homecoming, etc.)  
- [ ] Category toggles in Profile filter displayed events  
- [ ] Pull-to-refresh shows new group events (no realtime)  

### 6.4 Groups

- [ ] User A creates group; receives 6-character `join_code`  
- [ ] User B joins via code  
- [ ] Owner posts group event; member sees after refresh  
- [ ] Owner cannot leave without transfer (400)  
- [ ] Non-owner can leave  

### 6.5 Map

- [ ] `GET /map/locations/school/{school_id}` returns pins  
- [ ] Map image loads (`campus-map.png` or `EXPO_PUBLIC_CAMPUS_MAP_URI`)  
- [ ] Tap pin / list row shows name, type, hours, storm/emergency flags  

### 6.6 Deals and dining

- [ ] Deals list excludes expired (`expires_at` &lt; today)  
- [ ] Favorite deal appears under favorites  
- [ ] Dining menu for selected date on Calendar  

### 6.7 Admin (if used)

- [ ] `POST /auth/admin/login` with `ADMIN_SECRET`  
- [ ] Non–`school_admin` receives 403  

### 6.8 Mobile-specific

- [ ] `EXPO_PUBLIC_API_URL` reachable from device/simulator (not `localhost` on physical device)  
- [ ] iOS and Android smoke on target SDK (Expo 55 / RN 0.73)  
- [ ] Deep link scheme `atlas` does not conflict (see `app/app.json`)  

### 6.9 Web UI (if deployed)

- [ ] `npm run build` succeeds  
- [ ] Login stores `atlas_token` in `localStorage` (`atlasUI_extracted/src/api.ts`)  
- [ ] API calls hit `VITE_ATLAS_API_URL`  

---

## 7. Deployment topology (suggested)

```mermaid
flowchart LR
  subgraph clients
    Expo[Expo app]
    Web[Vite static site]
  end
  subgraph cloud
    API[FastAPI / Uvicorn]
    SB[(Supabase Postgres)]
  end
  Expo -->|HTTPS + JWT| API
  Web -->|HTTPS + JWT| API
  API -->|service role| SB
```

| Target | Suggested hosting | Health check |
|--------|-------------------|--------------|
| API | Railway, Fly.io, Render, Azure Container Apps, etc. | `GET /health` |
| DB | Supabase managed | Supabase dashboard + optional SQL ping job |
| Mobile | Expo EAS → App Store / Play Store | N/A (client) |
| Web | S3 + CloudFront, Netlify, Vercel | Static 200 on `index.html` |

**Process manager:** `uvicorn main:app --host 0.0.0.0 --port $PORT` (no Dockerfile in repo; add one for container deploys).

**Post-deploy seed:** Run `seed_db.py` only in non-production or idempotent-safe environments (seed skips duplicate map rows; deals insert may duplicate without guards).

---

## 8. Known risks to test before production

These are behaviors in **current code**, not future recommendations:

1. **`/health` does not verify Supabase** — add a DB ping or dependency check for readiness probes.  
2. **`/schools` is unauthenticated** — acceptable for public directory; confirm for your threat model.  
3. **Event PATCH/DELETE** — require JWT but do not verify `created_by` / group ownership; test for IDOR.  
4. **`POST /deals` and `POST /dining`** — any authenticated user can create; no `school_admin` check.  
5. **Group events** — create path does not enforce “only owner can post to group”; verify app-layer restrictions.  
6. **Two schema tracks** — `supabase/migrations/` vs `backend/supabase_schema.sql`; wrong migration breaks deploy.  
7. **`atlasUI_extracted`** — includes unrelated deps (Gemini, Express, SQLite); treat as optional unless product scope includes it.  

---

## 9. Deployment readiness gate (summary)

Release is **ready** when all of the following are true:

| # | Gate |
|---|------|
| 1 | `backend/supabase_schema.sql` applied to target Supabase |
| 2 | All production secrets set and rotated from dev defaults |
| 3 | `ALLOWED_ORIGINS` lists real client URLs |
| 4 | CI Stage A (install + typecheck + web build) green |
| 5 | CI Stage B smoke (`/health`, `check_auth.py`) green on staging |
| 6 | §6 manual E2E checklist signed off on staging |
| 7 | Mobile build uses correct `EXPO_PUBLIC_API_URL` |
| 8 | Security review on §8 items documented or fixed |
| 9 | Rollback plan: previous API image + DB backup (Supabase PITR) |
| 10 | Monitoring: API logs, 5xx rate, auth failure rate, Supabase quotas |

---

## 10. GitHub Actions (implemented)

Workflow file: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

Documentation: [GITHUB-ACTIONS.md](./GITHUB-ACTIONS.md)

| Job | Command |
|-----|---------|
| Backend | `pytest tests/test_smoke.py` |
| Mobile | `npx tsc --noEmit` |
| Web | `npm run lint` + `npm run build` |
| Backend (Supabase) | `python check_auth.py` (optional; requires repo secrets) |

Store `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, and optionally `JWT_SECRET` in GitHub **Settings → Secrets and variables → Actions**.

---

## 11. Related files

| File | Purpose |
|------|---------|
| `README.md` | Local setup and demo flow |
| `backend/main.py` | App entry, CORS, security headers, routers |
| `backend/requirements.txt` | Python dependencies |
| `backend/.env.example` | Backend env template |
| `backend/check_auth.py` | Manual auth + Supabase smoke |
| `backend/seed_db.py` | Idempotent-ish demo seed |
| `backend/supabase_schema.sql` | **Authoritative** DB schema for API |
| `app/.env.example` | Mobile env template |
| `atlasUI_extracted/package.json` | Web build/lint scripts |

---

*Last aligned with repository structure: FastAPI backend, Expo mobile app, optional Vite web UI, Supabase data layer.*
