<div align="center">

<img src="frontend/public/gdg-logo.svg" alt="GDG SCOE" width="112" />

# GDG SCOE

### Google Developer Groups on Campus · Sinhgad College of Engineering

**Connect. Learn. Build. Innovate.**

A community platform for discovering events, participating in technical challenges, celebrating achievements, and growing together as developers.

[![License: MIT](https://img.shields.io/github/license/Gdgoc-scoe/scoe?style=flat-square)](LICENSE)
[![Last Commit](https://img.shields.io/github/last-commit/Gdgoc-scoe/scoe?style=flat-square)](https://github.com/Gdgoc-scoe/scoe/commits/main)
[![Open Issues](https://img.shields.io/github/issues/Gdgoc-scoe/scoe?style=flat-square)](https://github.com/Gdgoc-scoe/scoe/issues)
[![Pull Requests](https://img.shields.io/github/issues-pr/Gdgoc-scoe/scoe?style=flat-square)](https://github.com/Gdgoc-scoe/scoe/pulls)

[Explore the platform](https://github.com/Gdgoc-scoe/scoe) ·
[Documentation](docs/architecture.md) ·
[Contributing](CONTRIBUTING.md) ·
[Report a bug](https://github.com/Gdgoc-scoe/scoe/issues/new)

</div>

---

## Table of contents

- [About the project](#about-the-project)
- [Platform capabilities](#platform-capabilities)
- [Technology stack](#technology-stack)
- [Architecture at a glance](#architecture-at-a-glance)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Quick start on Windows](#quick-start-on-windows)
  - [Run with Docker and PostgreSQL](#run-with-docker-and-postgresql)
  - [Manual setup](#manual-setup)
- [Configuration](#configuration)
- [Running tests](#running-tests)
- [Useful development commands](#useful-development-commands)
- [Contributing](#contributing)
- [Security](#security)
- [Documentation](#documentation)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## About the project

**GDG SCOE** is a centralized digital platform for the Google Developer Groups on Campus community at Sinhgad College of Engineering.

The platform brings community activities and technical learning into one place. Participants can discover events, take part in interactive experiences, follow their progress, and stay connected with the developer community. Organizers have dedicated tools to manage platform content and participant activities.

The project is built as a full-stack application with a React and TypeScript frontend, a Python and FastAPI backend, and a relational database.

### Project goals

- Make community events and learning opportunities easy to discover.
- Give participants a place to take part in quizzes and technical challenges.
- Make participation, scores, and achievements easier to follow.
- Give authorized organizers tools to manage events and activities.
- Keep the codebase modular, testable, and approachable for contributors.

## Platform capabilities

| Area | What it provides |
|---|---|
| **Home** | Community introduction, event highlights, statistics, and recent activity. |
| **Events** | Upcoming, ongoing, and past events with descriptions, schedules, registration details, resources, and photographs. |
| **Arena** | Event-linked quizzes, timed assessments, interactive challenges, and submission workflows. |
| **Leaderboard** | Overall and event-specific rankings, performance, points, and achievements. |
| **Rewards** | A points-based reward experience with administrator review, stock controls, and server-side validation. |
| **Participant accounts** | Persistent profiles and participation history, with email/password and optional Google or GitHub OAuth sign-in. |
| **Administration** | Authorized management of events, arena activities, submissions, results, and community content. |
| **Appearance** | Responsive interface with system, light, and dark theme preferences. |

> Authentication providers that require OAuth credentials remain unavailable until the corresponding provider configuration is supplied.

## Technology stack

### Frontend

| Technology | Role |
|---|---|
| [React](https://react.dev/) | Component-based user interface |
| [TypeScript](https://www.typescriptlang.org/) | Static typing |
| [Vite](https://vite.dev/) | Development server and build tooling |
| [Tailwind CSS](https://tailwindcss.com/) | Utility-first styling |
| [React Router](https://reactrouter.com/) | Client-side routing |
| [TanStack Query](https://tanstack.com/query) | Server-state and data-fetching workflows |
| [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) | Form state and schema validation |
| [Lucide](https://lucide.dev/) | Icons |
| [Lenis](https://lenis.darkroom.engineering/) | Smooth scrolling |

### Backend and data

| Technology | Role |
|---|---|
| [Python](https://www.python.org/) | Backend language |
| [FastAPI](https://fastapi.tiangolo.com/) | REST API framework |
| [Pydantic](https://docs.pydantic.dev/) | Request and response validation |
| [SQLAlchemy](https://www.sqlalchemy.org/) | ORM and database access |
| [PostgreSQL](https://www.postgresql.org/) | Primary relational database |
| [Alembic](https://alembic.sqlalchemy.org/) | Database schema migrations |

SQLite is also supported by the Windows quick-start workflow for local development.

### Quality and tooling

- **Pytest** — backend tests.
- **Vitest** and **React Testing Library** — frontend component and unit tests.
- **Playwright** — browser-based end-to-end journeys.
- **Git and GitHub** — version control and collaboration.
- **Docker Compose** — local PostgreSQL and API services.

---

## Architecture at a glance

The application is organized into three main parts:

```mermaid
flowchart TD
    U[Participant / Administrator] --> FE[Frontend<br/>React + TypeScript + Vite]
    FE --> API[Backend API<br/>FastAPI]
    API --> AUTH[Authentication & Authorization]
    API --> SERVICES[Application Services]
    SERVICES --> DB[(PostgreSQL)]
    SERVICES --> MEDIA[Media Storage]
    FE -->|HTTP / JSON| API
```

- **Frontend:** renders participant and administrator experiences and communicates with the backend through the API client.
- **Backend:** exposes API routes, validates data, enforces access rules, and delegates application logic to service modules.
- **Database and media:** persist application data and uploaded media.

For deeper technical details, see the [architecture documentation](docs/architecture.md).

## Repository layout

```text
scoe/
├── frontend/
│   ├── src/
│   │   ├── components/       # Shared UI, layout, events, arena components
│   │   ├── pages/            # Home, events, arena, leaderboard, admin, and more
│   │   ├── lib/              # API client, providers, queries, and shared types
│   │   ├── data/             # Static community content
│   │   ├── styles/           # Design tokens, global styles, and animations
│   │   └── test/             # Frontend tests
│   └── e2e/                  # Playwright end-to-end journeys
├── backend/
│   ├── app/
│   │   ├── api/              # API routers
│   │   ├── core/             # Configuration, database, security, and shared utilities
│   │   ├── models/           # SQLAlchemy models
│   │   ├── schemas/          # Pydantic schemas
│   │   ├── services/         # Application and business logic
│   │   ├── scripts/          # Seed and administrative scripts
│   │   └── main.py           # FastAPI application entry point
│   ├── migrations/           # Alembic migrations
│   └── tests/                # Backend tests
├── docs/                     # Architecture, API, database, and deployment docs
├── .github/                  # Repository automation and contribution templates
├── docker-compose.yml        # Local PostgreSQL and API services
├── setup.bat                 # Windows development setup
├── start.bat                 # Windows development launcher
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
└── LICENSE
```

---

## Getting started

Choose the setup path that best fits your environment. The Windows scripts provide the quickest local setup; Docker Compose is a convenient option for running PostgreSQL and the API.

### Prerequisites

For manual development, install:

- **Git**
- **Node.js 20 or later** and npm
- **Python 3.10 or later**
- **PostgreSQL 14 or later**, or Docker Desktop with Docker Compose

Check your installed versions:

```bash
git --version
node --version
npm --version
python --version
```

On some systems, use `python3 --version` instead of `python --version`.

### Quick start on Windows

The repository includes Windows setup and launch scripts.

1. Install Python 3.10+ and Node.js 20+ and make sure both are available on your `PATH`.
2. Run `setup.bat` once. It installs project dependencies, prepares the backend environment, initializes a local SQLite database, seeds starter content, and guides you through creating an administrator account.
3. Run `start.bat` whenever you want to develop. It starts the API and frontend in separate terminal windows and opens the frontend.

Open:

- **Frontend:** http://localhost:5173
- **API documentation:** http://localhost:8000/docs

The SQLite workflow is intended for local development. Use PostgreSQL for a shared, staging, or production environment.

### Run with Docker and PostgreSQL

This starts the PostgreSQL database and FastAPI service defined in `docker-compose.yml`. Run these commands from the repository root.

```bash
docker compose up -d --build db api
```

Check service status:

```bash
docker compose ps
```

Apply the starter content and create an administrator account:

```bash
docker compose exec api python -m app.scripts.seed
docker compose exec api python -m app.scripts.create_admin --email you@example.com --name "Your Name"
```

Start the frontend in a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The frontend development server is configured to proxy `/api` and `/media` requests to the local API.

Useful Docker commands:

```bash
docker compose logs -f api
docker compose logs -f db
docker compose stop
```

To stop and remove the containers while retaining named volumes:

```bash
docker compose down
```

Do not use `docker compose down -v` unless you intentionally want to delete the local database and media volumes.

### Manual setup

The following steps are for a local PostgreSQL-backed development environment.

#### 1. Clone the repository

```bash
git clone https://github.com/Gdgoc-scoe/scoe.git
cd scoe
```

#### 2. Create and start PostgreSQL

You can use a local PostgreSQL installation or start the database service with Docker:

```bash
docker compose up -d db
```

For a local PostgreSQL instance, create a development database and user. The credentials below are examples for local development only:

```sql
CREATE USER gdg WITH PASSWORD 'change-this-local-password';
CREATE DATABASE gdg_scoe OWNER gdg;
```

#### 3. Configure and start the backend

Create a virtual environment from the repository root:

```bash
cd backend
python -m venv venv
```

Activate it:

**macOS / Linux**

```bash
source venv/bin/activate
```

**Windows PowerShell**

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install -r requirements-dev.txt
```

Create your environment file:

**macOS / Linux**

```bash
cp .env.example .env
```

**Windows Command Prompt**

```bat
copy .env.example .env
```

Edit `backend/.env` and set the database URL and required application settings for your environment. Do not use example development credentials in a deployed environment.

Initialize the database and seed the chapter content:

```bash
alembic upgrade head
python -m app.scripts.seed
```

Create an administrator account:

```bash
python -m app.scripts.create_admin --email you@example.com --name "Your Name"
```

Start the API:

```bash
uvicorn app.main:app --reload
```

The API is available at:

- API base: http://localhost:8000
- Interactive API docs: http://localhost:8000/docs

Optional development-only demo data:

```bash
python -m app.scripts.seed_demo
```

Remove the demo data with:

```bash
python -m app.scripts.seed_demo --remove
```

#### 4. Configure and start the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

The Vite development server proxies `/api` and `/media` to the backend running on port `8000`.

---

## Configuration

Environment-specific settings belong in local `.env` files. Example templates are provided:

| File | Purpose |
|---|---|
| `backend/.env.example` | Backend database connection, secret key, application URLs, cookie settings, OAuth, and storage configuration |
| `frontend/.env.example` | Frontend environment configuration, including `VITE_API_URL` when the API is hosted on a different origin |

### OAuth configuration

Google and GitHub sign-in require credentials from the respective provider. Configure the credentials in the backend environment and register the matching callback URLs with each OAuth application:

```text
{API_URL}/api/auth/oauth/google/callback
{API_URL}/api/auth/oauth/github/callback
```

See the [deployment guide](docs/deployment.md) for production configuration.

> **Configuration and secrets:** Never commit `.env` files, OAuth secrets, database passwords, API keys, or production credentials. Keep frontend variables prefixed with `VITE_` free of secrets because they are exposed to the browser.

---

## Running tests

Run the checks relevant to the code you changed before opening a pull request.

### Backend

From the repository root:

```bash
cd backend
pytest
alembic check
```

The backend test suite uses a temporary SQLite database by default. To test against PostgreSQL, configure `TEST_DATABASE_URL` for a dedicated test database.

Example:

```text
postgresql+psycopg://gdg:gdg@localhost:5432/gdg_scoe_test
```

### Frontend

From the repository root:

```bash
cd frontend
npm test
npm run build
```

### End-to-end tests

Install the Playwright browser:

```bash
cd frontend
npx playwright install chromium
```

Start the backend and frontend, ensure an administrator account is available, then run:

```bash
npm run test:e2e
```

The end-to-end suite requires the application servers to be running and the test administrator credentials to be configured. Follow the instructions in the Playwright configuration and test files for the required environment variables.

---

## Useful development commands

| Task | Command |
|---|---|
| Start database | `docker compose up -d db` |
| Start database and API | `docker compose up -d --build db api` |
| View running services | `docker compose ps` |
| Follow API logs | `docker compose logs -f api` |
| Run database migrations | `cd backend && alembic upgrade head` |
| Seed chapter content | `cd backend && python -m app.scripts.seed` |
| Start backend | `cd backend && uvicorn app.main:app --reload` |
| Start frontend | `cd frontend && npm run dev` |
| Run backend tests | `cd backend && pytest` |
| Run frontend tests | `cd frontend && npm test` |
| Build frontend | `cd frontend && npm run build` |

---

## Contributing

Contributions are welcome. Whether you are fixing a bug, improving the interface, adding a capability, writing tests, or improving documentation, your work can help the community.

Before contributing, please read:

- [CONTRIBUTING.md](CONTRIBUTING.md) — workflow, engineering conventions, and required checks.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community expectations.

### Contribution workflow

1. Browse the [open issues](https://github.com/Gdgoc-scoe/scoe/issues) or discuss a proposed change with the maintainers.
2. Create a focused branch from `main`.
3. Implement the change and add or update tests where appropriate.
4. Run the relevant checks locally.
5. Commit with a descriptive message.
6. Open a pull request and explain the motivation, implementation, and validation performed.
7. Address review feedback. Changes are merged after the required review and approval.

Example:

```bash
git checkout main
git pull origin main
git checkout -b feat/meaningful-feature
```

After making and testing your changes:

```bash
git add .
git commit -m "feat: describe the change"
git push origin feat/meaningful-feature
```

Then open a pull request against `main`.

### Engineering expectations

- Keep pull requests focused and avoid unrelated refactoring.
- Follow the existing frontend and backend architecture.
- Add tests for new behavior and bug fixes.
- Keep API schemas and frontend types aligned.
- Do not trust client-submitted scores or points; sensitive calculations must remain server-side.
- Update documentation when behavior or setup instructions change.
- Never commit credentials, generated databases, local media, or personal data.
- Make sure the interface works in both light and dark themes and across supported screen sizes.

---

## Security

Please do not report security vulnerabilities in public issues.

If you discover a potential vulnerability, share it privately with the project maintainers or organizers so it can be investigated responsibly.

Never commit secrets, credentials, tokens, private keys, or real user data.

## Documentation

Additional project documentation is maintained in [`docs/`](docs/):

- [Architecture](docs/architecture.md)
- [API reference](docs/api.md)
- [Deployment](docs/deployment.md)

For local development conventions and review requirements, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This project is distributed under the [MIT License](LICENSE). You may use, modify, and distribute the software in accordance with the terms of that license.

## Acknowledgements

- [Google Developer Groups](https://developers.google.com/community/gdg) for supporting developer communities.
- [Google for Developers](https://developers.google.com/) for its developer ecosystem and resources.
- The GDG SCOE organizing team, contributors, and everyone who participates in community activities.

---

<div align="center">

**Built for the developer community.**

*Learn together. Build together. Grow together.*

</div>

## Disclaimer

GDG SCOE is a student-led community project. Google, Google Developer Groups, and their associated names and trademarks belong to Google LLC. This project is not an official Google product and is not endorsed by Google.
