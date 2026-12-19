# Architecture

## Overview

```text
Browser ──► Frontend (React SPA, Vite build)
              │  fetch /api/*  (cookie session, X-GDG-Client header)
              ▼
           FastAPI app ──► PostgreSQL (SQLAlchemy 2, Alembic)
              │
              └──► Image storage (local /media in dev, Supabase Storage in production)
              └──► Google / GitHub OAuth (server-side code exchange)
```

- **Frontend** — a single-page app. Public pages work without an account. TanStack Query caches server data; React Hook Form + Zod validate forms before they reach the API (the API validates again).
- **Backend** — FastAPI with a thin router layer (`app/api`), Pydantic schemas as the API contract (`app/schemas`), business logic in services (`app/services`), and SQLAlchemy models (`app/models`). Queries live in services; there is no separate repository layer because each query is used by one service.
- **Database** — PostgreSQL in every environment except the fast unit-test default (SQLite). Migrations are managed with Alembic.

## Request flow

1. The browser calls `/api/...` with `credentials: 'include'`.
2. `csrf_and_logging` middleware rejects state-changing requests without the `X-GDG-Client` header. Browsers can only send that header cross-origin after a CORS preflight, and CORS only allows `FRONTEND_URL` (+ `CORS_ORIGINS`), so other sites can't forge requests with the session cookie.
3. `core/deps.py` reads the `gdg_session` cookie (a signed JWT with the user ID and `session_version`) and loads the user. Bumping `session_version` (password change, role change, "sign out everywhere", account disabled) invalidates every older token.
4. Role guards: `CurrentUser` (signed in), `Organizer` (organiser or admin), `Admin` (admin only).
5. Services raise `AppError`; `core/errors.py` renders every error as `{"error": {"code", "message", "details?"}}`.

## Authentication

| Method | Flow |
| --- | --- |
| Email + password | bcrypt (cost 12). Passwords 8–72 bytes. Login/register/password routes are rate-limited per IP. |
| Google | `/api/auth/oauth/google/start` → Google → `/callback` exchanges the code server-side, reads the OpenID userinfo. |
| GitHub | Same flow; uses the primary **verified** email from `/user/emails`. |

An OAuth identity links to an existing account only when the provider marks the email as verified, so an unverified provider email can never take over an email/password account. The `state` parameter is a signed, 10-minute token bound to a nonce cookie. The post-login `next` path must be a same-site relative path (no open redirects).

## Arena and scoring

- **Activity types**: `quiz` (timed MCQ, graded by the server), `submission` (text/link answer scored by organisers, e.g. Prompt Wars), `external` (instructions + an organiser-configured https launch link, e.g. a prepared ChatGPT conversation).
- **Quiz engine** (`services/arena_service.py`):
  - `start` creates an attempt with a server-side deadline (`min(now + time limit, activity end)`). Refreshing resumes the same attempt; the deadline never resets.
  - Answers autosave (`PUT /answers`). Option IDs are checked against the quiz.
  - `submit` grades on the server. After the deadline (+5 s grace) only answers saved *before* the deadline count. An abandoned attempt is graded automatically the next time it's looked at.
  - Correct answers are never sent to the client until the activity closes or results are published.
- **Points ledger** (`points_entries`): every award has a unique `source_key` (`activity:{id}:user:{uuid}`), so a result can't be awarded twice — enforced by a unique constraint, not just application code. Leaderboards are `SUM(points)` over the ledger, filtered by event or activity type. Ties share a rank.
- **Quizzes** award points as soon as the attempt is graded (the result is already verified). **Challenges** award points only when organisers publish results, and publishing is refused while any submission still needs a score.
- **Achievements**: automatic ones are granted by the server (`first-steps`, `perfect-score`, `event-explorer`, `podium`); organisers can create and award manual ones.

## Frontend structure

| Path | Purpose |
| --- | --- |
| `src/lib/api.ts` | fetch wrapper, `ApiError`, media URL helper |
| `src/lib/types.ts` | API contract types (mirror of `backend/app/schemas`) |
| `src/lib/queries.ts` | TanStack Query hooks and cache keys |
| `src/lib/auth.tsx` | session query, sign out, theme sync for signed-in users |
| `src/lib/theme.tsx` | System / Light / Dark with `prefers-color-scheme` listener |
| `src/styles/index.css` | design tokens (CSS variables for both themes), animations |
| `src/components/layout` | header, account menu, floating nav, footer, page shell |
| `src/pages` | one file per route; admin under `pages/admin` |

### Theming

`index.html` applies the saved theme before first paint (no flash). `ThemeProvider` keeps `<html class="dark">` in sync with the preference and listens for OS changes while "System" is selected. Colours used by new components come from semantic tokens (`bg-surface`, `text-ink`, `border-line`, …) whose values switch under `.dark`, so both themes are defined in one place.

## Conventions

- New API field → update the Pydantic schema, `frontend/src/lib/types.ts`, and add a migration if a column changes.
- Keep business rules in services, not routers or components.
- Every new feature needs a backend test; user-facing flows should be covered by the Playwright journeys.
