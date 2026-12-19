# Frontend — GDG On Campus SCOE

React 19 + TypeScript + Vite + Tailwind CSS 4. See the root `Readme.md` for full setup.

```bash
npm install
npm run dev        # http://localhost:5173 (proxies /api and /media to http://localhost:8000)
npm run build      # type-check + production build into dist/
npm test           # Vitest + React Testing Library
npm run test:e2e   # Playwright journeys (needs API + dev server + admin account)
```

- Routes live in `src/App.tsx` (pages are lazy-loaded).
- All server calls go through `src/lib/api.ts`; data hooks are in `src/lib/queries.ts`.
- API types are in `src/lib/types.ts` and mirror `backend/app/schemas` — update both together.
- Theme tokens (`bg-surface`, `text-ink`, `border-line`, …) are defined once in `src/styles/index.css`.
