# AGENTS.md — Toppercompass LMS Codebase Guide

## Project Overview
Portable Exam Study LMS (UPSC CSE / MPPSC SSE / RRB Station Master) built with Vite + React (TypeScript), Tailwind CSS, and a zero-dependency Node 22 + built-in SQLite server (`node:sqlite`).

**Entry point:** `lms/server.js` — single process serves both REST API (`/api/*`) and static frontend (`dist/`).
**DB file:** `lms/data/toppercompass.db` (single SQLite file; back this up to migrate).
**Dev server:** `cd lms && ./run.sh` → `http://localhost:3000` (picks free port if 3000 busy).

## Key Source Layout
```
lms/
├── server.js                # HTTP server + all /api/* route handlers (Node 22, node:sqlite)
├── db/
│   ├── database.js          # getDb(), initSchema() — creates all SQLite tables + idempotent column migrations
│   ├── seed.js              # Seeds chapters/papers/content from content/ + data-bank/
│   ├── foundations.js       # UPSC/RRB chapter skeletons
│   ├── mppsc.js             # MPPSC papers/chapters/books
│   ├── turso.js             # Turso (libSQL) cloud sync helper (optional)
│   └── migrate-turso.js     # Push local schema/data to Turso
├── src/
│   ├── App.tsx              # Root: bootstrap, routing, trial timer, download banner, online users presence, focus mode
│   ├── types.ts             # All TS interfaces (Exam, Profile, AccessState, AIConfig, etc.)
│   ├── services/api.ts      # Fetch wrappers for every /api/* endpoint (+aiStudyPlan)
│   ├── services/aiService.ts# OpenRouter proxy helpers (summarizeChapter, generatePYQs, draftMissingChapter)
│   ├── views/
│   │   ├── HomeView.tsx     # Dashboard: KPIs, exam tracks, papers, reminders
│   │   ├── ChapterReaderView.tsx # Chapter reading with notes/highlights/AI chat
│   │   ├── TestsView.tsx    # Mock tests & PYQs
│   │   ├── BookletExportView.tsx # A4 PDF booklet export
│   │   └── (Analytics lives in ToolsViews.tsx; VideosView removed)
│   └── components/
│       ├── StudyPlanView.tsx       # Interactive AI/offline study plan maker (Q&A → plan)
│       ├── BookletPrintEngine.ts   # Isolated iframe print engine (injects app CSS)
│       ├── VerifiedIcon.tsx        # icons8 verified badge
│       ├── PricingModal.tsx        # Razorpay checkout UI
│       ├── OnboardingModal.tsx     # First-time profile setup
│       ├── PWAInstallPrompt.tsx    # App install popup
│       ├── AIChatDrawer.tsx        # Context-aware AI mentor chat
│       ├── PedagogicalBlocks.tsx   # SVG diagrams/maps (tc-flow rendering)
│       └── ProfileDrawer.tsx       # Right tools/exam-switcher/IAM drawer
├── public/                  # Static assets
├── dist/                    # Built frontend (gitignored? check .gitignore)
├── package.json             # Scripts: start, dev, build, lan, seed, turso:push, typecheck
├── .env / .env.example      # Env vars (SESSION_SECRET, RAZORPAY_*, GOOGLE_*, OPENROUTER_*, TURSO_*)
└── vercel.json              # Vercel deployment config
```

