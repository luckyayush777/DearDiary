# DearDiary — Codebase Guide

Personal productivity app for one user (no auth, local-first). Three pillars:
**DSA tracker** (spaced-repetition question bank with daily push notifications),
**Project progress tracker**, and a **Markdown notes / knowledge base**.

See [SPEC.md](SPEC.md) for the full product spec.

## Stack at a glance

| Layer        | Choice                                                              |
| ------------ | ------------------------------------------------------------------ |
| Monorepo     | npm workspaces — `packages/server`, `packages/client`              |
| API          | Hono + `@hono/node-server`                                         |
| DB           | SQLite (`better-sqlite3`) + Drizzle ORM                            |
| Validation   | Zod via `@hono/zod-validator`                                      |
| Scheduler    | `node-cron` (runs in-process with the server)                      |
| Push         | ntfy.sh (free, no account)                                         |
| Frontend     | React 19 + Vite 6 + Tailwind v4 + react-router-dom 7               |
| Data fetching| `@tanstack/react-query`                                            |
| Charts / MD  | `recharts`, `marked`                                               |

**Module system:** ESM everywhere with `"module": "NodeNext"`. Relative imports
**must** carry a `.js` extension even in `.ts`/`.tsx` source (e.g.
`import { api } from '../lib/api.js'`). Use `import type { ... }` for type-only imports.

## Running

```bash
npm run dev          # server (tsx watch) + client (vite) concurrently
npm run build        # builds server then client
npm run db:generate  # drizzle-kit: generate migration from schema changes
npm run db:migrate   # apply migrations
```

- Server: http://localhost:3001 — runs migrations on boot, then arms the scheduler.
- Client dev: http://localhost:5173 — proxies `/api` → `:3001` (see [vite.config.ts](packages/client/vite.config.ts)).
- In production the server serves the built client from `../client/dist`.
- SQLite file lives at [data/deardiary.db](data/) (gitignored data dir).

## Server layout — `packages/server/src/`

- [index.ts](packages/server/src/index.ts) — Hono app entry. Runs migrations, mounts
  `/api/*` routes, serves static client, arms scheduler. **Register new routers here.**
- `db/`
  - [schema.ts](packages/server/src/db/schema.ts) — Drizzle table definitions (source of truth for DB shape).
  - [client.ts](packages/server/src/db/client.ts) — the `db` instance (import `{ db }` from here).
  - [migrate.ts](packages/server/src/db/migrate.ts) — `runMigrations()`, called on boot.
  - `drizzle/` — generated SQL migrations + snapshots (don't hand-edit).
- `routes/` — one Hono router per domain: `dsa`, `projects`, `notes`, `stats`,
  `notifications`, `config`. Each exports `default router`, mounted at `/api/<name>`.
- `services/`
  - [scheduler.ts](packages/server/src/services/scheduler.ts) — node-cron job for the daily notification.
  - [weakTopicEngine.ts](packages/server/src/services/weakTopicEngine.ts) — picks weak topics / questions to review.
  - [notifier.ts](packages/server/src/services/notifier.ts) — sends ntfy.sh push.

### Route conventions
Routers use `zValidator('json', schema)` for body validation, `c.req.query()` for
query params, `c.req.param('id')` for path params, and return `c.json(...)`. Soft
deletes use an `is_active` flag (see DSA questions). Computed fields (e.g.
`last_reviewed_at`) are correlated subqueries in the `select`. Pattern reference:
[routes/dsa.ts](packages/server/src/routes/dsa.ts).

## Client layout — `packages/client/src/`

- [main.tsx](packages/client/src/main.tsx) — bootstraps `QueryClientProvider` + `BrowserRouter`.
- [App.tsx](packages/client/src/App.tsx) — route table. Layout = `<Sidebar/>` + `<main>` outlet. **Add new routes here.**
- `lib/`
  - [api.ts](packages/client/src/lib/api.ts) — typed `api` object; thin `fetch` wrapper over `/api`. **All HTTP goes through here.**
  - [types.ts](packages/client/src/lib/types.ts) — shared client types mirroring server responses.
- `pages/` — one component per route: `DsaDashboard`, `QuestionsList`, `ProjectsPage`, `NotesPage`, `SettingsPage`.
- `components/`
  - `layout/` — [Sidebar.tsx](packages/client/src/components/layout/Sidebar.tsx) (nav links live here — **add nav entries here**).
  - `ui/` — reusable bits: `StatCard`, `Badge`, `MarkdownViewer`.
  - `dsa/` — feature components: `TopicChart`, `ReviewModal`, `QuestionForm`.

### Frontend conventions
- Data via react-query: `useQuery({ queryKey, queryFn: () => api.x.y() })`;
  mutations call `qc.invalidateQueries({ queryKey })` on success. Default `staleTime` 30s.
- Styling is Tailwind utility classes inline; indigo (`indigo-600`) is the accent color.
- Unix-second timestamps from the DB → multiply by 1000 for `Date`.

## Data model (current tables)

`dsa_questions`, `review_sessions`, `notification_log`, `projects`,
`project_entries`, `notes`, `config` (key/value). See
[schema.ts](packages/server/src/db/schema.ts) for columns and enums.

## Adding a feature (checklist)

1. **Schema** — add/modify table in `db/schema.ts`, then `npm run db:generate` + `npm run db:migrate`.
2. **Route** — new `routes/<name>.ts` (Hono router + Zod schemas); mount it in `index.ts`.
3. **API client** — add methods + types in `lib/api.ts` and `lib/types.ts`.
4. **UI** — new `pages/<Name>.tsx`, register route in `App.tsx`, add nav link in `Sidebar.tsx`.
