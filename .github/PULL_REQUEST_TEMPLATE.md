## Summary
<!-- Briefly describe what this PR changes and why. -->

## Type of Change
- [ ] Feature / Enhancement
- [ ] Bug Fix
- [ ] Content / Maps / Tables Improvement
- [ ] Docs / CI / Chore

## Automated Verification
- [ ] `npm run typecheck` passes (`0` errors)
- [ ] `npm run build` succeeds
- [ ] `node db/seed.js --force` succeeds with expected chapter/PYQ/map counts
- [ ] No `.env`, API keys, or `data/toppercompass.db` committed
- [ ] No disallowed non-public brand terms (`grep` hygiene check clean)

## Multi-Device QA Checklist
### Desktop (Chrome / Edge / Safari)
- [ ] Landing page renders cleanly with `Prepare · Practice · Perform.` tagline
- [ ] Google Sign-In works & Onboarding Modal opens for a new Google account
- [ ] AI Mentor opens from bottom-right floating button, supports full-screen & concept maps
- [ ] AI Settings shows masked key status, **Clear DB Key**, and **Test Connection** (no `Missing Authentication header`)
- [ ] A4 Booklet PDF preview matches downloaded PDF 1:1 (Micro notes & Active recall auto-expanded)
- [ ] Question Paper PDF includes full-blue Front Cover and End Cover
- [ ] One-click PWA Install / Download popup appears on new session

### iPad / Tablet
- [ ] Left syllabus sidebar & Right profile drawer open/close smoothly with zero overflow
- [ ] Atlas & Projected Maps render sharply with zero clipping
- [ ] Reading comfort themes (`ivory`, `sepia`, `dark`) have no light-background leaks in dark mode

### Mobile Phone
- [ ] `Toppercompass` title is clearly visible on the navbar
- [ ] `Overview` button does not overflow inside the syllabus sidebar
- [ ] Floating AI button in bottom-right does not block critical navigation
- [ ] Analytics bars, 30-day heatmap, Goal Setter & Pomodoro fit cleanly

## Core Feature Verification
- [ ] 15 years of Prelims (2011–2025) & all Mains (2013–2025) + Sectional Tests load cleanly
- [ ] AI Mains Evaluator works inside chapter Mains questions, related PYQs & Tests hub
- [ ] 7-day free trial banner + limited access enforcement verified (Admin retains full access)
- [ ] Razorpay checkout verified (test **₹1 Payment Verification Pass** visible in Admin → Payments)
- [ ] Admin Console: Custom/AI articles appear on top & delete cleanly; Users, AI Budget, Payments & Audit tabs load
- [ ] Search (`Ctrl+K`) highlights matching terms inside snippets
- [ ] Active hyperlinks work on Articles, judgments & official portals

## Deployment Follow-Up (Render / Vercel)
- [ ] Confirm Render env vars: `OPENROUTER_API_KEY` (single valid `sk-or-v1-...`), `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
- [ ] Run `npm run turso:push` to sync schema & data to Turso
- [ ] After verifying Google Login on Vercel, set `ENABLE_DEFAULT_LOGIN=false` on Render
