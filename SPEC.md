# DP Visualiser → DearDiary: Integration Plan

Integrating the standalone [DPVisualiser](https://github.com/luckyayush777/DPVisualiser)
(internally "RecurViz") into DearDiary as a first-class feature.

## Context

**DearDiary** is a server + client npm-workspaces monorepo (Hono + SQLite/Drizzle
backend, React 19 + Vite + Tailwind frontend). See [CLAUDE.md](CLAUDE.md) for the
full architecture.

**DPVisualiser** is a *standalone, backend-less* React 19 + Vite app (in an `app/`
subfolder) that renders recursion trees with `rough.js` + `d3-hierarchy`. All state
lives in React + `localStorage`; pure logic sits in `store.ts`. No server, no DB.

Because it's a pure frontend feature, the cleanest path is to fold its `src/` into
`packages/client` as a self-contained feature module behind a new `/visualiser`
route — not run it as a second app.

**Persistence decision:** saved visualisations are stored in SQLite (`deardiary.db`)
and can be linked to DSA questions, making the visualiser a true part of the app.

## Phase 1 — Vendor the visualiser frontend

- Create `packages/client/src/features/visualiser/`. Copy from the repo's `app/src/`:
  - `store.ts`, `types.ts`, `theme.ts`, `layout.ts`, `io.ts` → feature root
  - `components/{TreeCanvas,NodeEditor,StepsPanel,CallStackPanel,DPPanel,ArraysPanel}.tsx`
    → `features/visualiser/components/`
  - `store.test.ts` → alongside `store.ts`
- Add to `packages/client/package.json`: `roughjs`, `d3-hierarchy`,
  `@types/d3-hierarchy`, and `vitest` (dev). React 19 / Vite already present.
- **Rewrite every relative import to carry a `.js` extension** and split type-only
  imports to `import type` — required by DearDiary's `NodeNext` config. This is the
  biggest chunk of work.
- Scope its styles: namespace `App.css` / `index.css` under a `.visualiser-root`
  wrapper (or convert to CSS modules) so they don't bleed into the DSA / Notes /
  Projects pages.

## Phase 2 — Mount into the app shell

- Turn the repo's root `App.tsx` into `pages/VisualiserPage.tsx`, dropping its
  standalone `BrowserRouter` / root bootstrapping (DearDiary's `main.tsx` already
  provides those). Keep its internal tree state / `commit()` / `setTree` logic intact.
- Register `<Route path="/visualiser" .../>` in `App.tsx` and add a
  `🌳 DP Visualiser` link in `Sidebar.tsx`.
- At this point it runs embedded, still using localStorage — a verifiable checkpoint.

## Phase 3 — SQLite persistence

- **Schema** (`packages/server/src/db/schema.ts`): new `visualisations` table:
  - `id`, `title`, `tree_json` (text — serialized `RecursionTree`),
    `question_id` (nullable FK → `dsa_questions.id`), `created_at`, `updated_at`.
  - Run `npm run db:generate` + `npm run db:migrate`.
- **Route**: `packages/server/src/routes/visualiser.ts` (Hono + Zod), CRUD on
  visualisations, filterable by `question_id`. Mount at `/api/visualiser` in
  `index.ts`. Follow the `routes/dsa.ts` pattern.
- **API client**: add `api.visualiser.*` + types in `lib/api.ts` / `lib/types.ts`.
- **Adapt `io.ts`**: its save/load currently targets localStorage — repoint
  "Save" / "Load" to call `api.visualiser.*` (keep localStorage only as a draft /
  autosave buffer if desired).

## Phase 4 — Link to DSA questions (the payoff)

- In `QuestionsList.tsx` (and/or the question detail / `ReviewModal`), add an
  **"Open visualiser"** action that navigates to `/visualiser?question=<id>`.
- `VisualiserPage` reads `?question=`, loads that question's saved tree if one exists
  (`GET /api/visualiser?question_id=`), else starts blank and saves with that
  `question_id`.
- Show a small "has visualisation" indicator on questions that have one.

## Phase 5 — Tests & verification

- Port `store.test.ts`, add a `test` script to the client, run vitest.
- `npm run build` (server + client) and `npm run dev`; confirm `/visualiser` renders,
  save/load round-trips through SQLite, question-linking works, and the
  DSA / Notes / Projects pages are visually unaffected by the imported CSS.

## Notes / risks

- **Biggest effort:** Phase 1 import-extension rewrites + CSS scoping. Everything
  else is mechanical and follows existing DearDiary patterns.
- **Version drift:** DPVisualiser targets Vite 8 / TS ~6; DearDiary is Vite 6 /
  TS 5.7. The source is standard React 19 + `rough.js` + `d3-hierarchy` and should
  run fine on the older toolchain — no expected blockers, just worth a build check.
- Do this on a branch (the repo isn't git-initialized yet — `git init` first).
