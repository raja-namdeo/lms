# Toppercompass — Contributor & Owner TODO Sheet

> Keep this file updated in every PR. Mark `[x]` once verified so the next contributor or AI assistant knows exactly what is done and what remains.

## 1. Owner Setup (Only You — Raja)
- [ ] **GitHub Repository:** Push this `lms/` folder to a clean repo (or wipe/branch `git@github.com:raja-namdeo/edtech-platform.git`).
- [ ] **Branch Protection (PR Approval):** On GitHub → *Settings → Branches → Add branch protection rule* for `main`:
  - Check **Require a pull request before merging**
  - Check **Require approvals (1)**
  - Only you (`raja-namdeo`) can approve & merge PRs.
- [ ] **Google OAuth 2.0:**
  - Go to [Google Cloud Console](https://console.cloud.google.com/) → *APIs & Services → Credentials → Create OAuth Client ID (Web)*
  - Add Authorized redirect URI: `https://<your-domain>/api/auth/google/callback` (and `http://localhost:3000/api/auth/google/callback` for local)
  - Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `ADMIN_EMAILS=cse.rajanamdeo@gmail.com` in `.env` / hosting env vars.
- [ ] **Disable Default Login in Production:** Set `ENABLE_DEFAULT_LOGIN=false` once Google OAuth is live.
- [ ] **Secret Hygiene:** Confirm `.env` and `data/toppercompass.db` are NEVER committed to GitHub.
- [ ] **Hosting / Vercel Demo:**
  - Frontend (`dist/`) deploys directly on Vercel via `vercel.json`.
  - Backend (`server.js` with Node 22 built-in SQLite) deploys on a Node host (Railway / Render / Fly.io / VPS) with `HOST=0.0.0.0` and persistent volume for `data/`.

## 2. Already Completed (Verified)
- [x] Vite + React (TypeScript) + Tailwind CSS + Node 22 SQLite architecture.
- [x] Passwordless local profile switcher + 7-day (`604800s`) HMAC-signed HTTP-only cookie sessions.
- [x] Landing / Auth page with `ENABLE_DEFAULT_LOGIN` master toggle.
- [x] Minimalist circular Toppercompass logo + clean icon topbar (no redundant exam subtitle).
- [x] Dual-menu layout (Left sticky syllabus tree, Right Profile Drawer with exam dropdown).
- [x] True browser Fullscreen Focus Mode.
- [x] User text-selection highlighting (Yellow, Green, Blue, Rose) saved per profile in SQLite.
- [x] Circular green Human-Verified checkmark badge (Admin-only toggle enforced with `403` on backend).
- [x] Admin Console with **Curriculum Manager** + **Users Management** tab (list, add, promote/demote, delete).
- [x] Live OpenRouter (`deepseek/deepseek-chat`) integration tested (`200 OK`).
- [x] Rich AI Chatbot (`AIChatDrawer`) with Markdown rendering, copy button, typing dots, and auto-scroll.
- [x] Mains Thinking Evaluator & Admin AI Article Generator.
- [x] Exam-scoped Analytics + Digital Awards badges.
- [x] 478 UPSC CSE chapters (reordered starting at Prehistoric Period & Rock Art) + 6 MPPSC + 31 RRB chapters.
- [x] Vector **Nagara vs Dravida Temple Architecture** diagram component (prints crisp in PDF).
- [x] Booklet PDF Cover Page, Tabular Table of Contents, and Markdown (`.md`) exporter.
- [x] Redundant legacy `.jsx/.js/.css` files removed; `run.sh` portable launcher added.
- [x] Git repo initialized on `main` with remote `origin` (`https://github.com/raja-namdeo/lms.git`) and `.gitignore` protecting `.env`, `data/`, and `dist/`.
- [x] `/api/ai/proxy` endpoint added; Mains evaluator & AI chat upgraded to return Markdown comparison tables + visual flow/concept maps.
- [x] `ErrorBoundary`, `NotFoundView` (404), SEO meta/OG tags, `public/robots.txt`, and `public/sitemap.xml`.
- [x] Responsive `LandingPage` across phone/iPad/laptop/desktop + blue-screen UPSC pillar/route overlay & **Daily Study Reminders** in `HomeView`.
- [x] Reading Threshold Engine in `ChapterReaderView` (scroll depth ≥ 70% + active reading time ≥ 30s unlocks PYQ Quiz badge & progress bar).
- [x] Admin Console upgraded with **Analytics** & **Dev Goals** tabs.
- [x] PDF Export hardened against right-edge overflow (`@media print` width/flex/table/overflow fixes) + **Kalam handwriting font** for PDF downloads.
- [x] Book-style PDF redesign: removed Page 2 (TOC), proper `18mm 16mm` margins, chapter details in footer, Toppercompass branding only on full-blue Front Cover & End Cover pages.
- [x] GitHub Actions CI workflow (`.github/workflows/ci.yml`) added for automatic build checks on every push/PR to `main`.
- [x] Dark mode polish for table headers, figures, and native form inputs.

## 3. Open for Contributors (Good First PRs)
- [ ] Enrich remaining older migrated GS 1–3 notes with verified Wikimedia Commons image plates & SVG diagrams.
- [ ] Add verified explanations for remaining Prelims PYQs in `data-bank/prelims.json`.
- [ ] Populate RRB Station Master skeleton chapters (`db/foundations.js`).
- [ ] Wire full Google OAuth token exchange in `/api/auth/google/callback` (using `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`).
- [ ] Add Playwright/manual PDF snapshot QA for Safari/iPad vs Chrome A4 print.
