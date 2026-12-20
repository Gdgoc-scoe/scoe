<div align="center">

<img src="frontend/public/gdg-logo.svg" alt="GDG SCOE Logo" width="120" />

# GDG SCOE

### Google Developer Groups on Campus — SCOE

**Connect. Learn. Build. Innovate.**

A community-driven platform bringing students and developers together through events, interactive challenges, competitions and collaborative learning.

<br />

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Contributions Welcome](https://img.shields.io/badge/Contributions-Welcome-brightgreen.svg)](CONTRIBUTING.md)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-blue.svg)](https://github.com/aayush-borse)
[![Status](https://img.shields.io/badge/Status-In%20Development-orange.svg)]()

<br />

[Documentation](docs/architecture.md) · [Report an Issue](../../issues) · [Contributing](CONTRIBUTING.md)

</div>

---

## Overview

GDG SCOE is a centralized digital platform for the Google Developer Groups on Campus community at Sinhgad College of Engineering.

It brings together community events, interactive learning experiences, competitions and participant engagement under one platform.

Beyond event discovery, the platform provides an environment where participants can engage in technical challenges, demonstrate their skills, track their progress and connect with the developer community.

### What the platform offers

- **Events** — Discover upcoming activities and explore the community's event history.
- **Arena** — Participate in interactive quizzes, competitions and technical challenges.
- **Leaderboard** — Track performance, rankings and achievements.
- **User Profiles** — Maintain participation history and personal achievements.
- **Community** — Explore GDG SCOE initiatives and connect through social platforms.
- **Administration** — Manage events, activities, participants and platform content.

---

## Features

### 🏠 Home
A central introduction to GDG SCOE featuring:
- Community branding and introduction.
- Upcoming event highlights.
- Community statistics.
- Recent events.
- Learning and development initiatives.
- Social media integration.

### 📅 Events
A centralized repository of GDG SCOE activities.

Events are organized into:
- Upcoming Events
- Ongoing Events
- Past Events

Each event can include its description, schedule, registration details, resources, photographs and associated activities.

### ⚡ Arena
An interactive environment for event-specific activities.

Designed to support:
- Technical quizzes.
- Prompt engineering competitions.
- Interactive challenges.
- AI-powered activities.
- Timed assessments.
- Submission and evaluation workflows.

Activities can be configured independently for individual events.

### 🏆 Leaderboard
A centralized ranking system featuring:
- Overall rankings.
- Event-specific rankings.
- Quiz performance.
- Competition results.
- Points and achievements.

### 🎁 Rewards
A retro pixel-art prize shop where members spend the points they've earned:
- Coins = leaderboard points minus what's been spent; spending never lowers anyone's rank.
- Every request is checked by an admin, who sees where the member's points came from, before it's approved.
- Rejected or cancelled requests return the coins; stock and per-member limits are enforced on the server.

### 👤 User Accounts
Optional authentication with persistent participant profiles.

Authentication methods:
- Google Sign-In (needs OAuth credentials).
- GitHub Sign-In (needs OAuth credentials).
- Email and password.

Registered participants can track their activities, scores, achievements and participation history.

### 🛠️ Administration
A dedicated administrative interface for authorized organizers to manage:
- Events and registrations.
- Arena activities.
- Quizzes and competitions.
- Participant submissions.
- Results and leaderboards.
- Community announcements and resources.

---

## Design Philosophy

The platform follows a minimal, modern visual language inspired by Google's design identity.

Key design principles:

- Google-inspired colour palette.
- Clean typography and visual hierarchy.
- Minimal, purposeful interfaces.
- Subtle motion and interactive feedback.
- Responsive layouts.
- Accessible components.

### Adaptive Theming

The website supports three appearance preferences:

| Mode | Behaviour |
|---|---|
| System | Automatically follows device settings |
| Light | Light appearance |
| Dark | Dark appearance |

The default preference follows the visitor's operating system.

---

## Technology Stack

The platform is built with the following technologies.

### Frontend

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

- React — Component-based user interface.
- TypeScript — Type-safe development.
- Vite — Development and build tooling.
- Tailwind CSS — Utility-first styling.
- CSS animations + Lenis — motion and smooth scrolling (Framer Motion wasn't needed).
- React Router — Client-side routing.
- TanStack Query — Server-state management.
- Lucide React — Icon library.
- React Hook Form + Zod — Form handling and validation.

### Backend

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

- Python — Backend development.
- FastAPI — REST API framework.
- Pydantic — Data validation.
- SQLAlchemy — Database ORM.
- PostgreSQL — Relational database.
- Alembic — Database migrations.

### Development & Testing

![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?style=for-the-badge&logo=pytest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)

- Git and GitHub.
- Pytest.
- Vitest.
- React Testing Library.
- Playwright.
- GitHub Actions (see `.github/workflows/ci.yml`).

---

## Project Structure

```text
scoe/
├── frontend/                 React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/       layout (nav, header, footer), home sections, arena, events, ui
│   │   ├── pages/            Home, Events, EventDetail, Arena/*, Leaderboard, About,
│   │   │                     Resources, Login, Profile, User, Admin/*, Legal
│   │   ├── lib/              api client, auth + theme providers, queries, shared types
│   │   ├── data/             static chapter copy (vision, mission, team)
│   │   ├── styles/           design tokens + animations (index.css)
│   │   └── test/             Vitest + React Testing Library
│   └── e2e/                  Playwright participant/admin journeys
├── backend/                  FastAPI + SQLAlchemy + PostgreSQL
│   ├── app/
│   │   ├── api/              routers: auth, users, public (events/arena/leaderboard), admin
│   │   ├── core/             config, database, security, auth deps, errors, rate limit
│   │   ├── models/           SQLAlchemy models
│   │   ├── schemas/          Pydantic request/response models (the API contract)
│   │   ├── services/         business logic: events, arena/quiz engine, scoring, oauth, storage
│   │   ├── scripts/          seed, seed_demo (dev only), create_admin
│   │   └── main.py
│   ├── migrations/           Alembic
│   └── tests/                Pytest
├── docs/                     architecture, API, database, deployment, reference analysis
├── .github/                  CI, issue and PR templates
├── docker-compose.yml        Postgres + API for local development
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
└── LICENSE
```

---

## Getting Started

### Quick start on Windows (no database server needed)

Requires Python 3.10+ and Node.js 20+ on your PATH.

1. Double-click **`setup.bat`** once. It installs the backend and frontend packages, creates `backend/.env` with a fresh `SECRET_KEY`, builds a local SQLite database (`backend/gdg_scoe.db`), adds the starter content and lets you create an admin account.
2. Double-click **`start.bat`** whenever you want to work. It opens the API (port 8000) and the website (port 5173) in two windows and opens http://localhost:5173. Close those windows to stop.

SQLite is for local development only; use PostgreSQL for staging and production (steps below). To use Postgres locally, set `DATABASE_URL` in `backend/.env` before running `setup.bat`.

### Manual setup

### Prerequisites

- Node.js 20+ and npm
- Python 3.10+
- PostgreSQL 14+ (or Docker, see below)
- Git

### 1. Database

Create a database and user, for example in `psql`:

```sql
CREATE USER gdg WITH PASSWORD 'gdg';
CREATE DATABASE gdg_scoe OWNER gdg;
```

Or start Postgres with Docker: `docker compose up -d db`.

### 2. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows
# source venv/bin/activate        # macOS / Linux
pip install -r requirements-dev.txt
copy .env.example .env            # Windows  (cp on macOS/Linux) — then edit it
alembic upgrade head              # create tables
python -m app.scripts.seed        # official chapter content (stats, links, resources, proposed calendar)
python -m app.scripts.create_admin --email you@example.com --name "Your Name"
uvicorn app.main:app --reload
```

API docs: http://localhost:8000/docs

Optional, **local development only** — a labelled demo event with a quiz and a challenge to click through:

```bash
python -m app.scripts.seed_demo          # add
python -m app.scripts.seed_demo --remove # remove
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` and `/media` to the backend on port 8000, so sign-in cookies work without extra setup.

### 4. Tests

```bash
cd backend && pytest                       # uses a temporary SQLite DB by default
# against Postgres:  set TEST_DATABASE_URL=postgresql+psycopg://gdg:gdg@localhost:5432/gdg_scoe_test

cd frontend && npm test                    # Vitest component tests
cd frontend && npx playwright install chromium && npm run test:e2e
# e2e needs both servers running and an admin account:
#   E2E_ADMIN_EMAIL=you@example.com E2E_ADMIN_PASSWORD=... npm run test:e2e
```

---

## Environment Variables

Never commit real credentials. Copy the examples and fill them in:

- `backend/.env.example` — database URL, `SECRET_KEY`, URLs, cookie settings, Google/GitHub OAuth, storage (local or Supabase).
- `frontend/.env.example` — `VITE_API_URL` (only when the API is on another domain).

Google and GitHub sign-in stay hidden until their client ID and secret are set. Register these redirect URIs with each provider:

```text
{API_URL}/api/auth/oauth/google/callback
{API_URL}/api/auth/oauth/github/callback
```

See [docs/deployment.md](docs/deployment.md) for production settings.

---

## Contributing

Contributions are welcome.

Whether you're improving the interface, fixing bugs, implementing features or improving documentation, your contributions are appreciated.

### Contribution Workflow

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your implementation.
5. Commit using clear commit messages.
6. Open a Pull Request.

Example:

```bash
git checkout -b feat/arena-quiz
```

Commit your changes:

```bash
git add .
git commit -m "feat: implement arena quiz interface"
git push origin feat/arena-quiz
```

Submit a Pull Request against the main development branch.

### Contribution Guidelines

- Keep changes focused and maintainable.
- Follow existing coding conventions.
- Avoid unnecessary dependencies.
- Include tests for new functionality where appropriate.
- Document significant changes.
- Never commit credentials or sensitive information.
- Ensure existing functionality remains intact.

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.

---

## License

This project is distributed under the **MIT License**.

The MIT License permits reuse, modification, distribution and commercial use, subject to its terms.

See the [LICENSE](LICENSE) file for the complete license text.

---

## Acknowledgements

- [Google Developer Groups](https://developers.google.com/community/gdg) for fostering developer communities.
- [Google for Developers](https://developers.google.com/) for its developer ecosystem and resources.
- The GDG SCOE organizing team and contributors.
- Everyone who participates in and supports the community.

---

## Disclaimer

GDG SCOE is a student-led developer community.

Google, Google Developer Groups and associated trademarks belong to Google LLC. This project is not an official Google product and is not endorsed by Google.

---

<div align="center">

### Built for the developer community.

**Learn together. Build together. Grow together.**

<br />



</div>