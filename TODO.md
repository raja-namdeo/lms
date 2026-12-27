# Toppercompass — Detailed Setup & Go-Live TODO

> Deployed URLs:
> - **Custom Domain (Hostinger → Vercel):** https://toppercompass.com
> - **Frontend (Vercel Preview):** https://lms-chi-three.vercel.app/
> - **Backend (Render):** https://toppercompass-lms.onrender.com
> - **Primary Admin:** `cse.rajanamdeo@gmail.com`

---

## 1. Fix `Error: Missing Authentication header` (Immediate Action)
- [x] Open your local `.env` and Render → **Environment Variables**.
- [x] Replace `OPENROUTER_API_KEY` with **ONE** single valid key (`sk-or-v1-...`) — no spaces, no quotes, no duplicate keys pasted side-by-side.
  - *(We detected 2 `sk-` keys separated by a space in local `.env` and a malformed non-`sk-` key in SQLite `settings.ai_config`.)*
- [x] Inside the app, open **AI Assistant Settings** → click **Clear DB Key** (now ALWAYS visible!) → click **Test Connection**.

## 2. Turso Cloud Database Setup (Data Consistency Across Render Redeploys)
- [x] Install Turso CLI: `curl -sSfL https://get.tur.so/install.sh | bash`
- [x] Sign up & create DB:
  ```bash
  turso auth login
  turso db create toppercompass
  turso db show toppercompass --url
  turso db tokens create toppercompass
  ```
- [x] Add both variables to local `.env` AND Render Environment Variables:
  - `TURSO_DATABASE_URL=libsql://toppercompass-<org>.turso.io`
  - `TURSO_AUTH_TOKEN=<token>`
- [x] Push your current local SQLite schema + 515 chapters + 1,202 Prelims + 888 Mains + user notes to Turso:
  ```bash
  npm run turso:push
  ```
- [ ] *(Optional next upgrade)* Ask to switch runtime read/writes in `server.js` from local `node:sqlite` directly to async Turso HTTP/libSQL queries so Render stays 100% stateless.

## 3. Google OAuth 2.0 Setup (Turn Off Default Login Safely)
- [x] Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → OAuth consent screen** (External → add your email as test user or publish).
- [x] **Credentials → Create Credentials → OAuth client ID → Web application**:
  - **Authorized JavaScript origins:**
    - `https://lms-chi-three.vercel.app`
    - `https://toppercompass-lms.onrender.com`
    - `http://localhost:5173`
    - `http://localhost:3000`
  - **Authorized redirect URIs:**
    - `https://lms-chi-three.vercel.app`
    - `https://toppercompass-lms.onrender.com/api/auth/google/callback`
    - `http://localhost:3000/api/auth/google/callback`
- [x] Set on **Render** & local `.env`:
  - `GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com`
  - `GOOGLE_CLIENT_SECRET=<your-client-secret>`
  - `ADMIN_EMAILS=<your-admin-gmail>`
- [x] Test signing in with Google on `https://lms-chi-three.vercel.app/` and verify the **Onboarding Modal** (Name, Exam, Target Date, Daily Goal, Optional) appears for a new Google account.
- [-] Once verified, disable quick login by setting:
  - `ENABLE_DEFAULT_LOGIN=false` , verified on local for now.

## 4. Razorpay Payment Gateway Setup (₹499 UPSC / ₹399 MPPSC / ₹299 RRB / ₹699 Bundle)
- [x] Sign in at [Razorpay Dashboard](https://dashboard.razorpay.com/) → **Account & Settings → API Keys**.
- [x] Generate **Test Mode** keys first, test a ₹499 / ₹299 payment end-to-end, then switch to **Live Mode** keys after KYC approval.
- [x] Add to **Render** Environment Variables & local `.env`:
  - `RAZORPAY_KEY_ID=rzp_live_...` (or `rzp_test_...`)
  - `RAZORPAY_KEY_SECRET=<secret>`
- [x] **₹1 Checkout Verification Pass** (`test-1rs`) added to Razorpay plans so you can test live ₹1 payments end-to-end.
- [ ] Run one ₹1 checkout on live Render/Vercel and confirm it shows under **Admin Console → Payments**.

## 5. Hostinger Domain (`toppercompass.com`) & SEO Setup
- [x] Canonical URL, `robots.txt`, `sitemap.xml`, OpenGraph, Twitter Card & JSON-LD updated to `https://toppercompass.com/`.
- [ ] In **Vercel → Project → Settings → Domains**, add `toppercompass.com` and `www.toppercompass.com`.
- [ ] In **Hostinger DNS Zone**, add the A record (`@` → `76.76.21.21`) and CNAME (`www` → `cname.vercel-dns.com`) shown by Vercel.
- [ ] In **Google Cloud Console → OAuth**, add `https://toppercompass.com` and `https://www.toppercompass.com` to **Authorized JavaScript origins**.
- [ ] Submit `https://toppercompass.com/sitemap.xml` inside [Google Search Console](https://search.google.com/search-console) after DNS propagation.

## 6. Reference Notes Cross-Verification
- [ ] Copy or move your external PDF/notes folder into `lms/reference-notes/` (sandboxed runs cannot read arbitrary folders outside `study-lms-kit (1)`), then run a coverage audit to fill any remaining UPSC GS or Optional topics.
- [ ] Inside any chapter, Admins can click **Edit Chapter → + video** to embed exact verified YouTube lecture URLs (e.g. Sansad TV / NCERT official lectures).

## 7. Completed Engineering Milestones
- [x] Scrubbed proprietary brand keywords from all 29 codebase/content files.
- [x] Fixed 19 split markdown tables, 59 escaped operator artifacts, and enriched Sociology Optional with eGyanKosh (IGNOU) & standard reference synthesis.
- [x] Wired **8 projected atlas maps** (`data-bank/maps.json`) + vector climatology/security diagrams + guaranteed **1 visual per article page** (both reader & Booklet PDF).
- [x] Upgraded **Question Paper PDF** with full-blue Front Cover, End Cover, and Toppercompass branding.
- [x] Fixed AI `Missing Authentication header` root cause with server-side key sanitization, fallback routing, masked status, and **Test Connection** button.
- [x] Upgraded **Analytics** with overall/daily/paper progress bars, 30-day streak heatmap, PYQ accuracy bar, time-per-subject chart, and one-time Goal Setter.
- [x] Added **7-day Free Trial**, Google Onboarding modal, and role-based access banner (Admin full access, Learner trial/upgrade).
- [x] One-click **PWA Install / Download** popup on every new session (Desktop, iPad, Phone).
- [x] Removed redundant unused files (`public/globe.json`, legacy `data/progress-raja.json`, `data/users.json`) and enforced 7-day trial / limited learner access vs Admin full access.
- [x] Fixed `src/services/aiService.ts` key check bug (`cfg?.apiKey` → server-side sanitized proxy) and Tailwind `grid-cols-15` heatmap bug.
- [x] Upgraded `MapsAtlasView` to default directly to the 8 real projected atlas maps with clean labels.
- [x] Removed Reading Threshold bar, fixed mobile navbar title + Overview button leak + dark mode light backgrounds, and moved AI Mentor to floating bottom-right button with full-screen & concept map support.
