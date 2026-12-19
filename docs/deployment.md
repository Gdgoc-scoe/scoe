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
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2 --proxy-headers
```

`backend/Dockerfile` builds this image and runs migrations on start. `docker-compose.yml` runs Postgres + the API for local use.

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
- [ ] Review the Privacy Policy and Terms pages with the organisers; set the contact email in Admin → Content → Settings.
- [ ] Replace the seeded stats/resources with whatever the organisers have verified.
