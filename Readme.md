<div align="center">

<img src="public/logo.png" alt="GDG SCOE Logo" width="120" />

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

[Website](#) · [Documentation](#) · [Report an Issue](../../issues) · [Contributing](CONTRIBUTING.md)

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

### 👤 User Accounts
Optional authentication with persistent participant profiles.

Planned authentication methods:
- Google Sign-In.
- GitHub Sign-In.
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

The proposed architecture uses the following technologies.

### Frontend

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

- React — Component-based user interface.
- TypeScript — Type-safe development.
- Vite — Development and build tooling.
- Tailwind CSS — Utility-first styling.
- Framer Motion — UI animations.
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
- GitHub Actions.

---

## Project Structure

The project follows a modular architecture to support independent development and maintainability.

```text
gdg-scoe/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       │   ├── Home/
│       │   ├── Events/
│       │   ├── Arena/
│       │   ├── Leaderboard/
│       │   ├── About/
│       │   ├── Profile/
│       │   └── Admin/
│       ├── hooks/
│       ├── services/
│       ├── contexts/
│       ├── types/
│       ├── utils/
│       └── styles/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── main.py
│   ├── migrations/
│   └── tests/
│
├── docs/
│   ├── architecture.md
│   ├── api.md
│   └── database.md
│
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
│
├── .gitignore
├── LICENSE
├── CONTRIBUTING.md
└── README.md
```

*The directory structure may evolve as development progresses.*

---

## Getting Started

### Prerequisites

Ensure the following are installed:

- Node.js (LTS)
- npm
- Python 3.10+
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone <repository-url>
cd gdg-scoe
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file using `.env.example`.

```env
VITE_API_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

On macOS/Linux:

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the backend `.env` file:

```env
DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/gdg_scoe

SECRET_KEY=your-secret-key
FRONTEND_URL=http://localhost:5173
```

Run database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

The API documentation will be available at:

```text
http://localhost:8000/docs
```

*Authentication provider credentials and storage configuration should be added through environment variables as required.*

---

## Environment Variables

Never commit actual credentials or secrets.

Maintain separate `.env.example` files for frontend and backend.

Typical configuration includes:

- Database connection.
- Authentication credentials.
- OAuth client IDs and secrets.
- Session or JWT signing keys.
- Storage configuration.
- Frontend and backend URLs.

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

This project is intended to be distributed under the **MIT License**.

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