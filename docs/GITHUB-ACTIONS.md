# GitHub Actions — Atlas CI

This repo runs automated checks on **every push and pull request** to `main` or `master` via [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).

For the full deployment-readiness checklist, see [CI-CD.md](./CI-CD.md).

---

## Workflow: `CI`

| Job | When it runs | What it does |
|-----|----------------|---------------|
| **Backend** | Always | Installs Python deps, runs `pytest tests/test_smoke.py` (health, OpenAPI, security headers — **no Supabase**) |
| **Mobile (Expo)** | Always | `npm ci`, `npx tsc --noEmit` in `app/` |
| **Web (Vite)** | Always | `npm ci`, `npm run lint`, `npm run build` in `atlasUI_extracted/` |
| **Backend (Supabase)** | Only if `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` repo secrets are set | Runs `python check_auth.py` against your Supabase test project |

Jobs **Backend**, **Mobile**, and **Web** run in parallel. **Backend (Supabase)** waits for **Backend** and is skipped on pull requests and when secrets are missing.

---

## Required repository secrets (optional integration job)

Add these under **Settings → Secrets and variables → Actions** (use a **dedicated Supabase test project**, not production):

| Secret | Purpose |
|--------|---------|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Service role key (server-only) |
| `JWT_SECRET` | Must match what the API uses in that environment |
| `ADMIN_SECRET` | Optional; only needed if you test admin login in CI |

If `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` are not set, the integration job is **skipped** and the rest of CI still passes.

---

## What runs locally (same as CI)

```bash
# Backend
cd backend
pip install -r requirements.txt pytest
pytest tests/test_smoke.py -v

# Mobile
cd app
npm ci
npx tsc --noEmit

# Web
cd atlasUI_extracted
npm ci
npm run lint
npm run build
```

With `.env` configured in `backend/`:

```bash
cd backend
python check_auth.py
```

---

## Branch protection (recommended)

On `main`, require status checks before merge:

- Backend
- Mobile (Expo)
- Web (Vite)

Optionally require **Backend (Supabase)** after secrets are configured.

**Settings → Branches → Add rule → Require status checks to pass**

---

## Troubleshooting

| Failure | Likely cause |
|---------|----------------|
| Backend pytest | Import or router change; run `pytest tests/test_smoke.py -v` locally |
| Mobile `tsc` | Type errors in `app/**/*.tsx`; fix or run `npx tsc --noEmit` in `app/` |
| Web `lint` / `build` | Type errors or missing `src/vite-env.d.ts`; run `npm run lint` in `atlasUI_extracted/` |
| `check_auth.py` | Wrong Supabase credentials, schema not applied (`backend/supabase_schema.sql`), or test user conflict |

---

## Files

| Path | Role |
|------|------|
| `.github/workflows/ci.yml` | Workflow definition |
| `backend/tests/test_smoke.py` | Database-free API smoke tests |
| `backend/check_auth.py` | Supabase auth smoke (integration job) |
| `docs/CI-CD.md` | Full deployment readiness guide |

---

## Extending CI

Suggested next steps (not implemented yet):

- Add `ruff` for Python linting
- Add `pytest` + `httpx` integration tests with a disposable Supabase project
- Path filters so mobile-only changes skip web jobs
- Separate `deploy.yml` workflow on release tags