## Recent Changes (this session)
1. **Cross-course access (per-exam):** `paidExams` is derived from `enrollments` for that profile; a trial/paid plan does not unlock every exam. Keep the frontend `paidExams` in sync with the server.
2. **IAM presence:** `online_users` is intentionally FK-free (recreated without the stale FK on startup); heartbeat `POST /api/presence/heartbeat`, list `GET /api/presence/online`. Frontend shows "N online" and pings every 30s.
3. **AI Study Plan maker:** `POST /api/ai/study-plan` + `StudyPlanView.tsx` at `/plan`. Offline fallback is personalized (exam/date/days/hours/phase/books/weak-strong) and rendered with `marked` + sanitizer.
4. **Analytics:** Activity Trend uses Chart.js (`chart.js` + `react-chartjs-2`) via `ActivityLineChart` in `ToolsViews.tsx`; keep it responsive/dark-aware. Other charts remain CSS/SVG for print reliability.
5. **IAM preview & account access:** Admin "Preview Learner" is persisted in `localStorage` (`tc_preview_role`) so it survives refresh; it is cleared automatically for non-admin accounts. Non-admin accounts can only access their own profile; admins may switch to learner accounts directly, but entering an admin/contributor account requires a one-time, profile-bound code from `POST /api/admin/impersonate` (15 min, single use, reuse/expiry rejected). The saved role never changes via preview; "Back to Admin" clears it. Default login Admin promotes the primary-email profile if no admin exists.
6. **Google login:** Fixed `NULLIF(?, "")` → `NULLIF(?, '')` in the profile upsert (`server.js`); double quotes are identifiers in SQLite. Google GSI also requires the app origin (`http://localhost:3000`, `http://127.0.0.1:3000`) in Google Console → Authorized JavaScript origins.
7. **PDF booklet print:** `BookletPrintEngine.ts` clones the preview into an A4-sized iframe and injects the live app CSS (skipping `@media print`/`@page`) so Tailwind/layout matches; sheets are 210×295mm with 0 page margins and in-sheet footers. Keep engine overrides aligned with the preview. Backend-gated by the `pdf_print` feature flag.
8. **Roles & single admin:** `Profile.role` is `'admin' | 'contributor' | 'learner'`. Exactly one administrator must exist: the profile whose `email` is `cse.rajanamdeo@gmail.com` (the PRIMARY_ADMIN_EMAIL). On startup and on every role change, `enforceSingleAdmin()` promotes that profile to `admin` and demotes any other `admin` to `contributor`; the primary admin cannot be demoted, suspended, or deleted. Contributors (`isContributor`) can create/edit/reorder/delete chapters and verified toggles but cannot open admin-only tabs (users, referrals, AI budget, payments, analytics, feature flags). Admin endpoints now return a generic 403 that no longer exposes the primary email.
9. **Feature flags:** `feature_flags` table (`key`, `value_json`) with granular keys `ai_chat`, `ai_mains_eval`, `ai_study_plan`, `ai_article`, `pdf_print`, `pdf_markdown`, `banners`, `other` (master for extras), `analytics`, `books`, `maps`, `study_plan`. Legacy `ai` is migrated on boot into the four AI sub-flags. `GET /api/features` is public; `PUT /api/features` is admin-only. AI endpoints, `/api/booklet/chapters`, and `/api/settings/ai` PUT are backend-gated; the frontend gates banners, PDF/MD export, extras routes (`analytics`/`books`/`maps`/`plan`), and AI chat. `other=false` disables all extras; each extras key adds finer control.
10. **Admin impersonation codes:** `POST /api/admin/impersonate` (admin-only) creates a row in `admin_impersonation_grants` with a 10-char code, target profile, 15-minute expiry, and `used_at`. `POST /api/profiles/switch` accepts `switchCode`; non-admin users may only switch to their own profile, admins may switch to learners directly, and switching into an admin/contributor account requires a valid unused code issued by that admin. Reuse and expiry return 403.
11. **Razorpay UI:** `PricingModal` rewritten (cleaner cards, Best Value highlight, ₹1 test, TLS/HMAC trust note).
12. **Trial/download banners:** Header trial countdown + once-only 7-day app download banner (`first_seen_at`, localStorage dismiss); gated by `banners`.
13. **Bootstrap/null-safety:** skeleton while SQLite loads; guard `boot?.access?.trialDaysLeft` to avoid the null crash.
14. **Data consistency & reliability:** Runtime writes use the local SQLite file (`data/toppercompass.db`, WAL). Turso is only a manual mirror (`npm run turso:push` → `db/migrate-turso.js`), not live; `/api/health` reports this. Progress/test/referral/highlight writes use the session profile (`sess.pid`) and ignore client-supplied `profileId`. Multi-write flows (note+XP+activity, test submit+XP+activity, referral redeem, onboarding) run in transactions. Startup creates a consistent `VACUUM INTO` snapshot; keep last 10 in `data/backups`; admins can create/download via `POST /api/admin/backup` and `GET /api/admin/backup/download?file=...`. For true multi-instance/cloud sync, use one shared database (Turso/Postgres) behind an async DB layer; the current synchronous `node:sqlite` layer is single-instance.

