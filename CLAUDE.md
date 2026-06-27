# DearDiary — Codebase Guide

Personal productivity app for one user (no auth, local-first). Four pillars:
**DSA tracker** (spaced-repetition question bank with daily push notifications),
**DP Visualiser** (recursion-tree / DP-table builder, persisted to DB),
**Project progress tracker**, and a **Markdown notes / knowledge base**.

See [SPEC.md](SPEC.md) for the full product spec.

## Stack at a glance

| Layer         | Choice                                                              |
| ------------- | ------------------------------------------------------------------- |
| Monorepo      | npm workspaces — `packages/server`, `packages/client`               |
| API           | Hono + `@hono/node-server`                                          |
| DB            | SQLite (`better-sqlite3`) + Drizzle ORM                             |
| Validation    | Zod via `@hono/zod-validator`                                       |
| Scheduler     | `node-cron` (runs in-process with the server)                       |
| Push          | ntfy.sh (free, no account)                                          |
| Frontend      | React 19 + Vite 6 + Tailwind v4 + react-router-dom 7               |
| Data fetching | `@tanstack/react-query`                                             |
| Charts / MD   | `recharts`, `marked`                                                |
| Visualiser    | `roughjs` (hand-drawn canvas) + `d3-hierarchy` (tree layout)        |
| Tests         | Vitest (`npm run test` in `packages/client`)                        |

**Module system:** ESM everywhere with `"module": "NodeNext"`. Relative imports
**must** carry a `.js` extension even in `.ts`/`.tsx` source (e.g.
`import { api } from '../lib/api.js'`). Use `import type { ... }` for type-only imports.

## Running

```bash
npm run dev          # server (tsx watch) + client (vite) concurrently
npm run build        # builds server then client
npm run db:generate  # drizzle-kit: generate migration from schema changes
npm run db:migrate   # apply migrations
cd packages/client && npm run test   # vitest unit tests
```

- Server: http://localhost:3001 — runs migrations on boot, then arms the scheduler.
- Client dev: http://localhost:5173 — proxies `/api` → `:3001` (see [vite.config.ts](packages/client/vite.config.ts)).
- In production the server serves the built client from `../client/dist`.
- SQLite file lives at [data/deardiary.db](data/) (gitignored).

## Server layout — `packages/server/src/`

- [index.ts](packages/server/src/index.ts) — Hono app entry. Runs migrations, mounts
  `/api/*` routes, serves static client, arms scheduler. **Register new routers here.**
