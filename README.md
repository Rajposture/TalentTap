# TalentTap — Recruiter Workspace for TimeTappers

TalentTap is a calm, high-precision recruiter dashboard designed for the TimeTappers UI/UX internship assignment. It is structured into two cleanly separated partitions — a modern React 19.3 **`frontend/`** and a ready-to-connect Express + MongoDB **`backend/`** REST API — so the product works immediately in browser sample-data mode and swaps to a live Express/MongoDB backend with a single environment variable.

---

## Repository structure

```text
TalentTap/
├── frontend/                   # React 19.3 + TypeScript 7 + Vite 8 + Tailwind CSS 4 SPA
│   ├── src/
│   │   ├── app/                # AppShell (liquid-glass chrome), ErrorBoundary, NotFoundPage
│   │   ├── styles/             # Design tokens (tokens.css) and three-layer styling (globals.css)
│   │   ├── domain/             # Models, pure selectors, Zod schemas, tenure logic, CSV engine
│   │   ├── data/               # RecruiterRepository contract, LocalStorageRepository, HttpRepository, seed data, React Query hooks
│   │   ├── state/              # Zustand UI preferences & Admin auth session stores
│   │   ├── components/
│   │   │   ├── ui/             # Restyled Radix primitives, Button, StatusBadge, GlassSurface, SpotlightCard, CountUp, AnimatedList
│   │   │   └── career/         # Signature Liquid Pearl-Thread CareerTimeline (compact + expanded + screen-reader text)
│   │   └── features/
│   │       ├── portal/         # Water-glass LandingPage (/), AdminLoginPage (/login), ApplyPage (/apply), AdminRoute guard
│   │       ├── applicants/     # Virtualized TanStack Table, MobileCardList, PipelineTabs, FilterBar, BulkActionBar, URL sync
│   │       ├── drawer/         # CandidateDrawer (desktop slide-over / mobile draggable sheet), Hold & Reject dialogs
│   │       ├── schedule/       # ScheduleInterviewDialog with live clash detection & message preview
│   │       ├── board/          # Lazy-loaded PipelineBoard (dnd-kit + keyboard Move menu)
│   │       ├── compare/        # Lazy-loaded 2–3 candidate CompareView
│   │       ├── insights/       # Lazy-loaded Recharts funnel, sources, and stage-time charts
│   │       ├── csv/            # CsvImportDialog (column mapping + validation) & formula-safe export
│   │       └── command/        # cmdk CommandPalette (⌘K) & keyboard shortcuts (J/K, S/H/R/I, /, ?)
│   ├── e2e/                    # Playwright end-to-end suite across 1440, 1024, 768, 390px
│   └── vercel.json             # SPA deep-link rewrite when deploying frontend/ directly
├── backend/                    # Express 5 + TypeScript 7 + Mongoose 9 REST API
│   └── src/
│       ├── domain/             # Shared domain models & Zod v4 request validation schemas
│       ├── data/               # Seed dataset matching frontend schema
│       ├── db/                 # Mongoose schemas/models + MongoBackendStore & MemoryBackendStore fallback
│       ├── routes/             # REST endpoints + Vitest/Supertest integration tests
│       └── scripts/            # Standalone MongoDB seed script
├── package.json                # Root orchestration scripts for both partitions
├── vercel.json                 # Root Vercel config (builds frontend/ with SPA rewrite)
├── DESIGN.md                   # ~2-page product & UX design rationale
└── README.md
```

---

## Local setup & commands

**Prerequisites:** Node.js `>= 20` (tested on Node `26.5.0` and npm `12.0.1`).

### 1. Install dependencies for both partitions
```bash
npm run install:all
```