## Testing Checklist
- `cd lms && npm run typecheck` → should print nothing (clean)
- `cd lms && npm run build` → `dist/` builds successfully
- `cd lms && ./run.sh` → server starts on port 3000 (or free port); no startup SQL errors
- Open `/plan` → generate a plan with no AI key: offline template is personalized and renders bold/lists/tables (no raw `**`)
- IAM: login Admin → open drawer → "Preview Learner" hides admin tools and persists across refresh; "Back to Admin" clears it. Non-admin accounts see only their own profile. Admin → non-learner account generates a one-time code and switches; reusing the code or using it without an admin session returns 403.
- Contributor: admin creates a contributor profile; contributor can create/edit chapters but gets 403 on `/api/admin/users`, cannot see the primary admin's email in the users table, and cannot switch to any other profile (self-only; 403 otherwise).
- Single admin: the `cse.rajanamdeo@gmail.com` account is the only `admin`; any other `admin` is demoted to `contributor` on startup/role change. The primary admin cannot be demoted, suspended, or deleted.
- Presence: `POST /api/presence/heartbeat` with `{profileId, sessionId, pagePath}` returns 200; `/api/presence/online` lists it (no 500 FK error)
- Feature flags: `GET /api/features` returns all sub-flags/definitions; admin `PUT /api/features` toggles them. Disabling `ai_chat` makes `/api/ai/chat` 403, disabling `pdf_print` makes `/api/booklet/chapters` 403, disabling `other`/an extras key hides its route, and disabling `pdf_markdown` disables the .md button.
- Impersonation: admin `POST /api/admin/impersonate` returns a code; switching with it returns 200 and marks it used. Reusing the code, using it as a non-admin, or switching without a required code returns 403.
- Data/sync: `GET /api/health` reports `db: local-sqlite` and `tursoLive: false`. A progress/test write with a forged `profileId` still writes to the session profile. Unauthenticated progress writes return 401. `POST /api/admin/backup` creates a downloadable SQLite snapshot in `data/backups` (last 10).
- Analytics: Activity Trend is a Chart.js canvas (non-blank, ~180px high); dark theme switches colors
- PDF booklet: preview vs "Save PDF" (A4, Margins None, Background graphics) — cover/TOC/padding/two-column/footers should match; check a long chapter that overflows one page
- Google Sign-In: add `http://localhost:3000` and `http://127.0.0.1:3000` to Google Console → Authorized JavaScript origins; otherwise GSI logs "origin is not allowed". Default Learner/Admin login works without Google.

## Common Gotchas
- Chapter order is **Paper → Subject → Unit → Chronological**: `/api/exam/:id` orders by `papers.order_index`, then `chapters.subject_order`, `unit_order`, `order_index`. Do not order by `subject_order` alone (GS1/GS2 subjects share 10–60 and interleave).
- Human-verified chapter titles must use `VerifiedIcon` (`src/components/VerifiedIcon.tsx`) next to the title in reader, sidebar, bookmarks/notes, search results, and admin chapter list. Avoid one-off inline "✓ Verified" badges.
- Port 3000 busy → `run.sh` auto-picks a free port; or `PORT=3001 node server.js`
- SQLite is experimental in Node 22 (harmless warning)
- `boot` is null until bootstrap completes → always guard with `boot?.` or `if (!boot) return`
- AI features are offline-preview mode unless an API key (`OPENROUTER_API_KEY`/`OPENAI_API_KEY`/`GEMINI_API_KEY`) is set in `.env` or UI
- Admin endpoints (`/api/admin/*`) require `role === 'admin'`; contributor role can edit chapter content but not admin console tabs. 403 responses no longer expose the primary admin email.
- Runtime is single-instance local SQLite. Do not run multiple servers with separate local data files expecting sync; use one persistent DB (or migrate to a shared Turso/Postgres-backed async layer). Use Google sign-in for cross-device identity (stable `google-<sha1(email)>` profile); default login is role-based and not portable.
- Google GSI: the browser origin must be in the OAuth client's Authorized JavaScript origins; local 3000/127.0.0.1 must be added explicitly. `127.0.0.1` and `localhost` are different origins.
- IAM "Preview Learner" persists in `localStorage` for admins and is cleared for non-admins; it must NOT call `updateProfile({role})`. Non-admin accounts are self-only; admins need a one-time code for admin/contributor accounts. Use "Back to Admin" to clear the preview.
- `online_users` has no foreign key (ephemeral presence); do not add one that can fail on stale Turso rows.
- Chart.js is used for the activity trend; other charts stay SVG/CSS when print/PDF fidelity matters.
