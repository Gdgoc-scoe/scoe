# Deployment

The frontend is a static build; the backend is a stateless FastAPI service plus PostgreSQL and object storage. Two layouts work:

## Option A — one domain (recommended)

Serve the frontend and proxy `/api` and `/media` to the API from the same domain (e.g. Nginx, Caddy, or a platform rewrite). Cookies stay first-party and `SameSite=Lax` works.

```nginx
location /api/   { proxy_pass http://api:8000; proxy_set_header X-Forwarded-For $remote_addr; }
location /media/ { proxy_pass http://api:8000; }
location /       { root /srv/frontend/dist; try_files $uri /index.html; }
```

Backend env:

```env
ENVIRONMENT=production
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/gdg_scoe
SECRET_KEY=<64+ random characters>
FRONTEND_URL=https://gdg-scoe.example.org
API_URL=https://gdg-scoe.example.org
COOKIE_SECURE=true
COOKIE_SAMESITE=lax
TRUST_PROXY_HEADERS=true
STORAGE_BACKEND=supabase
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_KEY=<service role key — server only>
SUPABASE_BUCKET=gdg-scoe
```

Frontend: `npm run build`, leave `VITE_API_URL` empty.

## Option B — separate domains

E.g. frontend on Vercel/Netlify, API on Render/Railway/Fly.

- Frontend: set `VITE_API_URL=https://api.example.org` at build time. Add an SPA fallback rewrite (`/* → /index.html`).
- Backend: `FRONTEND_URL=https://site.example.org`, `API_URL=https://api.example.org`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`.
- Note: some browsers block third-party cookies. Option A avoids this entirely; prefer it if you can.

## Backend service

```bash
pip install -r requirements.txt
alembic upgrade head
python -m app.scripts.seed                       # first deploy only (safe to re-run)
python -m app.scripts.create_admin --email ...   # first deploy only
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2 --proxy-headers --forwarded-allow-ips "*" --timeout-keep-alive 75
```

`backend/Dockerfile` builds this image and runs migrations on start (`alembic upgrade head`, then uvicorn with `WEB_CONCURRENCY` workers on `$PORT`). It has a `HEALTHCHECK` on `/api/health`, which also checks the database and returns 503 if the DB is unreachable — point your platform's health probe there. `docker-compose.yml` runs Postgres + the API for local use only.

### Sizing and settings for a busy event

| Variable | Default | What it does |
|---|---|---|
| `WEB_CONCURRENCY` | 2 | API worker processes. Use about one per CPU core. |
| `DB_POOL_SIZE` / `DB_MAX_OVERFLOW` | 10 / 10 | DB connections **per worker**. Each worker also runs at most this many blocking requests at once; the rest queue instead of failing. |
| `DB_POOL_TIMEOUT` | 10 | Seconds to wait for a connection before replying 503 "busy" (with `Retry-After`). |
| `AUTH_RATE_LIMIT_PER_MINUTE` | 10 | Sign-in/register/password attempts per **account** per minute. |
| `AUTH_IP_LIMIT_PER_MINUTE` | 300 | Auth attempts per IP per minute. Kept high because a whole campus Wi-Fi can share one public IP. |
| `TRUSTED_PROXY_HOPS` | 1 | Proxies in front of the API that add `X-Forwarded-For` (nginx alone = 1; a CDN plus nginx = 2). The client IP is read from the right, so visitors can't fake it. |

**Database connections:** total = `WEB_CONCURRENCY × (DB_POOL_SIZE + DB_MAX_OVERFLOW)` (40 with the defaults). Keep it below your Postgres plan's connection limit. On Supabase, use the connection string your plan recommends for long-running servers, and lower the pool settings if you hit the limit.

**Caching:** signed-out visitors get public pages (home, events, leaderboard, arena lists and rankings, rewards, resources) from a 5-second in-memory cache in each worker, so a crowd hitting the homepage doesn't recompute it. Anyone signed in, including admins, always gets live data. Responses carry `X-Cache: HIT/MISS`.

**Sign-in rush:** passwords are hashed with bcrypt, which takes about 0.25 s of CPU per sign-in on purpose. Hashing runs on at most one thread per core, so it can't starve the rest of the site. A 2-core server handles roughly 6–8 password sign-ins per second; Google/GitHub sign-in and already-signed-in users cost nothing extra. If everyone will sign in at the same minute, have them sign in before the event starts or add cores.

### Load test (December 2026)

500 simulated users for 3 minutes, 20 new users per second. 70% browsed the public pages; 30% signed in, registered for an event, took a 10-question quiz, checked the leaderboard and redeemed a reward. Everything ran on **one 2-core machine** shared by the load generator, Postgres and 2 API workers, which is a harder setup than a real deployment.

| | Before fixes | After fixes |
|---|---|---|
| Requests | 33,218 | 33,549 (≈186/s) |
| Failed requests | 19% | **0** |
| Median / 95th / 99th percentile | 15 ms / 130 ms / — | **7 ms / 76 ms / 240 ms** |
| Quiz submit, 95th percentile | — | 350 ms |
| Password sign-in, median / 95th | mostly blocked (429) | 3.5 s / 12 s (150 users signing in at once on 2 cores) |

What failed before: everyone behind one IP was blocked from signing in after 10 tries, bcrypt held DB connections until the pool ran out (500 errors), and idle keep-alive connections were dropped. The load-test script is not part of the repo; rerun with any HTTP load tool against a staging copy, never against the live database.

Never run `app.scripts.seed_demo` in production (it refuses when `ENVIRONMENT=production`).

## Storage

- Create a **public** bucket in Supabase Storage (default name `gdg-scoe`). The API uploads with the service key, so the key must only live in backend env vars.
- Uploads are restricted to PNG/JPEG/WebP/GIF (checked by file content), ≤ `MAX_UPLOAD_MB`, and renamed to random names.

## OAuth

- Google Cloud Console → Credentials → OAuth client (Web). Authorised redirect URI: `{API_URL}/api/auth/oauth/google/callback`.
- GitHub → Settings → Developer settings → OAuth Apps. Callback URL: `{API_URL}/api/auth/oauth/github/callback`.
- Set the client ID/secret env vars; the buttons appear automatically.

## Production checklist

- [ ] `SECRET_KEY` is long and random (the app refuses the dev default in production).
- [ ] HTTPS everywhere, `COOKIE_SECURE=true`.
- [ ] `FRONTEND_URL`/`CORS_ORIGINS` list only your real origins.
- [ ] Database backups enabled.
- [ ] Auth rate limiting is per API process; with several instances, also rate-limit `/api/auth/*` at the proxy or platform.
- [ ] `TRUSTED_PROXY_HOPS` matches the number of proxies in front of the API.
- [ ] `WEB_CONCURRENCY × (DB_POOL_SIZE + DB_MAX_OVERFLOW)` is below the database's connection limit.
- [ ] The platform's health check points at `/api/health`.
- [ ] Consider hiding `/docs` and `/redoc` behind the proxy if you don't want the API schema public.
- [ ] Review the Privacy Policy and Terms pages with the organisers; set the contact email in Admin → Content → Settings.
- [ ] Replace the seeded stats/resources with whatever the organisers have verified.