### 2. Run the frontend (works immediately with built-in sample data)
```bash
npm run dev:frontend
```
Opens at `http://localhost:5173/` with two water-crystal portal choices:
- **Admin Recruiter Dashboard (`/login` → `/applicants`)** — default admin credentials: `admin@talenttap.in` / `TalentTap@2026` (one-click **Fill credentials** button included on `/login`, customizable via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`).
- **Applicant Portal (`/apply`)** — public form to submit a new candidate directly into MongoDB (or `localStorage` in sample-data mode); submissions appear immediately under **New** in the recruiter dashboard.

### 3. Run the backend (connects to MongoDB or falls back to seeded in-memory store)
```bash
cp backend/.env.example backend/.env
npm run dev:backend
```
- Without `MONGODB_URI`, the Express API boots immediately on `http://localhost:4000/api` using a seeded in-memory store.
- With `MONGODB_URI` set, it persists jobs, candidates, applications, interviews, notes, activities, and saved views to MongoDB via Mongoose (`npm --prefix backend run seed` to re-seed explicitly).
- To connect the frontend to the backend API (zero UI code changes), copy `frontend/.env.example` to `frontend/.env` and set:
  ```env
  VITE_API_BASE_URL=http://localhost:4000/api
  ```
- Both `backend/.env` and `frontend/.env` are gitignored so credentials and MongoDB URIs are never committed to GitHub.

### 4. Verification commands
```bash
npm run check                  # Runs typecheck, lint, unit tests, and production builds for frontend & backend
npm --prefix frontend run test:e2e   # Runs Playwright E2E across 1440, 1024, 768, and 390px
```

---

## Express + MongoDB REST API contract (`backend/`)

The frontend talks exclusively to `RecruiterRepository` (`frontend/src/data/repository.ts`), implemented by both `LocalStorageRepository` and `HttpRepository`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service health and active storage mode (`mongodb` \| `memory`) |
| `POST` | `/api/auth/login` | Public | Validates admin credentials and issues a signed HMAC-SHA256 bearer token |
| `GET` | `/api/auth/me` | Bearer | Validates active admin session token |
| `POST` | `/api/auth/logout` | Public | Ends client session cleanly |
| `GET` | `/api/jobs` | Public | Active job openings (used by `/apply` and dashboard) |
| `POST` | `/api/apply` | Public | Submits a new candidate application into MongoDB / store (`status: "new"`) |
| `GET` | `/api/workspace` | Admin | Full workspace snapshot (`jobs`, `candidates`, `applications`, `interviews`, `notes`, `activities`, `savedViews`) |
| `GET` | `/api/applications?jobId=&status=` | Admin | Filtered applications list |
| `GET` | `/api/applications/:id/activities` | Admin | Reverse-chronological activity log for an application |
| `PATCH` | `/api/applications/:id/status` | Admin | Stage transition (`toStatus`, optional `followUpDate`, required `rejectionReason` when `toStatus === "rejected"`) |
| `POST` | `/api/applications/bulk-status` | Admin | Bulk status transition with Zod-enforced reason on bulk reject |
| `POST` | `/api/applications/restore` | Admin | Restores previous application snapshots (powers Undo) |
| `POST` | `/api/applications/:id/interviews` | Admin | Creates an interview record and moves application to `scheduled` |
| `PUT` | `/api/applications/:id/notes` | Admin | Upserts recruiter note for an application |
| `POST` | `/api/applications/import` | Admin | Bulk-creates candidates + `new` applications from validated CSV rows |
| `POST` | `/api/saved-views` | Admin | Saves a named filter/sort view |
| `DELETE` | `/api/saved-views/:id` | Admin | Deletes a saved view |
| `POST` | `/api/reset` | Admin | Resets dataset back to the initial seed |

---

## Key technical & design decisions

- **Three-layer material discipline:** Solid high-contrast surfaces (`#FFFFFF`, `#0F1B2D`) for tables, drawers, and forms; liquid glass (`backdrop-filter: blur(18px) saturate(180%)`, subtle specular rim, optional SVG refraction filter) reserved strictly for navigation, floating toolbars, menus, command palette, and drawer headers (never stacked glass-on-glass, never on table rows); soft tactile controls with explicit visible 1px borders and focus rings.
- **Signature Career Timeline:** Every candidate displays a proportional horizontal career bar (compact in the table, expanded in the drawer and Compare view) sized by stint duration, with keyboard/tap segment tooltips and full screen-reader text equivalents — communicating tenure neutrally without judgmental labels.
- **React 19.3 + React Compiler + TanStack Table v9 + TypeScript 7:** Pinned exact versions across both partitions. Uses React 19.3 `<ViewTransition>` inside candidate detail transitions, TanStack Table v9 feature-gated `useTable` + TanStack Virtual for smooth scrolling, and Rolldown manual chunking with lazy-loaded `PipelineBoard`, `CompareView`, and `InsightsView`.
- **Adapted React Bits components:** `GlassSurface`, `CountUp`, and `AnimatedList` concepts (React Bits, MIT + Commons Clause — permitted for end-user applications) were audited and rebuilt cleanly in-repo with TalentTap's design tokens, `motion/react` springs, zero extra dependencies, and full `prefers-reduced-motion` / `prefers-reduced-transparency` compliance.
- **Formula-safe CSV export:** Cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with `'` per OWASP CSV injection guidance, and exports honor the Privacy toggle (`Hide salary & contact`).
- **Honest scheduling simulation:** Saving an interview updates status to `Scheduled` and runs real interviewer overlap clash detection, while stating clearly that no email or calendar invite is sent.

---

## Known limits

- **Simulated invites & resume links:** Scheduled interviews do not send real calendar invites, and seeded resume/portfolio URLs point to placeholder `example.invalid` links.
- **Single-recruiter session:** No multi-user auth or real-time WebSocket sync yet; actor attribution defaults to the active demo recruiter (`Priya Subramanian`).
- **No user research conducted yet:** All workflows reflect domain hypotheses and need usability validation with working recruiters (detailed in `DESIGN.md`).

---

## Roadmap

1. **Authentication & team roles:** Sign-in with role-based permissions (Recruiter, Hiring Manager, Interviewer) and real actor attribution.
2. **Real calendar & email integration:** Google Calendar / Outlook free-busy lookup to replace local clash detection, plus templated candidate invite emails.
3. **Resume PDF inline viewer:** Split-pane PDF preview inside the candidate drawer so recruiters never leave context.
4. **Server-side pagination & full-text search:** MongoDB Atlas Search + cursor pagination in `backend/` for openings with 1,000+ applicants.

---

## Deployment steps (Vercel)

Do not deploy from here — when you are ready to deploy the frontend to Vercel:

1. Push this repository to GitHub.
2. Import the repository in the Vercel dashboard.
   - **Option A (Repo root — recommended):** Keep Root Directory as `.` — the root `vercel.json` automatically builds `frontend/`, outputs `frontend/dist`, and applies the SPA rewrite `/(.*) -> /index.html` so deep links like `/applicants?candidate=app-cand-02` never 404.
   - **Option B (`frontend/` root):** Set Root Directory to `frontend` in Vercel Project Settings — `frontend/vercel.json` applies the same SPA rewrite.
3. *(Optional)* Deploy `backend/` to Render, Railway, or Fly.io with `MONGODB_URI` and `CORS_ORIGIN` configured, then set `VITE_API_BASE_URL=https://<your-api-host>/api` in Vercel Environment Variables and redeploy.
