# Contributing

Thanks for helping build the GDG On Campus SCOE platform! This guide keeps several people (and their AI assistants) working in one consistent codebase.

## Workflow

1. Open or pick an issue and say you're on it.
2. Branch from `main`: `feat/arena-timer`, `fix/leaderboard-ties`, `docs/api`.
3. Keep the change focused — no unrelated refactors.
4. Run the checks below, then open a pull request using the template.
5. At least one reviewer approves before merging. The Technical Lead signs off on architecture changes.

Commit messages: `feat: …`, `fix: …`, `docs: …`, `test: …`, `refactor: …`, `chore: …`.

## Checks before a PR

```bash
cd backend && pytest && alembic check
cd frontend && npm run build && npm test
```

Run the Playwright journeys (`npm run test:e2e`) when you touch sign-in, events, the Arena, the leaderboard or admin screens.

## Conventions

**Backend**
- Routers in `app/api` stay thin; put rules in `app/services`.
- Every request/response shape is a Pydantic schema in `app/schemas`.
- Raise `AppError` (or the helpers in `core/errors.py`) — never return ad-hoc error JSON.
- Scores and points are computed only on the server. Award points only through `scoring_service.award` with a unique `source_key`.
- Model change → `alembic revision --autogenerate`, read the generated file, commit it.
- Add a test for every behaviour you add or fix.

**Frontend**
- Server calls go through `src/lib/api.ts`; data fetching through hooks in `src/lib/queries.ts`.
- Keep `src/lib/types.ts` in sync with the backend schemas.
- Use the theme tokens (`bg-surface`, `text-ink`, `border-line`, `text-accent`, …) or explicit `dark:` variants — every screen must work in light and dark.
- Check 320 px, 390 px, 768 px, 1024 px and desktop. No horizontal scrolling, nothing hidden behind the floating nav.
- Buttons and links must do something: if a feature isn't available, show a clear state instead of a dead control.
- Use real content only. Never invent statistics, events, people or achievements; use an empty state.

## Security

- Never commit `.env` files, credentials or tokens.
- Don't log personal data or secrets.
- Report vulnerabilities privately to the organisers instead of opening a public issue.

By contributing you agree that your contributions are licensed under the MIT License and that you'll follow the [Code of Conduct](CODE_OF_CONDUCT.md).
