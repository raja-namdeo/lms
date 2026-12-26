# Toppercompass — Portable Exam Study LMS

A minimal, textbook-grade, portable Learning Management System built for **top 0.1% rankers** preparing for **UPSC CSE**, **MPPSC SSE**, and **RRB Station Master**. Powered by **Vite + React (TypeScript)**, **Tailwind CSS**, and a zero-dependency **Node 22 + SQLite** local server.

## Quick Start

```bash
cd lms
./run.sh          # Local desktop: http://localhost:3000
./run.sh --lan    # iPad / Phone on same Wi-Fi (HOST=0.0.0.0)
```

`run.sh` automatically checks Node.js, installs missing dependencies, builds `dist/`, seeds SQLite if empty, picks a free port if `3000` is busy, and opens your browser.

## Environment Setup (`.env`)

Copy `.env.example` to `.env` and fill in only the keys you want to activate:

```bash
cp .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `PORT` / `HOST` | Server port (`3000`) and bind host (`127.0.0.1` or `0.0.0.0` for LAN) |
| `SESSION_SECRET` | Random secret used to sign 7-day (`604800s`) HTTP-only session cookies |
| `SESSION_MAX_AGE_SEC` | Session retention duration in seconds (default: `604800` = 7 days) |
| `ENABLE_DEFAULT_LOGIN` | `true` enables 1-click Learner/Admin login; set `false` to require Google OAuth only |
| `ADMIN_EMAILS` | Comma-separated Google emails auto-assigned `admin` role |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 credentials (placeholder wired in `/api/auth/google`) |
| `OPENROUTER_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | Activates live AI Mentor, Mains Thinking Evaluator, and Admin Article Generator |

## Key Features
- **Multi-Exam Architecture (SQLite):** `UPSC CSE` (478 chapters, hybrid chronological + thematic order), `MPPSC SSE`, and `RRB Station Master` (31-chapter skeleton).
- **Minimalist Dual-Menu + Fullscreen Focus Mode:** Collapsible left syllabus tree, right profile drawer (exam switcher, tools, reading settings, profile switcher), and browser-fullscreen Focus Mode.
- **User Text-Selection Highlighting:** Select any reading text to highlight in Yellow, Green, Blue, or Rose — saved per profile in SQLite.
- **Human-Verified Checkmark Badge:** Circular green checkmark on chapters; Admin-only toggle (`403` enforced server-side).
- **AI Integration:** Context-aware AI Mentor (auto-reads open chapter), Mains Thinking Evaluator, and Admin AI Article Generator.
- **Analytics & Digital Awards:** Exam-scoped study minutes, streaks, subject completion, mock test history, and course/time milestone badges.
- **Booklet PDF & Markdown Export:** A4 print stylesheet with branded Toppercompass cover page, tabular Table of Contents, running headers, anti-clipping table wrapping, and `.md` export.

## Useful Commands
```bash
npm start         # Start server (http://127.0.0.1:3000)
npm run lan       # Start for iPad/phone on local Wi-Fi
npm run build     # Build production frontend to dist/
npm run typecheck # Run TypeScript check
npm run seed      # Force re-seed SQLite from content/ and data-bank/
```

## Deployment Notes
- Single Node.js process (`node server.js`) serves both the REST API (`/api/*`) and built static frontend (`dist/`).
- Set `ENABLE_DEFAULT_LOGIN=false`, a strong `SESSION_SECRET`, and `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` before exposing publicly behind HTTPS.
- All user data lives in `data/toppercompass.db` — back up this single file to migrate anywhere.