- `db/`
  - [schema.ts](packages/server/src/db/schema.ts) — Drizzle table definitions (source of truth for DB shape).
  - [client.ts](packages/server/src/db/client.ts) — exports `db` (Drizzle) and `sqlite` (raw better-sqlite3).
  - [migrate.ts](packages/server/src/db/migrate.ts) — `runMigrations()`, called on boot.
  - `drizzle/` — generated SQL migrations + snapshots (don't hand-edit).
- `routes/` — one Hono router per domain, each exports `default router`:
  - `dsa.ts` → `/api/dsa`
  - `projects.ts` → `/api/projects`
  - `notes.ts` → `/api/notes`
  - `stats.ts` → `/api/stats`
  - `notifications.ts` → `/api/notifications`
  - `config.ts` → `/api/config`
  - `visualiser.ts` → `/api/visualiser`
- `services/`
  - [scheduler.ts](packages/server/src/services/scheduler.ts) — node-cron job for the daily notification.
  - [weakTopicEngine.ts](packages/server/src/services/weakTopicEngine.ts) — picks weak topics / questions to review.
  - [notifier.ts](packages/server/src/services/notifier.ts) — sends ntfy.sh push. HTTP `Title:` header must stay Latin-1 (≤ U+00FF); the code sanitises with `.replace(/[^\x00-\xFF]/g, '?')`.

### Route conventions
Routers use `zValidator('json', schema)` for body validation, `c.req.query()` for
query params, `c.req.param('id')` for path params, and return `c.json(...)`. Soft
deletes use an `is_active` flag (see DSA questions). Computed fields (e.g.
`last_reviewed_at`) are correlated subqueries in the `select`. Pattern reference:
[routes/dsa.ts](packages/server/src/routes/dsa.ts).

When there's no data to act on (e.g. no questions to notify), return HTTP 200 with
`{ ok: false, error: '...' }` — not HTTP 400 — so the client `api` wrapper doesn't
throw and swallow the message.

## Client layout — `packages/client/src/`

- [main.tsx](packages/client/src/main.tsx) — bootstraps `QueryClientProvider` + `BrowserRouter`.
- [App.tsx](packages/client/src/App.tsx) — route table. Layout = `<Sidebar/>` + `<main>` outlet. **Add new routes here.**
- `lib/`
  - [api.ts](packages/client/src/lib/api.ts) — typed `api` object; thin `fetch` wrapper over `/api`. **All HTTP goes through here.**
  - [types.ts](packages/client/src/lib/types.ts) — shared client types mirroring server responses.
- `pages/` — one component per route:
  - `DsaDashboard`, `QuestionsList`, `ProjectsPage`, `NotesPage`, `SettingsPage`, `VisualiserPage`
- `components/`
  - `layout/` — [Sidebar.tsx](packages/client/src/components/layout/Sidebar.tsx) (nav links — **add nav entries here**).
  - `ui/` — reusable bits: `StatCard`, `Badge`, `MarkdownViewer`.
  - `dsa/` — feature components: `TopicChart`, `ReviewModal`, `QuestionForm`.
- `features/visualiser/` — self-contained DP Visualiser feature (see below).

### Frontend conventions
- Data via react-query: `useQuery({ queryKey, queryFn: () => api.x.y() })`;
  mutations call `qc.invalidateQueries({ queryKey })` on success. Default `staleTime` 30s.
- Styling is Tailwind utility classes inline; indigo (`indigo-600`) is the accent color.
- Unix-second timestamps from the DB → multiply by 1000 for `Date`.

## DP Visualiser feature — `packages/client/src/features/visualiser/`

Ported from the standalone [DPVisualiser/RecurViz](https://github.com/luckyayush777/DPVisualiser) app. Persistence moved from localStorage to the `visualisations` DB table.

| File | Role |
| ---- | ---- |
| [types.ts](packages/client/src/features/visualiser/types.ts) | All domain types: `RecursionTree`, `TreeNode`, `TreeEdge`, `StepEvent`, `DPData`, etc. |
| [store.ts](packages/client/src/features/visualiser/store.ts) | Pure immutable state functions: `addNode`, `deleteNode`, `updateNode`, `addStep`, `computeStatusAtStep`, `getCallStackAtStep`, etc. |
| [store.test.ts](packages/client/src/features/visualiser/store.test.ts) | 24 Vitest unit tests for store logic. |
| [layout.ts](packages/client/src/features/visualiser/layout.ts) | `tidyLayout(tree)` — d3-hierarchy tree layout → `Map<id, NodePos>`. |
| [theme.ts](packages/client/src/features/visualiser/theme.ts) | `LIGHT`/`DARK` theme objects; `Theme`/`NodeColors` interfaces. |
| [io.ts](packages/client/src/features/visualiser/io.ts) | `saveToAPI` / `loadFromAPI` (primary persistence) + `exportJSON` / `importJSON` / `exportPNG` (file I/O). |
| [visualiser.css](packages/client/src/features/visualiser/visualiser.css) | Scoped under `.visualiser-root` — range inputs, canvas sizing only. |
| `components/TreeCanvas.tsx` | roughjs canvas renderer; pan/zoom/drag/connect/add-node interactions. |
| `components/NodeEditor.tsx` | Node properties sidebar. |
| `components/StepsPanel.tsx` | Timeline playback slider. |
| `components/CallStackPanel.tsx` | Live call stack display. |
| `components/DPPanel.tsx` | DP table + cache-hit display. |
| `components/ArraysPanel.tsx` | Array visualisation panel. |

**Page:** [VisualiserPage.tsx](packages/client/src/pages/VisualiserPage.tsx) — reads `?question=<id>` param, loads or creates a visualisation, wraps everything in `<div className="visualiser-root">`.

**QuestionsList integration:** [QuestionsList.tsx](packages/client/src/pages/QuestionsList.tsx) fetches all visualisations, shows a 🌳 indicator for questions with a saved visualisation, and has a "Visualise" button that navigates to `/visualiser?question=<id>`.

## Data model (current tables)

| Table | Purpose |
| ----- | ------- |
| `dsa_questions` | Question bank; `is_active` for soft delete |
| `review_sessions` | Per-question review outcomes |
| `notification_log` | History of sent push notifications |
| `projects` | Project records with status enum |
| `project_entries` | Progress log entries per project |
| `notes` | Markdown notes with JSON tag array |
| `config` | Key/value settings (e.g. `ntfy_topic`) |
| `visualisations` | Saved recursion trees; optional FK to `dsa_questions` |

See [schema.ts](packages/server/src/db/schema.ts) for full column definitions.

## Adding a feature (checklist)

1. **Schema** — add/modify table in `db/schema.ts`, then `npm run db:generate` + `npm run db:migrate`.
2. **Route** — new `routes/<name>.ts` (Hono router + Zod schemas); mount it in `index.ts`.
3. **API client** — add methods + types in `lib/api.ts` and `lib/types.ts`.
4. **UI** — new `pages/<Name>.tsx`, register route in `App.tsx`, add nav link in `Sidebar.tsx`.
