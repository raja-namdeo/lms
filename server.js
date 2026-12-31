// Toppercompass — Zero-dependency Node 22 + built-in SQLite + .env + 7-day Cookie Auth Server
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getDb, ROOT } from './db/database.js';
import { runSeed } from './db/seed.js';
import { isTursoConfigured, tursoPing } from './db/turso.js';

// Zero-dependency .env loader (does not overwrite already-set process.env vars)
function loadEnv() {
  const envFile = path.join(ROOT, '.env');
  if (!fs.existsSync(envFile)) return;
  for (const raw of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadEnv();

const SESSION_SECRET = process.env.SESSION_SECRET || 'toppercompass-dev-secret-please-change';
const SESSION_MAX_AGE = Number(process.env.SESSION_MAX_AGE_SEC || 604800); // 7 days = 604800 seconds
const ENABLE_DEFAULT_LOGIN = String(process.env.ENABLE_DEFAULT_LOGIN ?? 'true').toLowerCase() === 'true';
const GOOGLE_CLIENT_ID = String(process.env.GOOGLE_CLIENT_ID || '').trim().replace(/^['"]|['"]$/g, '');
const GOOGLE_CLIENT_SECRET = String(process.env.GOOGLE_CLIENT_SECRET || '').trim().replace(/^['"]|['"]$/g, '');
const RAZORPAY_KEY_ID = String(process.env.RAZORPAY_KEY_ID || '').trim().replace(/^['"]|['"]$/g, '');
const RAZORPAY_KEY_SECRET = String(process.env.RAZORPAY_KEY_SECRET || '').trim().replace(/^['"]|['"]$/g, '');
const PRIMARY_ADMIN_EMAIL = 'cse.rajanamdeo@gmail.com';
const envAdmins = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const ADMIN_EMAILS = [...new Set([PRIMARY_ADMIN_EMAIL, ...envAdmins])];
const ALLOWED_ORIGINS = new Set([
  'https://toppercompass.com',
  'https://www.toppercompass.com',
  'https://lms-chi-three.vercel.app',
  'https://toppercompass-lms.onrender.com',
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL || ''
].filter(Boolean));

const PAYMENT_PLANS = [
  {
    id: 'upsc-cse-pro',
    exam_id: 'upsc-cse',
    title: 'UPSC CSE Complete Pass',
    price_inr: 499,
    duration_days: 365,
    badge: 'Most Popular',
    features: ['All GS 1–4, Essay & Sociology Optional notes', '15 Years Prelims & Mains PYQ Bank', 'AI Mains Answer Evaluator & Maps', 'A4 Booklet & Mock PDF Downloads']
  },
  {
    id: 'mppsc-sse-pro',
    exam_id: 'mppsc-sse',
    title: 'MPPSC SSE Complete Pass',
    price_inr: 399,
    duration_days: 365,
    badge: 'State PSC',
    features: ['Complete MPPSC Mains & Prelims syllabus', 'MP Special notes & revision tables', 'AI Mentor & Answer Evaluator', 'A4 Booklet PDF Exports']
  },
  {
    id: 'rrb-sm-pro',
    exam_id: 'rrb-sm',
    title: 'RRB Station Master Pass',
    price_inr: 299,
    duration_days: 365,
    badge: 'Value Pack',
    features: ['CBT-1, CBT-2 & CBAT structured modules', 'High-yield static GK & reasoning notes', 'Mock drills & instant scoring', 'Offline PWA & PDF exports']
  },
  {
    id: 'all-access-pro',
    exam_id: 'all',
    title: 'All-Access Ranker Bundle',
    price_inr: 699,
    duration_days: 365,
    badge: 'Best Value',
    features: ['Unlocks UPSC CSE + MPPSC + RRB Station Master', 'Priority AI Evaluator & Concept Maps', 'All Booklet, PYQ & Sectional PDF downloads', '1 Full Year of Updates']
  },
  {
    id: 'test-1rs',
    exam_id: 'all',
    title: '₹1 Payment Verification Pass',
    price_inr: 1,
    duration_days: 7,
    badge: 'Test ₹1',
    features: ['Live ₹1 Razorpay checkout verification', 'Instant HMAC-SHA256 signature test', 'Appears in Admin Console → Payments', 'Grants 7-day All-Access preview pass']
  }
];

function corsHeaders(req) {
  const origin = req.headers.origin || '';
  if (!origin) return {};
  if (ALLOWED_ORIGINS.has(origin) || /\.vercel\.app$/i.test(origin) || /^https:\/\/([a-z0-9-]+\.)?toppercompass\.com$/i.test(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization'
    };
  }
  return {};
}

const db = getDb();
runSeed({ force: false });

const BACKUP_DIR = path.join(ROOT, 'data', 'backups');
fs.mkdirSync(BACKUP_DIR, { recursive: true });

function withTransaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    throw e;
  }
}

function createBackup() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(BACKUP_DIR, `toppercompass-${ts}.db`);
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  const files = fs.readdirSync(BACKUP_DIR).filter(f => f.startsWith('toppercompass-') && f.endsWith('.db')).sort();
  const keep = 10;
  for (const f of files.slice(0, Math.max(0, files.length - keep))) fs.unlinkSync(path.join(BACKUP_DIR, f));
  return file;
}

const parseJson = (s, d) => {
  try { return JSON.parse(s); } catch { return d; }
};
const readBody = req => new Promise((resolve, reject) => {
  let s = '';
  req.on('data', c => {
    s += c;
    if (s.length > 15e6) { reject(new Error('Payload too large')); req.destroy(); }
  });
  req.on('end', () => {
    try { resolve(JSON.parse(s || '{}')); } catch (e) { reject(e); }
  });
});
const send = (res, code, data, headers = {}) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(data));
};

function logAIUsage(profileId, feature, provider, promptText = '', outputText = '') {
  try {
    const estTokens = Math.max(50, Math.round((String(promptText).length + String(outputText).length) / 4));
    const estCostInr = Number(((estTokens / 1000) * 0.04).toFixed(4)); // approx blend INR/1k tokens
    db.prepare('INSERT INTO ai_usage_log (profile_id, feature, provider, est_tokens, est_cost_inr, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(profileId || '', feature, String(provider || 'offline'), estTokens, estCostInr, Date.now());
  } catch {}
}

function buildOfflineStudyPlan({ examId, targetDate, dailyHours, bookPreference, weakSubjects, strongSubjects, examPhase }) {
  const exam = db.prepare('SELECT title FROM exams WHERE id = ?').get(examId);
  const examTitle = exam?.title || examId;
  const target = targetDate ? new Date(`${targetDate}T00:00:00`) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysLeft = target && !Number.isNaN(target.getTime()) ? Math.max(0, Math.round((target - today) / 864e5)) : null;
  const phaseLabel = { foundation: 'Foundation', build: 'Build', revision: 'Revision & Mocks' }[examPhase] || 'Foundation';
  const bookMap = {
    ncert: 'NCERT Classes 6–12 (subject-wise) + latest NCERT syllabus',
    standard: 'One standard reference per GS paper (Polity, Modern History, Economy, Geography, Environment, etc.)',
    mixed: 'NCERTs for basics + one standard reference per GS paper',
    notes: 'Verified coaching/topper notes compiled for the exam'
  };
  const bookText = bookMap[bookPreference] || bookMap.mixed;
  const hours = Math.max(1, Math.min(12, Number(dailyHours) || 4));
  const weak = String(weakSubjects || 'None listed').slice(0, 200);
  const strong = String(strongSubjects || 'None listed').slice(0, 200);
  const dateText = targetDate ? `${targetDate}${daysLeft !== null ? ` (${daysLeft} days left)` : ''}` : 'Not set';

  return `## Study Plan (Offline Preview)

This is a **personalized offline template** built from your answers. Add an AI API key for a live, day-by-day generated plan.

### Your Setup
- **Exam:** ${examTitle}
- **Target date:** ${dateText}
- **Daily study:** ${hours} hrs/day
- **Phase:** ${phaseLabel}
- **Book preference:** ${bookText}
- **Weak subjects:** ${weak}
- **Strong subjects:** ${strong}

### How to Use This Plan
1. **Week 1–2:** Lock the routine — ${hours} focused hours daily; start with your weakest subject.
2. **Week 3–6:** Subject-wise build using ${bookText}; solve PYQs at the end of each week.
3. **Final 3–4 weeks:** Revision + full mocks + answer writing; analyse mistakes and re-do weak areas.

### Weekly Rhythm
| Day | Focus |
|---|---|
| 1–2 | Weak subject — concepts + notes |
| 3–4 | Second subject — concepts + PYQs |
| 5 | Consolidation + flashcards |
| 6 | Mixed PYQ practice + timer |
| 7 | Weekly revision + plan adjustment |

### Standard Book Resources
- **Basics:** NCERTs (Class 6–12) for all GS subjects
- **Standard:** ${bookText}
- **Practice:** PYQs + chapter-wise mocks
- **Answer writing:** 2–4 answers/week, increasing to daily in the final phase

### Priority
- **Weak subjects first:** ${weak}
- **Strong subjects maintenance:** ${strong}
- **Phase focus:** ${phaseLabel}

> Live AI planning: set OPENROUTER_API_KEY, OPENAI_API_KEY or GEMINI_API_KEY in .env, then regenerate for a fully personalized day-wise plan.`;
}

const FEATURE_FLAG_DEFS = [
  { key: 'ai_chat', label: 'AI Assistant Chat', description: 'AI mentor chat, chapter explanations and inline Q&A.' },
  { key: 'ai_mains_eval', label: 'AI Mains Evaluator', description: 'Evaluate written Mains answers and return model feedback.' },
  { key: 'ai_study_plan', label: 'AI Study Plan', description: 'Generate or adapt personalized study plans and targets.' },
  { key: 'ai_article', label: 'AI Article/Chapter Drafting', description: 'Draft or expand articles, notes and chapter content.' },
  { key: 'pdf_print', label: 'PDF Booklet Print', description: 'A4 booklet preview and Save PDF export for chapters and subjects.' },
  { key: 'pdf_markdown', label: 'Markdown Export', description: 'Export booklets as .md files.' },
  { key: 'banners', label: 'Trial & Download Banners', description: 'Header trial countdown and the 7-day app-download banner.' },
  { key: 'other', label: 'Analytics & Extras (Master)', description: 'Master switch for analytics, books, maps and study plan.' },
  { key: 'analytics', label: 'Study Analytics', description: 'Hours, accuracy and progress charts.' },
  { key: 'books', label: 'Standard Books Tracker', description: 'R1 / R2 / R3 / Final Revision book checklist.' },
  { key: 'maps', label: 'Atlas & Interactive Maps', description: 'Projected geography and IR maps.' },
  { key: 'study_plan', label: 'Study Plan & Targets', description: 'Phase roadmap, goals and personalized plans.' }
];

function ensureFeatureFlags() {
  // Migrate the legacy single "ai" flag into the four granular AI sub-flags.
  const legacy = db.prepare("SELECT value_json FROM feature_flags WHERE key = 'ai'").get();
  if (legacy) {
    const aiKeys = ['ai_chat', 'ai_mains_eval', 'ai_study_plan', 'ai_article'];
    const ins = db.prepare('INSERT OR IGNORE INTO feature_flags (key, value_json, updated_at) VALUES (?, ?, ?)');
    const legacyOff = parseJson(legacy.value_json, true) === false;
    for (const k of aiKeys) {
      if (!db.prepare('SELECT 1 FROM feature_flags WHERE key = ?').get(k)) {
        ins.run(k, legacyOff ? 'false' : 'true', Date.now());
      }
    }
    db.prepare("DELETE FROM feature_flags WHERE key = 'ai'").run();
  }
  const ins = db.prepare('INSERT OR IGNORE INTO feature_flags (key, value_json, updated_at) VALUES (?, ?, ?)');
  for (const f of FEATURE_FLAG_DEFS) ins.run(f.key, 'true', Date.now());
}

function getFeatureFlags() {
  const rows = db.prepare('SELECT key, value_json FROM feature_flags').all();
  const flags = {};
  for (const f of FEATURE_FLAG_DEFS) {
    const row = rows.find(r => r.key === f.key);
    flags[f.key] = row ? parseJson(row.value_json, true) !== false : true;
  }
  return flags;
}

function setFeatureFlags(patch) {
  const next = getFeatureFlags();
  const updates = [];
  for (const [key, value] of Object.entries(patch || {})) {
    if (!FEATURE_FLAG_DEFS.some(f => f.key === key)) continue;
    next[key] = value !== false && value !== 0 && value !== 'false';
    updates.push([key, next[key] ? 'true' : 'false']);
  }
  if (updates.length) {
    const stmt = db.prepare('INSERT INTO feature_flags (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at');
    for (const [key, value] of updates) stmt.run(key, value, Date.now());
  }
  return next;
}

function featureGate(key) {
  return getFeatureFlags()[key] !== false;
}

function enforceSingleAdmin() {
  const primaryAny = db.prepare('SELECT * FROM profiles WHERE lower(email) = ?').get(PRIMARY_ADMIN_EMAIL);
  if (primaryAny) {
    db.prepare("UPDATE profiles SET role = 'admin' WHERE id = ?").run(primaryAny.id);
    const others = db.prepare("SELECT id FROM profiles WHERE role = 'admin' AND id != ?").all(primaryAny.id);
    for (const o of others) db.prepare("UPDATE profiles SET role = 'contributor' WHERE id = ?").run(o.id);
    return;
  }
  const anyAdmin = db.prepare("SELECT * FROM profiles WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1").get();
  if (anyAdmin) {
    console.warn(`[Admin] No profile with PRIMARY_ADMIN_EMAIL (${PRIMARY_ADMIN_EMAIL}) exists; keeping the existing single admin until that account is created.`);
  }
}

db.exec(`CREATE TABLE IF NOT EXISTS admin_impersonation_grants (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);`);

ensureFeatureFlags();
enforceSingleAdmin();

function checkAIBudget() {
  const budget = getSetting('ai_budget', { monthlyCapInr: 500, enabled: true });
  if (budget.enabled === false) return { allowed: false, reason: 'AI features are currently paused by Admin.' };
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const spent = db.prepare('SELECT COALESCE(SUM(est_cost_inr), 0) as s FROM ai_usage_log WHERE created_at >= ?').get(monthStart.getTime()).s || 0;
  if (budget.monthlyCapInr > 0 && spent >= budget.monthlyCapInr) {
    return { allowed: false, reason: `Monthly AI budget cap (₹${budget.monthlyCapInr}) reached. Admin can raise it in Admin → AI Budget.` };
  }
  return { allowed: true, spent, cap: budget.monthlyCapInr };
}

// HMAC-signed 7-day session tokens
function signSession(profileId, role) {
  const payload = Buffer.from(JSON.stringify({
    pid: profileId,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function readSession(req) {
  const cookieHeader = req.headers.cookie || '';
  const m = cookieHeader.match(/(?:^|;\s*)tc_sid=([^;]+)/);
  if (!m) return null;
  const [payload, sig] = m[1].split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch { return null; }
}

function sessionCookieHeader(token, maxAge = SESSION_MAX_AGE) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
  return `tc_sid=${token}; Path=/; HttpOnly; SameSite=${isProd ? 'None; Secure' : 'Lax'}; Max-Age=${maxAge}`;
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

const dayKey = (offsetDays = 0) => new Date(Date.now() - offsetDays * 864e5).toLocaleDateString('en-CA');

function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get(key);
  return row ? parseJson(row.value_json, fallback) : fallback;
}
function setSetting(key, val) {
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(val), Date.now());
}

function formatProfile(p) {
  if (!p) return null;
  return { ...p, prefs: parseJson(p.prefs_json, {}) };
}

function getProfileState(profileId, examId = 'upsc-cse') {
  const notesRows = db.prepare('SELECT * FROM user_notes WHERE profile_id = ?').all(profileId);
  const userNotes = {};
  for (const r of notesRows) userNotes[r.chapter_id] = r;

  const bmRows = db.prepare('SELECT chapter_id, created_at FROM bookmarks WHERE profile_id = ?').all(profileId);
  const bookmarks = {};
  for (const r of bmRows) bookmarks[r.chapter_id] = r.created_at;

  const sylRows = db.prepare('SELECT item_id, checked FROM syllabus_ticks WHERE profile_id = ?').all(profileId);
  const syllabusTicks = {};
  for (const r of sylRows) if (r.checked) syllabusTicks[r.item_id] = true;

  const bookRows = db.prepare('SELECT book_id, stage, checked FROM book_ticks WHERE profile_id = ?').all(profileId);
  const bookTicks = {};
  for (const r of bookRows) if (r.checked) bookTicks[`${r.book_id}:${r.stage}`] = true;

  const dayRows = db.prepare('SELECT day_key, active_sec FROM study_days WHERE profile_id = ? AND exam_id = ? ORDER BY day_key').all(profileId, examId);
  const studyDays = {};
  for (const r of dayRows) studyDays[r.day_key] = r.active_sec;

  const hlRows = db.prepare('SELECT * FROM user_highlights WHERE profile_id = ? ORDER BY created_at ASC').all(profileId);
  const highlights = {};
  for (const h of hlRows) {
    (highlights[h.chapter_id] ??= []).push(h);
  }

  const tests = db.prepare('SELECT * FROM test_analytics WHERE profile_id = ? ORDER BY created_at DESC LIMIT 100').all(profileId)
    .map(t => ({ ...t, answers: parseJson(t.answers_json, {}) }));

  const activity = db.prepare('SELECT * FROM activity_log WHERE profile_id = ? ORDER BY created_at DESC LIMIT 150').all(profileId);

  return { userNotes, bookmarks, syllabusTicks, bookTicks, studyDays, highlights, tests, activity };
}

function getChapterWithBlocks(id) {
  const ch = db.prepare('SELECT * FROM chapters WHERE id = ?').get(id);
  if (!ch) return null;
  const blocks = db.prepare('SELECT * FROM content_blocks WHERE chapter_id = ? ORDER BY order_index ASC').all(id)
    .map(b => ({ ...b, meta: parseJson(b.meta_json, {}) }));
  return { ...ch, blocks };
}

function extractValidKey(raw, pattern) {
  if (!raw) return '';
  const cleaned = String(raw).replace(/[\r\n\t]/g, ' ').replace(/^['"]|['"]$/g, '').replace(/^Bearer\s+/i, '').trim();
  if (!cleaned) return '';
  const tokens = cleaned.split(/[\s,;]+/).map(t => t.replace(/^['"]|['"]$/g, '').trim()).filter(Boolean);
  if (pattern) {
    const matched = tokens.find(t => pattern.test(t));
    return matched || '';
  }
  return tokens[0] || '';
}

function getCandidateOpenRouterKeys(cfg) {
  const rawList = [cfg?.apiKey, process.env.OPENROUTER_API_KEY];
  const valid = [];
  for (const r of rawList) {
    const k = extractValidKey(r, /^sk-or-v1-[a-zA-Z0-9_-]{20,}$|^sk-[a-zA-Z0-9_-]{20,}$/);
    if (k && /^sk-/i.test(k) && !valid.includes(k)) valid.push(k);
  }
  return valid;
}

function maskKey(k) {
  if (!k) return '';
  if (k.length <= 10) return '•••';
  return `${k.slice(0, 8)}…${k.slice(-4)}`;
}

function isAuthErrorMsg(msg) {
  return /missing authentication header|unauthorized|invalid.*api.?key|no cookie auth|401/i.test(String(msg || ''));
}

const DEPRECATED_MODELS = new Set(['deepseek/deepseek-r1', 'deepseek/deepseek-r1:free', 'deepseek/deepseek-chat-v3-0324:free']);
const GEMINI_VARIANTS = ['google/gemini-2.0-flash-lite-001', 'google/gemini-2.0-flash-001', 'google/gemini-2.5-flash-lite', 'google/gemini-2.5-flash'];
const FALLBACK_MODELS = [
  'deepseek/deepseek-chat',
  'openai/gpt-4o-mini',
  'meta-llama/llama-3.3-70b-instruct',
  'qwen/qwen-2.5-72b-instruct'
];

function normalizeModelId(m) {
  const clean = String(m || '').trim();
  if (!clean || DEPRECATED_MODELS.has(clean)) return 'google/gemini-2.0-flash-001';
  return clean;
}

function isModelUnavailableMsg(msg) {
  return /no longer available|no provider serves|model.*not found|not a valid model|404/i.test(String(msg || ''));
}

async function callDirectGemini(messages, geminiKey, preferredModel = 'gemini-2.0-flash') {
  const modelName = /2\.5-flash-lite/i.test(preferredModel)
    ? 'gemini-2.5-flash-lite'
    : /2\.5-flash/i.test(preferredModel)
    ? 'gemini-2.5-flash'
    : 'gemini-2.0-flash';
  const promptText = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || `Gemini HTTP ${r.status}`);
  const text = j.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { text, provider: `Google Gemini (${modelName})` };
}

async function callConfiguredAI(messages, { useReasoning = false, temperature = 0.35, modelOverride = '' } = {}) {
  const cfg = getSetting('ai_config', {});
  const orKeys = getCandidateOpenRouterKeys(cfg);
  const openaiKey = extractValidKey(process.env.OPENAI_API_KEY, /^sk-[a-zA-Z0-9_-]{20,}$/);
  const geminiKey = extractValidKey(process.env.GEMINI_API_KEY, /^AIza[a-zA-Z0-9_-]{20,}$/);
  const preferredModel = normalizeModelId(
    modelOverride || (useReasoning
      ? (cfg.reasoningModel || 'google/gemini-2.0-flash-001')
      : (cfg.model || process.env.DEFAULT_AI_MODEL || 'google/gemini-2.0-flash-001'))
  );
  const wantsGemini = /gemini/i.test(preferredModel);

  // If the user explicitly picked a Gemini model AND direct GEMINI_API_KEY is available, call Gemini FIRST!
  if (wantsGemini && geminiKey) {
    try {
      return await callDirectGemini(messages, geminiKey, preferredModel);
    } catch (e) {
      console.warn('[AI] Direct Gemini failed, trying OpenRouter Gemini:', e.message);
    }
  }

  // Try matching vendor/model family BEFORE ever falling back to another provider (like DeepSeek)
  const sameFamily = wantsGemini
    ? [preferredModel, ...GEMINI_VARIANTS.filter(m => m !== preferredModel)]
    : [preferredModel];
  const modelsToTry = [...new Set([...sameFamily, ...FALLBACK_MODELS.filter(m => m !== preferredModel)])];
  const endpoint = String(cfg.endpoint || 'https://openrouter.ai/api/v1/chat/completions').trim()
    || 'https://openrouter.ai/api/v1/chat/completions';

  for (const orKey of orKeys) {
    for (const model of modelsToTry) {
      try {
        const r = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${orKey}`,
            'HTTP-Referer': process.env.FRONTEND_URL || 'https://toppercompass.com',
            'X-Title': 'Toppercompass LMS'
          },
          body: JSON.stringify({ model, temperature, messages })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          const errMsg = j.error?.message || `OpenRouter HTTP ${r.status}`;
          if (isAuthErrorMsg(errMsg)) {
            console.warn(`[AI] Skipping invalid/rejected OpenRouter key (${maskKey(orKey)}): ${errMsg}`);
            break;
          }
          if (isModelUnavailableMsg(errMsg) || (wantsGemini && /gemini/i.test(model))) {
            console.warn(`[AI] ${model} failed (${errMsg}); trying next candidate…`);
            continue;
          }
          throw new Error(errMsg);
        }
        const label = model === preferredModel ? model : `${model} (fallback from ${preferredModel})`;
        return { text: j.choices?.[0]?.message?.content || '', provider: label };
      } catch (e) {
        console.warn(`[AI] OpenRouter (${model}) fallback:`, e.message);
        if (wantsGemini && /gemini/i.test(model)) continue;
        break;
      }
    }
  }

  if (openaiKey && /^sk-/i.test(openaiKey)) {
    try {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({ model: 'gpt-4o-mini', temperature, messages })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error?.message || `OpenAI HTTP ${r.status}`);
      return { text: j.choices?.[0]?.message?.content || '', provider: 'OpenAI (gpt-4o-mini)' };
    } catch (e) {
      console.warn('[AI] OpenAI fallback:', e.message);
    }
  }

  if (geminiKey && !wantsGemini) {
    try {
      return await callDirectGemini(messages, geminiKey);
    } catch (e) {
      console.warn('[AI] Gemini fallback:', e.message);
    }
  }

  return null;
}

function handleApi(req, res, urlObj) {
  const p = urlObj.pathname;
  const method = req.method;

  return (async () => {
    const sess = readSession(req);
    const activeSessProf = sess?.pid ? db.prepare('SELECT id, role, email, is_suspended FROM profiles WHERE id = ?').get(sess.pid) : null;
    const isAdminActor = () => {
      if (!activeSessProf) return false;
      const email = String(activeSessProf.email || '').toLowerCase();
      return activeSessProf.role === 'admin' || email === PRIMARY_ADMIN_EMAIL;
    };
    const isContributorActor = () => activeSessProf?.role === 'contributor';
    const isContentActor = () => isAdminActor() || isContributorActor();

    // Strict permission guard: Admin endpoints require authenticated Admin
    if (p.startsWith('/api/admin/') && !isAdminActor()) {
      return send(res, 403, { error: 'Admin permission required. Only an administrator may access this.' });
    }

    // Public feature flags (booleans only — no keys or private data)
    if (p === '/api/features' && method === 'GET') {
      return send(res, 200, { features: getFeatureFlags(), definitions: FEATURE_FLAG_DEFS });
    }
    if (p === '/api/features' && method === 'PUT') {
      if (!isAdminActor()) return send(res, 403, { error: 'Only an administrator may change feature flags.' });
      const b = await readBody(req);
      const next = setFeatureFlags(b.features || b);
      return send(res, 200, { features: next });
    }

    // ---- AUTH ENDPOINTS (7-day HTTP-only cookie) ----
    if (p === '/api/auth/me' && method === 'GET') {
      return send(res, 200, {
        authenticated: !!sess,
        session: sess,
        enableDefaultLogin: ENABLE_DEFAULT_LOGIN,
        googleEnabled: !!GOOGLE_CLIENT_ID,
        googleClientId: GOOGLE_CLIENT_ID,
        razorpayEnabled: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
        razorpayKeyId: RAZORPAY_KEY_ID,
        sessionMaxAgeSec: SESSION_MAX_AGE
      });
    }

    if (p === '/api/auth/default-login' && method === 'POST') {
      if (!ENABLE_DEFAULT_LOGIN) {
        return send(res, 403, { error: 'Default login is disabled via ENABLE_DEFAULT_LOGIN=false. Use Google Sign-In.' });
      }
      const { role = 'learner' } = await readBody(req);
      const targetRole = role === 'admin' ? 'admin' : 'learner';
      let prof = db.prepare('SELECT * FROM profiles WHERE role = ? ORDER BY created_at ASC LIMIT 1').get(targetRole);
      if (targetRole === 'admin' && !prof) {
        const primaryAny = db.prepare('SELECT * FROM profiles WHERE lower(email) = ?').get(PRIMARY_ADMIN_EMAIL);
        if (primaryAny) {
          db.prepare("UPDATE profiles SET role = 'admin', trial_ends_at = 0 WHERE id = ?").run(primaryAny.id);
          prof = primaryAny;
        } else {
          const candidate = db.prepare("SELECT * FROM profiles WHERE id = 'admin-default' OR lower(name) LIKE '%admin%' ORDER BY created_at ASC LIMIT 1").get();
          if (candidate) {
            if (!candidate.email) db.prepare('UPDATE profiles SET email = ? WHERE id = ?').run(PRIMARY_ADMIN_EMAIL, candidate.id);
            db.prepare("UPDATE profiles SET role = 'admin', trial_ends_at = 0 WHERE id = ?").run(candidate.id);
            prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(candidate.id);
          }
        }
      }
      if (!prof) {
        return send(res, 404, {
          error: targetRole === 'admin'
            ? 'No admin profile found. Use Google Sign-In or ask the primary admin.'
            : 'No local profile found.'
        });
      }
      enforceSingleAdmin();
      prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(prof.id);
      setSetting('active_profile_id', prof.id);
      const token = signSession(prof.id, prof.role);
      return send(res, 200, { activeProfile: formatProfile(prof) }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    if (p === '/api/auth/google' && method === 'POST') {
      if (!GOOGLE_CLIENT_ID) {
        return send(res, 501, {
          error: 'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID (and optionally GOOGLE_CLIENT_SECRET) in Render/local .env.'
        });
      }
      const body = await readBody(req);
      let email = '';
      let name = '';
      let avatarUrl = '';

      if (body.credential || body.idToken) {
        const idToken = String(body.credential || body.idToken);
        const vr = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
        const info = await vr.json();
        if (!vr.ok || !info.email) {
          return send(res, 401, { error: info.error_description || 'Invalid Google sign-in token.' });
        }
        if (info.aud && info.aud !== GOOGLE_CLIENT_ID) {
          return send(res, 401, { error: 'Google token audience mismatch.' });
        }
        email = String(info.email).trim().toLowerCase();
        name = String(info.name || info.given_name || email.split('@')[0]);
        avatarUrl = String(info.picture || '');
      } else {
        return send(res, 400, { error: 'Google ID token (credential) is required. Sign in using the Google button.' });
      }

      const isAdminEmail = ADMIN_EMAILS.includes(email);
      const id = `google-${crypto.createHash('sha1').update(email).digest('hex').slice(0, 12)}`;
      const exists = db.prepare('SELECT * FROM profiles WHERE id = ? OR lower(email) = ?').get(id, email);
      if (!exists) {
        const role = isAdminEmail ? 'admin' : 'learner';
        const prefs = JSON.stringify({ theme: 'ivory', font: 'serif', fontSize: 16, width: 'normal' });
        const trialEndsAt = Date.now() + 7 * 864e5; // 7-day free trial!
        const now = Date.now();
        db.prepare(`INSERT INTO profiles (id, name, email, avatar_url, role, avatar_color, daily_goal_min, exam_id, target_date, xp, onboarded, trial_ends_at, prefs_json, created_at, first_seen_at) VALUES (?, ?, ?, ?, ?, '#0B2545', 120, 'upsc-cse', '2027-05-23', 0, 0, ?, ?, ?, ?, ?)`)
          .run(id, name, email, avatarUrl, role, trialEndsAt, prefs, now, now);
      } else {
        if (exists.is_suspended) {
          return send(res, 403, { error: 'This account has been suspended by Admin.' });
        }
        db.prepare('UPDATE profiles SET email = ?, avatar_url = COALESCE(NULLIF(?, \'\'), avatar_url), role = ? WHERE id = ?')
          .run(email, avatarUrl, isAdminEmail ? 'admin' : exists.role, exists.id);
      }
      const targetId = exists ? exists.id : id;
      setSetting('active_profile_id', targetId);
      const prof = formatProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(targetId));
      const token = signSession(prof.id, prof.role);
      return send(res, 200, { activeProfile: prof, needsOnboarding: !prof.onboarded }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    if (p === '/api/auth/onboarding' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const b = await readBody(req);
      const prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(pid);
      if (!prof) return send(res, 404, { error: 'Profile not found' });
      const updated = withTransaction(() => {
        const nextName = String(b.name || prof.name).trim().slice(0, 40);
        const nextExam = String(b.exam_id || prof.exam_id || 'upsc-cse');
        const nextDate = String(b.target_date || prof.target_date || '2027-05-23');
        const nextGoal = Math.max(15, Math.min(720, Number(b.daily_goal_min) || 120));
        const nextPrefs = { ...parseJson(prof.prefs_json, {}), optional_subject: String(b.optional_subject || '') };
        let nextTrial = Number(prof.trial_ends_at) || (Date.now() + 7 * 864e5);
        let refUsed = prof.referred_by || '';
        if (!refUsed && b.referral_code) {
          const ref = db.prepare('SELECT * FROM referrals WHERE upper(code) = ? AND is_active = 1').get(String(b.referral_code).trim().toUpperCase());
          if (ref && ref.used_count < ref.max_uses) {
            nextTrial = Math.max(Date.now(), nextTrial) + Number(ref.bonus_days || 7) * 864e5;
            refUsed = ref.code;
            db.prepare('UPDATE referrals SET used_count = used_count + 1 WHERE code = ?').run(ref.code);
          }
        }
        db.prepare('UPDATE profiles SET name = ?, exam_id = ?, target_date = ?, daily_goal_min = ?, onboarded = 1, trial_ends_at = ?, referred_by = ?, prefs_json = ? WHERE id = ?')
          .run(nextName, nextExam, nextDate, nextGoal, nextTrial, refUsed, JSON.stringify(nextPrefs), pid);
        return formatProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(pid));
      });
      return send(res, 200, { profile: updated });
    }

    if (p === '/api/auth/logout' && method === 'POST') {
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookieHeader('', 0) });
    }

    // ---- HEALTH & DB STATUS ----
    if (p === '/api/health' && method === 'GET') {
      return send(res, 200, {
        ok: true,
        db: 'local-sqlite',
        database: 'data/toppercompass.db',
        tursoConfigured: isTursoConfigured(),
        tursoLive: false,
        backups: 'data/backups',
        note: 'Runtime writes use the local SQLite file. Turso is a manual mirror via "npm run turso:push", not a live replica.',
        googleEnabled: !!GOOGLE_CLIENT_ID,
        razorpayEnabled: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
        uptimeSec: Math.round(process.uptime())
      });
    }

    if (p === '/api/admin/backup' && method === 'POST') {
      const file = createBackup();
      return send(res, 201, { file: path.basename(file), size: fs.statSync(file).size, createdAt: Date.now() });
    }

    if (p === '/api/admin/backup/download' && method === 'GET') {
      const name = path.basename(String(urlObj.searchParams.get('file') || ''));
      const full = path.join(BACKUP_DIR, name);
      if (!name || !full.startsWith(BACKUP_DIR + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
        return send(res, 404, { error: 'Backup not found.' });
      }
      res.writeHead(200, {
        'Content-Type': 'application/vnd.sqlite3',
        'Content-Disposition': `attachment; filename="${name}"`,
        'Content-Length': fs.statSync(full).size,
        'Cache-Control': 'no-store'
      });
      fs.createReadStream(full).pipe(res);
      return;
    }

    // ---- RAZORPAY PAYMENT GATEWAY ----
    if (p === '/api/payments/plans' && method === 'GET') {
      return send(res, 200, {
        plans: PAYMENT_PLANS,
        razorpayEnabled: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
        razorpayKeyId: RAZORPAY_KEY_ID
      });
    }

    if (p === '/api/payments/create-order' && method === 'POST') {
      const { planId, profileId } = await readBody(req);
      const plan = PAYMENT_PLANS.find(x => x.id === planId);
      if (!plan) return send(res, 400, { error: 'Invalid plan selected.' });
      const pid = sess?.pid || profileId;
      if (!pid) return send(res, 401, { error: 'Sign in first to purchase a plan.' });

      if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
        return send(res, 501, {
          error: 'Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to enable live ₹ payments.',
          plan
        });
      }

      const authHeader = 'Basic ' + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: plan.price_inr * 100, // paise
          currency: 'INR',
          receipt: `tc_${Date.now().toString(36)}`,
          notes: { plan_id: plan.id, exam_id: plan.exam_id, profile_id: pid }
        })
      });
      const order = await rzpRes.json();
      if (!rzpRes.ok || !order.id) {
        return send(res, 502, { error: order.error?.description || 'Failed to create Razorpay order.' });
      }
      const payId = `pay-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
      db.prepare('INSERT INTO payments (id, profile_id, plan_id, amount_inr, currency, razorpay_order_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(payId, pid, plan.id, plan.price_inr, 'INR', order.id, 'created', Date.now());
      return send(res, 201, { order, keyId: RAZORPAY_KEY_ID, plan, paymentId: payId });
    }

    if (p === '/api/payments/verify' && method === 'POST') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId, profileId } = await readBody(req);
      if (!RAZORPAY_KEY_SECRET) return send(res, 501, { error: 'Razorpay secret not configured.' });
      const expectedSig = crypto
        .createHmac('sha256', RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      if (expectedSig !== razorpay_signature) {
        db.prepare('UPDATE payments SET status = ? WHERE razorpay_order_id = ?').run('failed', String(razorpay_order_id));
        return send(res, 400, { error: 'Payment signature verification failed.' });
      }
      const payRow = db.prepare('SELECT * FROM payments WHERE razorpay_order_id = ?').get(String(razorpay_order_id));
      const plan = PAYMENT_PLANS.find(x => x.id === (payRow?.plan_id || planId));
      const pid = payRow?.profile_id || sess?.pid || profileId;
      const now = Date.now();
      const expiresAt = now + (plan?.duration_days || 365) * 864e5;
      db.prepare('UPDATE payments SET razorpay_payment_id = ?, razorpay_signature = ?, status = ? WHERE razorpay_order_id = ?')
        .run(String(razorpay_payment_id), String(razorpay_signature), 'paid', String(razorpay_order_id));

      const examIds = plan?.exam_id === 'all' ? ['upsc-cse', 'mppsc-sse', 'rrb-sm'] : [plan?.exam_id || 'upsc-cse'];
      for (const exId of examIds) {
        db.prepare(`
          INSERT INTO enrollments (profile_id, exam_id, plan_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(profile_id, exam_id) DO UPDATE SET plan_id = excluded.plan_id, expires_at = excluded.expires_at
        `).run(pid, exId, plan?.id || 'upsc-cse-pro', expiresAt, now);
      }
      return send(res, 200, { ok: true, plan, expiresAt });
    }

    if (p === '/api/payments/history' && method === 'GET') {
      const pid = sess?.pid || urlObj.searchParams.get('profileId') || '';
      const payments = db.prepare('SELECT * FROM payments WHERE profile_id = ? ORDER BY created_at DESC LIMIT 30').all(pid);
      const enrollments = db.prepare('SELECT * FROM enrollments WHERE profile_id = ?').all(pid);
      return send(res, 200, { payments, enrollments });
    }

    // ---- BOOTSTRAP ----
    if (p === '/api/bootstrap' && method === 'GET') {
      const profiles = db.prepare('SELECT * FROM profiles ORDER BY created_at ASC').all().map(formatProfile);
      let activeId = sess?.pid || getSetting('active_profile_id', profiles[0]?.id);
      if (!profiles.some(x => x.id === activeId)) activeId = profiles[0]?.id;
      const activeProfile = profiles.find(x => x.id === activeId) || null;
      const exams = db.prepare('SELECT * FROM exams WHERE is_active = 1 ORDER BY order_index ASC').all();
      const papers = db.prepare('SELECT * FROM papers ORDER BY exam_id, order_index ASC').all();
      const state = activeProfile ? getProfileState(activeProfile.id, activeProfile.exam_id || 'upsc-cse') : null;
      const counts = {
        prelims: db.prepare('SELECT COUNT(*) as c FROM pyq_prelims').get().c,
        mains: db.prepare('SELECT COUNT(*) as c FROM pyq_mains').get().c,
        modelAnswers: db.prepare('SELECT COUNT(*) as c FROM model_answers').get().c,
        maps: db.prepare('SELECT COUNT(*) as c FROM atlas_maps').get().c
      };
      const rawAiCfg = getSetting('ai_config', {});
      const envKey = extractValidKey(process.env.OPENROUTER_API_KEY, /^sk-/i);
      const dbKey = extractValidKey(rawAiCfg.apiKey, /^sk-/i);
      const aiConfig = {
        ...rawAiCfg,
        apiKey: '',
        hasValidKey: Boolean(dbKey || envKey || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
        keyPreview: maskKey(dbKey || envKey),
        dbKeyMalformed: Boolean(String(rawAiCfg.apiKey || '').trim()) && !/^sk-/i.test(String(rawAiCfg.apiKey || '').trim())
      };
      // Ensure every non-admin profile has a 7-day trial window initialized if missing
      let trialEndsAt = activeProfile?.trial_ends_at || 0;
      if (activeProfile && !trialEndsAt && activeProfile.role !== 'admin') {
        trialEndsAt = Date.now() + 7 * 864e5;
        db.prepare('UPDATE profiles SET trial_ends_at = ? WHERE id = ?').run(trialEndsAt, activeProfile.id);
        activeProfile.trial_ends_at = trialEndsAt;
      }
      const enrollments = activeProfile
        ? db.prepare('SELECT exam_id, plan_id, expires_at FROM enrollments WHERE profile_id = ? AND expires_at > ?').all(activeProfile.id, Date.now())
        : [];
      const isAdminRole = activeProfile?.role === 'admin';
      const isContributorRole = activeProfile?.role === 'contributor';
      const primaryEmail = String(activeProfile?.email || '').toLowerCase();
      const effectiveAdmin = isAdminRole || primaryEmail === PRIMARY_ADMIN_EMAIL;
      const trialActive = !effectiveAdmin && trialEndsAt > Date.now();
      const trialDaysLeft = trialActive ? Math.max(1, Math.ceil((trialEndsAt - Date.now()) / 864e5)) : 0;
      // Per-exam independence: trial/paid only unlocks that exam's chapters, not all exams.
      const paidExams = enrollments.map(e => e.exam_id);
      const access = {
        isAdmin: effectiveAdmin,
        isContributor: isContributorRole,
        trialActive,
        trialDaysLeft,
        trialEndsAt,
        paidExams,
        hasFullAccess: effectiveAdmin || trialActive || enrollments.length > 0
      };
      const planMarkdown = getSetting('plan_markdown', '');
      const resourcesText = getSetting('resources_text', '');
      const auth = {
        authenticated: !!sess,
        enableDefaultLogin: ENABLE_DEFAULT_LOGIN,
        googleEnabled: !!GOOGLE_CLIENT_ID,
        googleClientId: GOOGLE_CLIENT_ID,
        razorpayEnabled: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
        razorpayKeyId: RAZORPAY_KEY_ID,
        sessionMaxAgeSec: SESSION_MAX_AGE
      };
      return send(res, 200, { profiles, activeProfile, exams, papers, state, counts, aiConfig, planMarkdown, resourcesText, auth, access, features: getFeatureFlags() });
    }

    // ---- PROFILES ----
    if (p === '/api/profiles' && method === 'POST') {
      const b = await readBody(req);
      const name = String(b.name || '').trim();
      if (b.role === 'admin') {
        return send(res, 400, { error: 'Only the primary administrator can have the admin role.' });
      }
      const requestedRole = b.role === 'contributor' ? 'contributor' : 'learner';
      if (requestedRole === 'contributor' && !isAdminActor()) {
        return send(res, 403, { error: 'Only an administrator may create contributor profiles.' });
      }
      if (name.length < 2 || name.length > 32) return send(res, 400, { error: 'Profile name must be 2–32 characters.' });
      const id = `${requestedRole}-${Date.now().toString(36)}`;
      const colors = ['#0B2545', '#134E4A', '#7C2D12', '#312E81', '#1E3A5F'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const prefs = JSON.stringify({ theme: 'ivory', font: 'serif', fontSize: 16, width: 'normal' });
      const trialEndsAt = requestedRole === 'admin' ? 0 : Date.now() + 7 * 864e5;
      const now = Date.now();
      db.prepare(`INSERT INTO profiles (id, name, role, avatar_color, daily_goal_min, exam_id, target_date, xp, onboarded, trial_ends_at, prefs_json, created_at, first_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`)
        .run(id, name, requestedRole, color, Number(b.daily_goal_min) || 120, b.exam_id || 'upsc-cse', b.target_date || '2027-05-23', trialEndsAt, prefs, now, now);
      setSetting('active_profile_id', id);
      const profile = formatProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(id));
      const token = signSession(profile.id, profile.role);
      return send(res, 201, { profile, state: getProfileState(id, profile.exam_id) }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    if (p === '/api/profiles/switch' && method === 'POST') {
      const { profileId, switchCode } = await readBody(req);
      const currentId = sess?.pid;
      if (!currentId) return send(res, 401, { error: 'Not authenticated.' });
      const current = db.prepare('SELECT id, role, email FROM profiles WHERE id = ?').get(currentId);
      if (!current) return send(res, 401, { error: 'Session profile not found.' });
      const prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
      if (!prof) return send(res, 404, { error: 'Profile not found.' });
      const isAdmin = current.role === 'admin' || String(current.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
      // Learners/contributors can only access their own profile. Admins may switch to
      // learner accounts directly, but entering an admin/contributor account requires
      // a one-time, profile-bound access code generated by that administrator.
      if (prof.id !== current.id) {
        if (isAdmin && prof.role === 'learner') {
          // allowed: admin reviewing a learner account
        } else {
          const grant = switchCode
            ? db.prepare('SELECT * FROM admin_impersonation_grants WHERE code = ? AND target_id = ?').get(String(switchCode), profileId)
            : null;
          if (!grant || grant.used_at || grant.expires_at < Date.now()) {
            return send(res, 403, { error: 'You can only access your own account. Admins need a valid access code for other accounts.' });
          }
          if (!isAdmin || grant.admin_id !== current.id) {
            return send(res, 403, { error: 'This access code was not issued by your administrator.' });
          }
          db.prepare('UPDATE admin_impersonation_grants SET used_at = ? WHERE id = ?').run(Date.now(), grant.id);
        }
      }
      setSetting('active_profile_id', profileId);
      const token = signSession(prof.id, prof.role);
      return send(res, 200, { activeProfile: formatProfile(prof), state: getProfileState(profileId, prof.exam_id) }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    // ---- ADMIN ONE-TIME ACCESS CODES FOR IMPERSONATION ----
    if (p === '/api/admin/impersonate' && method === 'POST') {
      if (!sess?.pid) return send(res, 401, { error: 'Not authenticated.' });
      const admin = db.prepare('SELECT * FROM profiles WHERE id = ?').get(sess.pid);
      if (!admin || (admin.role !== 'admin' && String(admin.email || '').toLowerCase() !== PRIMARY_ADMIN_EMAIL)) {
        return send(res, 403, { error: 'Only an administrator can generate account access codes.' });
      }
      const { profileId } = await readBody(req);
      const target = db.prepare('SELECT * FROM profiles WHERE id = ?').get(String(profileId || ''));
      if (!target) return send(res, 404, { error: 'Profile not found.' });
      if (target.id === admin.id) return send(res, 400, { error: 'You are already signed in as this profile.' });
      const code = crypto.randomBytes(6).toString('hex').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      const expiresAt = Date.now() + 15 * 60 * 1000;
      const id = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}`;
      db.prepare('INSERT INTO admin_impersonation_grants (id, admin_id, target_id, code, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)')
        .run(id, admin.id, target.id, code, expiresAt, Date.now());
      return send(res, 201, { code, expiresAt, profile: formatProfile(target) });
    }

    const profMatch = p.match(/^\/api\/profiles\/([^/]+)$/);
    if (profMatch && method === 'PATCH') {
      const id = decodeURIComponent(profMatch[1]);
      const prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id);
      if (!prof) return send(res, 404, { error: 'Profile not found.' });
      const b = await readBody(req);
      const isSelf = sess?.pid === id;
      if (!isAdminActor() && !isSelf) return send(res, 403, { error: 'You can only edit your own profile.' });
      if (b.role !== undefined && !isAdminActor()) return send(res, 403, { error: 'Only an administrator may change roles.' });
      if (b.role !== undefined && !['admin', 'contributor', 'learner'].includes(b.role)) {
        return send(res, 400, { error: 'Invalid role.' });
      }
      const primaryAny = db.prepare('SELECT * FROM profiles WHERE lower(email) = ?').get(PRIMARY_ADMIN_EMAIL);
      if (b.role !== undefined && prof.role === 'admin' && b.role !== 'admin' && primaryAny?.id === id) {
        return send(res, 400, { error: 'The primary administrator cannot be demoted.' });
      }
      if (b.role === 'admin' && id !== primaryAny?.id) {
        return send(res, 400, { error: 'Only the primary administrator can have the admin role.' });
      }
      const nextName = b.name !== undefined ? String(b.name).trim() : prof.name;
      const nextRole = b.role !== undefined ? b.role : prof.role;
      const nextGoal = b.daily_goal_min !== undefined ? Math.max(15, Number(b.daily_goal_min) || 120) : prof.daily_goal_min;
      const nextExam = b.exam_id !== undefined ? String(b.exam_id) : prof.exam_id;
      const nextDate = b.target_date !== undefined ? String(b.target_date) : prof.target_date;
      const nextPrefs = b.prefs !== undefined ? { ...parseJson(prof.prefs_json, {}), ...b.prefs } : parseJson(prof.prefs_json, {});
      db.prepare(`UPDATE profiles SET name = ?, role = ?, daily_goal_min = ?, exam_id = ?, target_date = ?, prefs_json = ? WHERE id = ?`)
        .run(nextName, nextRole, nextGoal, nextExam, nextDate, JSON.stringify(nextPrefs), id);
      enforceSingleAdmin();
      const updated = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id);
      const headers = isSelf ? { 'Set-Cookie': sessionCookieHeader(updated.id, updated.role) } : {};
      return send(res, 200, { profile: formatProfile(updated), state: getProfileState(id, updated.exam_id) }, headers);
    }

    // ---- ADMIN-ONLY HUMAN VERIFIED TOGGLE (Articles, Prelims PYQs, Mains PYQs) ----
    if (p === '/api/verify' && method === 'POST') {
      const { profileId, entityType, entityId, verified } = await readBody(req);
      const actor = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId || sess?.pid);
      if (!actor || actor.role !== 'admin') {
        return send(res, 403, { error: 'Only Admin users can toggle the Human-Verified checkmark.' });
      }
      const val = verified ? 1 : 0;
      if (entityType === 'chapter') {
        db.prepare('UPDATE chapters SET is_verified = ?, verified_by = ?, verified_at = ? WHERE id = ?')
          .run(val, val ? actor.name : '', val ? Date.now() : 0, String(entityId));
        return send(res, 200, { ok: true, is_verified: val, verified_by: val ? actor.name : '' });
      }
      if (entityType === 'prelims') {
        db.prepare('UPDATE pyq_prelims SET is_verified = ? WHERE id = ?').run(val, Number(entityId));
        return send(res, 200, { ok: true, is_verified: val });
      }
      if (entityType === 'mains') {
        db.prepare('UPDATE pyq_mains SET is_verified = ? WHERE id = ?').run(val, Number(entityId));
        return send(res, 200, { ok: true, is_verified: val });
      }
      return send(res, 400, { error: 'Invalid entityType' });
    }

    // ---- USER TEXT-SELECTION HIGHLIGHTS (Per Profile & Chapter) ----
    if (p === '/api/highlights' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const { chapterId, selected_text, color = 'yellow', note = '' } = await readBody(req);
      if (!chapterId || !String(selected_text || '').trim()) {
        return send(res, 400, { error: 'chapterId and selected_text required' });
      }
      const id = `hl-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
      const row = { id, profile_id: pid, chapter_id: chapterId, selected_text: String(selected_text).trim().slice(0, 800), color, note: String(note || ''), created_at: Date.now() };
      db.prepare('INSERT INTO user_highlights (id, profile_id, chapter_id, selected_text, color, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(row.id, row.profile_id, row.chapter_id, row.selected_text, row.color, row.note, row.created_at);
      return send(res, 201, { highlight: row });
    }

    const hlDelMatch = p.match(/^\/api\/highlights\/([^/]+)$/);
    if (hlDelMatch && method === 'DELETE') {
      db.prepare('DELETE FROM user_highlights WHERE id = ?').run(decodeURIComponent(hlDelMatch[1]));
      return send(res, 200, { ok: true });
    }

    // ---- EXAM DATA ----
    const examMatch = p.match(/^\/api\/exam\/([^/]+)$/);
    if (examMatch && method === 'GET') {
      const examId = decodeURIComponent(examMatch[1]);
      const papers = db.prepare('SELECT * FROM papers WHERE exam_id = ? ORDER BY order_index ASC').all(examId);
      const chapters = db.prepare(`
        SELECT id, exam_id, paper_id, paper_title, subject, unit, slug, title, subtitle, era_tag,
               order_index, subject_order, unit_order, is_stub, is_foundation, is_verified, verified_by, updated_at
        FROM chapters WHERE exam_id = ?
        ORDER BY (SELECT p.order_index FROM papers p WHERE p.id = chapters.paper_id) ASC,
                 subject_order ASC, unit_order ASC, order_index ASC
      `).all(examId);
      const syllabus = db.prepare('SELECT * FROM syllabus_items WHERE exam_id = ? ORDER BY order_index ASC').all(examId);
      const books = db.prepare('SELECT * FROM books WHERE exam_id = ? ORDER BY order_index ASC').all(examId);
      const maps = db.prepare('SELECT * FROM atlas_maps WHERE exam_id = ? ORDER BY order_index ASC').all(examId);
      return send(res, 200, { examId, papers, chapters, syllabus, books, maps });
    }

    if (p === '/api/search' && method === 'GET') {
      const q = String(urlObj.searchParams.get('q') || '').trim();
      const examId = urlObj.searchParams.get('exam') || '';
      if (!q) return send(res, 200, { results: [] });
      const like = `%${q}%`;
      const sql = examId
        ? `SELECT c.id, c.exam_id, c.paper_title, c.subject, c.unit, c.title, c.subtitle, c.is_verified,
                  GROUP_CONCAT(b.body, ' ') as all_body
           FROM chapters c LEFT JOIN content_blocks b ON b.chapter_id = c.id
           WHERE c.exam_id = ? AND (c.title LIKE ? OR c.subject LIKE ? OR c.unit LIKE ? OR b.body LIKE ?)
           GROUP BY c.id LIMIT 35`
        : `SELECT c.id, c.exam_id, c.paper_title, c.subject, c.unit, c.title, c.subtitle, c.is_verified,
                  GROUP_CONCAT(b.body, ' ') as all_body
           FROM chapters c LEFT JOIN content_blocks b ON b.chapter_id = c.id
           WHERE (c.title LIKE ? OR c.subject LIKE ? OR c.unit LIKE ? OR b.body LIKE ?)
           GROUP BY c.id LIMIT 35`;
      const raw = examId ? db.prepare(sql).all(examId, like, like, like, like) : db.prepare(sql).all(like, like, like, like);
      const ql = q.toLowerCase();
      const rows = raw.map(r => {
        const plain = String(r.all_body || '').replace(/<[^>]+>/g, ' ').replace(/[#*`_|>]/g, ' ').replace(/\s+/g, ' ').trim();
        const idx = plain.toLowerCase().indexOf(ql);
        let snippet = '';
        if (idx >= 0) {
          const start = Math.max(0, idx - 65);
          const end = Math.min(plain.length, idx + q.length + 115);
          snippet = (start > 0 ? '…' : '') + plain.slice(start, end) + (end < plain.length ? '…' : '');
        } else if (plain) {
          snippet = plain.slice(0, 140) + (plain.length > 140 ? '…' : '');
        }
        const { all_body, ...meta } = r;
        return { ...meta, snippet };
      });
      return send(res, 200, { results: rows });
    }

    // ---- CHAPTERS CRUD (Admin-Only Writes!) ----
    if (p === '/api/chapters' && method === 'POST') {
      if (!isContentActor()) return send(res, 403, { error: 'Only Admin or Contributor can create chapters.' });
      const b = await readBody(req);
      const examId = b.exam_id || 'upsc-cse';
      const paperId = b.paper_id || 'upsc:GS 1';
      const paperRow = db.prepare('SELECT * FROM papers WHERE id = ?').get(paperId);
      const paperTitle = paperRow ? paperRow.code : (b.paper_title || 'GS 1');
      const title = String(b.title || '').trim();
      if (!title) return send(res, 400, { error: 'Chapter title is required.' });
      const subject = String(b.subject || paperTitle).trim();
      const unit = String(b.unit || 'General').trim();
      const slug = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60);
      const id = `${examId}:custom:${Date.now().toString(36)}-${slug}`;
      const maxOrd = db.prepare('SELECT COALESCE(MAX(order_index), 0) as m FROM chapters WHERE exam_id = ? AND subject = ?').get(examId, subject).m;
      const now = Date.now();
      db.prepare(`INSERT INTO chapters (id, exam_id, paper_id, paper_title, subject, unit, slug, title, subtitle, era_tag, order_index, subject_order, unit_order, is_stub, is_foundation, is_verified, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?)`)
        .run(id, examId, paperId, paperTitle, subject, unit, slug, title, String(b.subtitle || ''), String(b.era_tag || ''), maxOrd + 10, Number(b.subject_order) || 90, Number(b.unit_order) || 90, now);
      db.prepare(`INSERT INTO content_blocks (id, chapter_id, block_type, title, body, meta_json, order_index, updated_at) VALUES (?, ?, 'markdown', 'Chapter Content', ?, '{}', 0, ?)`)
        .run(`${id}:b:0`, id, String(b.body || `### ${title}\n\nStart writing your chapter here.`), now);
      return send(res, 201, { chapter: getChapterWithBlocks(id) });
    }

    if (p === '/api/chapters/reorder' && method === 'POST') {
      if (!isContentActor()) return send(res, 403, { error: 'Only Admin or Contributor can reorder chapters.' });
      const { updates = [] } = await readBody(req);
      const stmt = db.prepare('UPDATE chapters SET order_index = ?, unit_order = COALESCE(?, unit_order), unit = COALESCE(?, unit), updated_at = ? WHERE id = ?');
      const now = Date.now();
      db.exec('BEGIN TRANSACTION');
      try {
        for (const u of updates) stmt.run(Number(u.order_index) || 0, u.unit_order ?? null, u.unit ?? null, now, u.id);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return send(res, 200, { ok: true });
    }

    const chBlocksMatch = p.match(/^\/api\/chapters\/([^/]+)\/blocks$/);
    if (chBlocksMatch && method === 'PUT') {
      if (!isContentActor()) return send(res, 403, { error: 'Only Admin or Contributor can edit chapter content.' });
      const chId = decodeURIComponent(chBlocksMatch[1]);
      const { blocks = [] } = await readBody(req);
      const now = Date.now();
      db.exec('BEGIN TRANSACTION');
      try {
        db.prepare('DELETE FROM content_blocks WHERE chapter_id = ?').run(chId);
        const ins = db.prepare('INSERT INTO content_blocks (id, chapter_id, block_type, title, body, meta_json, order_index, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        blocks.forEach((b, idx) => {
          const bid = b.id || `${chId}:b:${idx}:${crypto.randomBytes(2).toString('hex')}`;
          ins.run(bid, chId, b.block_type || 'markdown', String(b.title || ''), typeof b.body === 'string' ? b.body : JSON.stringify(b.body ?? ''), JSON.stringify(b.meta || {}), idx, now);
        });
        db.prepare('UPDATE chapters SET is_stub = 0, updated_at = ? WHERE id = ?').run(now, chId);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return send(res, 200, { chapter: getChapterWithBlocks(chId) });
    }

    const chMatch = p.match(/^\/api\/chapters\/([^/]+)$/);
    if (chMatch && method === 'GET') {
      const ch = getChapterWithBlocks(decodeURIComponent(chMatch[1]));
      if (!ch) return send(res, 404, { error: 'Chapter not found' });
      // Weighted relevance PYQ matching (subject-priority + title phrase + distinctive terms)
      const STOP = new Set([
        'with', 'from', 'that', 'this', 'indian', 'india', 'paper', 'role', 'overview', 'their',
        'into', 'about', 'after', 'before', 'under', 'over', 'between', 'through', 'during',
        'challenges', 'issues', 'impact', 'causes', 'response', 'measures', 'policy', 'system',
        'state', 'states', 'national', 'government', 'development', 'social', 'economic',
        'modern', 'history', 'introduction', 'conclusion', 'features', 'importance', 'types',
        'emerging', 'what', 'must', 'other', 'study', 'notes', 'core', 'detail', 'basics'
      ]);
      const titleTokens = [...new Set(
        ch.title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !STOP.has(w))
      )].slice(0, 6);
      const subStem = String(ch.subject || '').toLowerCase().split(/\s+/)[0] || '';
      const scoreQuestion = (qText, qSub, qTopic = '') => {
        const ql = String(qText || '').toLowerCase();
        const sl = String(qSub || '').toLowerCase();
        const tl = String(qTopic || '').toLowerCase();
        let sc = 0;
        if (sl && (sl === ch.subject.toLowerCase() || (subStem.length >= 4 && sl.includes(subStem)))) sc += 5;
        if (ch.title.length >= 5 && ql.includes(ch.title.toLowerCase())) sc += 12;
        for (const w of titleTokens) {
          if (new RegExp(`\\b${w}`, 'i').test(ql)) sc += 6;
          else if (tl && tl.includes(w)) sc += 3;
        }
        return sc;
      };
      let prelims = [], mains = [];
      if (ch.exam_id === 'upsc-cse') {
        const prePool = titleTokens.length
          ? db.prepare(`SELECT * FROM pyq_prelims WHERE subject LIKE ? OR ${titleTokens.map(() => 'question LIKE ?').join(' OR ')}`).all(`%${subStem}%`, ...titleTokens.map(w => `%${w}%`))
          : db.prepare('SELECT * FROM pyq_prelims WHERE subject LIKE ?').all(`%${subStem}%`);
        prelims = prePool
          .map(q => ({ ...q, _score: scoreQuestion(q.question, q.subject), options: parseJson(q.options_json, []) }))
          .filter(q => q._score >= 6)
          .sort((a, b) => b._score - a._score || b.year_label.localeCompare(a.year_label))
          .slice(0, 5);
        const mainPool = titleTokens.length
          ? db.prepare(`SELECT * FROM pyq_mains WHERE subject LIKE ? OR ${titleTokens.map(() => 'question LIKE ?').join(' OR ')}`).all(`%${subStem}%`, ...titleTokens.map(w => `%${w}%`))
          : db.prepare('SELECT * FROM pyq_mains WHERE subject LIKE ?').all(`%${subStem}%`);
        mains = mainPool
          .map(q => ({ ...q, _score: scoreQuestion(q.question, q.subject, q.topic) }))
          .filter(q => q._score >= 6)
          .sort((a, b) => b._score - a._score || b.year_label.localeCompare(a.year_label))
          .slice(0, 4);
      }
      return send(res, 200, { chapter: ch, related: { prelims, mains } });
    }
    if (chMatch && method === 'PATCH') {
      if (!isContentActor()) return send(res, 403, { error: 'Only Admin or Contributor can modify chapters.' });
      const id = decodeURIComponent(chMatch[1]);
      const cur = db.prepare('SELECT * FROM chapters WHERE id = ?').get(id);
      if (!cur) return send(res, 404, { error: 'Chapter not found' });
      const b = await readBody(req);
      db.prepare(`UPDATE chapters SET title = ?, subtitle = ?, subject = ?, unit = ?, era_tag = ?, updated_at = ? WHERE id = ?`)
        .run(b.title ?? cur.title, b.subtitle ?? cur.subtitle, b.subject ?? cur.subject, b.unit ?? cur.unit, b.era_tag ?? cur.era_tag, Date.now(), id);
      return send(res, 200, { chapter: getChapterWithBlocks(id) });
    }
    if (chMatch && method === 'DELETE') {
      if (!isContentActor()) return send(res, 403, { error: 'Only Admin or Contributor can delete chapters.' });
      db.prepare('DELETE FROM chapters WHERE id = ?').run(decodeURIComponent(chMatch[1]));
      return send(res, 200, { ok: true });
    }

    if (p === '/api/booklet/chapters' && method === 'POST') {
      if (!featureGate('pdf_print')) return send(res, 403, { error: 'PDF booklet export is disabled by the administrator.' });
      const { chapterIds = [], examId, subject } = await readBody(req);
      let ids = chapterIds;
      if (!ids.length && examId && subject) {
        ids = db.prepare('SELECT id FROM chapters WHERE exam_id = ? AND subject = ? ORDER BY unit_order ASC, order_index ASC').all(examId, subject).map(r => r.id);
      }
      return send(res, 200, { chapters: ids.slice(0, 80).map(getChapterWithBlocks).filter(Boolean) });
    }

    // ---- PROGRESS ----
    if (p === '/api/progress/note' && method === 'PUT') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const b = await readBody(req);
      if (!b.chapterId) return send(res, 400, { error: 'chapterId required.' });
      const note = withTransaction(() => {
        const prev = db.prepare('SELECT * FROM user_notes WHERE profile_id = ? AND chapter_id = ?').get(pid, b.chapterId) || {
          note_text: '', is_completed: 0, completed_at: 0, confidence: 'med', is_verified: 0, time_spent_sec: 0
        };
        const nextCompleted = b.is_completed !== undefined ? (b.is_completed ? 1 : 0) : prev.is_completed;
        const nextCompletedAt = b.is_completed !== undefined ? (b.is_completed ? Date.now() : 0) : prev.completed_at;
        const nextNote = b.note_text !== undefined ? String(b.note_text) : prev.note_text;
        const nextConf = b.confidence !== undefined ? String(b.confidence) : prev.confidence;
        const nextTime = prev.time_spent_sec + (Number(b.add_sec) || 0);
        db.prepare(`
          INSERT INTO user_notes (profile_id, chapter_id, note_text, is_completed, completed_at, confidence, is_verified, time_spent_sec, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(profile_id, chapter_id) DO UPDATE SET
            note_text = excluded.note_text, is_completed = excluded.is_completed, completed_at = excluded.completed_at,
            confidence = excluded.confidence, time_spent_sec = excluded.time_spent_sec, updated_at = excluded.updated_at
        `).run(pid, b.chapterId, nextNote, nextCompleted, nextCompletedAt, nextConf, prev.is_verified, nextTime, Date.now());
        if (b.is_completed && !prev.is_completed) {
          db.prepare('UPDATE profiles SET xp = xp + 25 WHERE id = ?').run(pid);
          db.prepare('INSERT INTO activity_log (profile_id, event_type, label, day_key, seconds, created_at) VALUES (?, ?, ?, ?, 0, ?)').run(pid, 'Completed', String(b.title || b.chapterId), dayKey(), Date.now());
        }
        return db.prepare('SELECT * FROM user_notes WHERE profile_id = ? AND chapter_id = ?').get(pid, b.chapterId);
      });
      return send(res, 200, { note });
    }

    if (p === '/api/progress/bookmark' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const { chapterId, label = '' } = await readBody(req);
      if (!chapterId) return send(res, 400, { error: 'chapterId required.' });
      const saved = withTransaction(() => {
        const exists = db.prepare('SELECT 1 FROM bookmarks WHERE profile_id = ? AND chapter_id = ?').get(pid, chapterId);
        if (exists) {
          db.prepare('DELETE FROM bookmarks WHERE profile_id = ? AND chapter_id = ?').run(pid, chapterId);
          return false;
        }
        db.prepare('INSERT INTO bookmarks (profile_id, chapter_id, label, created_at) VALUES (?, ?, ?, ?)').run(pid, chapterId, String(label), Date.now());
        return true;
      });
      return send(res, 200, { saved });
    }

    if (p === '/api/progress/tick' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const { examId = 'upsc-cse', addSec = 10, chapterId } = await readBody(req);
      const result = withTransaction(() => {
        const dk = dayKey();
        const sec = Math.max(0, Math.min(300, Number(addSec) || 0));
        db.prepare(`
          INSERT INTO study_days (profile_id, exam_id, day_key, active_sec) VALUES (?, ?, ?, ?)
          ON CONFLICT(profile_id, exam_id, day_key) DO UPDATE SET active_sec = active_sec + excluded.active_sec
        `).run(pid, examId, dk, sec);
        if (chapterId) {
          db.prepare(`
            INSERT INTO user_notes (profile_id, chapter_id, time_spent_sec, updated_at) VALUES (?, ?, ?, ?)
            ON CONFLICT(profile_id, chapter_id) DO UPDATE SET time_spent_sec = time_spent_sec + excluded.time_spent_sec, updated_at = excluded.updated_at
          `).run(pid, chapterId, sec, Date.now());
        }
        return { ok: true, day_key: dk };
      });
      return send(res, 200, result);
    }

    if (p === '/api/progress/syllabus' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const { itemId, checked } = await readBody(req);
      if (!itemId) return send(res, 400, { error: 'itemId required.' });
      db.prepare(`INSERT INTO syllabus_ticks (profile_id, item_id, checked) VALUES (?, ?, ?) ON CONFLICT(profile_id, item_id) DO UPDATE SET checked = excluded.checked`).run(pid, itemId, checked ? 1 : 0);
      return send(res, 200, { ok: true });
    }

    if (p === '/api/progress/book' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const { bookId, stage, checked } = await readBody(req);
      if (!bookId || !stage) return send(res, 400, { error: 'bookId and stage required.' });
      db.prepare(`INSERT INTO book_ticks (profile_id, book_id, stage, checked) VALUES (?, ?, ?, ?) ON CONFLICT(profile_id, book_id, stage) DO UPDATE SET checked = excluded.checked`).run(pid, bookId, stage, checked ? 1 : 0);
      return send(res, 200, { ok: true });
    }

    // ---- TESTS ----
    if (p === '/api/tests/bank' && method === 'GET') {
      const prelims = db.prepare('SELECT id, year_label, q_number, question, options_json, answer_idx, explanation, subject, is_verified FROM pyq_prelims ORDER BY year_label DESC, q_number ASC').all()
        .map(q => ({ ...q, options: parseJson(q.options_json, []) }));
      const mains = db.prepare('SELECT * FROM pyq_mains ORDER BY paper, year_label DESC').all();
      const answers = db.prepare('SELECT * FROM model_answers').all();
      return send(res, 200, { prelims, mains, answers });
    }

    if (p === '/api/tests/submit' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const b = await readBody(req);
      const now = Date.now();
      withTransaction(() => {
        db.prepare(`INSERT INTO test_analytics (profile_id, test_key, test_name, kind, correct_count, wrong_count, skipped_count, score, max_score, duration_sec, answers_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(pid, String(b.testKey || ''), String(b.testName || ''), b.kind || 'prelims', Number(b.correct) || 0, Number(b.wrong) || 0, Number(b.skipped) || 0, Number(b.score) || 0, Number(b.maxScore) || 0, Number(b.durationSec) || 0, JSON.stringify(b.answers || {}), now);
        db.prepare('UPDATE profiles SET xp = xp + 50 WHERE id = ?').run(pid);
        db.prepare('INSERT INTO activity_log (profile_id, event_type, label, day_key, seconds, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(pid, 'Test submitted', String(b.testName || b.testKey), dayKey(), Number(b.durationSec) || 0, now);
      });
      return send(res, 201, { ok: true });
    }

    // ---- REFERRAL CODE REDEEM (Any logged-in learner) ----
    if (p === '/api/referrals/redeem' && method === 'POST') {
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const { code = '' } = await readBody(req);
      const normCode = String(code || '').trim().toUpperCase();
      if (!normCode) return send(res, 400, { error: 'Enter a referral code.' });
      const ref = db.prepare('SELECT * FROM referrals WHERE upper(code) = ? AND is_active = 1').get(normCode);
      if (!ref) return send(res, 404, { error: 'Invalid or inactive referral code.' });
      const prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(pid);
      if (!prof) return send(res, 404, { error: 'Profile not found.' });
      let result;
      try {
        result = withTransaction(() => {
          if (prof.referred_by) throw new Error(`Referral code "${prof.referred_by}" already applied.`);
          const incr = db.prepare('UPDATE referrals SET used_count = used_count + 1 WHERE code = ? AND used_count < max_uses').run(ref.code);
          if (incr.changes !== 1) throw new Error('This referral code has reached its usage limit.');
          const base = Math.max(Date.now(), Number(prof.trial_ends_at) || 0);
          const nextTrialEnd = base + Number(ref.bonus_days || 7) * 864e5;
          db.prepare('UPDATE profiles SET trial_ends_at = ?, referred_by = ? WHERE id = ?').run(nextTrialEnd, ref.code, pid);
          return { ok: true, bonusDays: ref.bonus_days, trialEndsAt: nextTrialEnd, code: ref.code };
        });
      } catch (e) {
        return send(res, 400, { error: e.message });
      }
      return send(res, 200, result);
    }

    if (p === '/api/admin/referrals' && method === 'GET') {
      const list = db.prepare('SELECT * FROM referrals ORDER BY created_at DESC').all();
      return send(res, 200, { referrals: list });
    }

    if (p === '/api/admin/referrals' && method === 'POST') {
      const b = await readBody(req);
      const code = String(b.code || `TC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (code.length < 4) return send(res, 400, { error: 'Code must be at least 4 characters.' });
      const bonusDays = Math.max(1, Math.min(365, Number(b.bonus_days) || 7));
      const maxUses = Math.max(1, Math.min(10000, Number(b.max_uses) || 25));
      db.prepare('INSERT INTO referrals (code, created_by, bonus_days, max_uses, used_count, is_active, note, created_at) VALUES (?, ?, ?, ?, 0, 1, ?, ?)')
        .run(code, sess?.pid || '', bonusDays, maxUses, String(b.note || ''), Date.now());
      return send(res, 201, { referral: db.prepare('SELECT * FROM referrals WHERE code = ?').get(code) });
    }

    const refDelMatch = p.match(/^\/api\/admin\/referrals\/([^/]+)$/);
    if (refDelMatch && method === 'DELETE') {
      db.prepare('DELETE FROM referrals WHERE code = ?').run(decodeURIComponent(refDelMatch[1]).toUpperCase());
      return send(res, 200, { ok: true });
    }

    // ---- ADMIN EXPORT, VERIFICATION AUDIT, PAYMENTS, AI BUDGET & USER MANAGEMENT ----
    if (p === '/api/admin/users' && method === 'GET') {
      const list = db.prepare(`
        SELECT p.id, p.name,
               CASE WHEN lower(p.email) = ? THEN NULL ELSE p.email END as email,
               CASE WHEN lower(p.email) = ? THEN 1 ELSE 0 END as is_primary,
               p.role, p.avatar_color, p.daily_goal_min, p.exam_id, p.target_date, p.xp, p.is_suspended, p.created_at,
               (SELECT COUNT(*) FROM user_notes un WHERE un.profile_id = p.id AND un.is_completed = 1) as completed_chapters,
               (SELECT COALESCE(SUM(active_sec), 0) FROM study_days sd WHERE sd.profile_id = p.id) as total_sec,
               (SELECT COUNT(*) FROM test_analytics ta WHERE ta.profile_id = p.id) as tests_taken,
               (SELECT COALESCE(SUM(amount_inr), 0) FROM payments py WHERE py.profile_id = p.id AND py.status = 'paid') as paid_inr
        FROM profiles p ORDER BY p.created_at DESC
      `).all(PRIMARY_ADMIN_EMAIL, PRIMARY_ADMIN_EMAIL);
      return send(res, 200, { users: list });
    }

    if (p === '/api/admin/users/suspend' && method === 'POST') {
      const { userId, suspended } = await readBody(req);
      const target = db.prepare('SELECT id, email, role FROM profiles WHERE id = ?').get(String(userId));
      if (!target) return send(res, 404, { error: 'User not found.' });
      if (suspended) {
        if (target.email && target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
          return send(res, 400, { error: 'The primary administrator cannot be suspended.' });
        }
        if (target.role === 'admin') {
          const activeAdmins = db.prepare("SELECT COUNT(*) as c FROM profiles WHERE role = 'admin' AND is_suspended = 0").get().c;
          if (activeAdmins <= 1) return send(res, 400, { error: 'Cannot suspend the last active administrator.' });
        }
      }
      db.prepare('UPDATE profiles SET is_suspended = ? WHERE id = ?').run(suspended ? 1 : 0, String(userId));
      return send(res, 200, { ok: true });
    }

    if (p === '/api/admin/verification-stats' && method === 'GET') {
      const examId = urlObj.searchParams.get('exam') || 'upsc-cse';
      const bySubject = db.prepare(`
        SELECT subject, COUNT(*) as total,
               SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) as verified
        FROM chapters WHERE exam_id = ? GROUP BY subject ORDER BY subject ASC
      `).all(examId);
      const totals = db.prepare(`
        SELECT COUNT(*) as total, SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) as verified
        FROM chapters WHERE exam_id = ?
      `).get(examId);
      const pyqTotals = {
        prelimsTotal: db.prepare('SELECT COUNT(*) as c FROM pyq_prelims').get().c,
        prelimsVerified: db.prepare('SELECT COUNT(*) as c FROM pyq_prelims WHERE is_verified = 1').get().c,
        mainsTotal: db.prepare('SELECT COUNT(*) as c FROM pyq_mains').get().c,
        mainsVerified: db.prepare('SELECT COUNT(*) as c FROM pyq_mains WHERE is_verified = 1').get().c
      };
      return send(res, 200, { totals, bySubject, pyqTotals });
    }

    if (p === '/api/admin/payments' && method === 'GET') {
      const payments = db.prepare(`
        SELECT py.*, pr.name as profile_name, pr.email as profile_email
        FROM payments py LEFT JOIN profiles pr ON pr.id = py.profile_id
        ORDER BY py.created_at DESC LIMIT 100
      `).all();
      const revenue = db.prepare(`SELECT COALESCE(SUM(amount_inr), 0) as total, COUNT(*) as count FROM payments WHERE status = 'paid'`).get();
      const activeEnrollments = db.prepare(`SELECT COUNT(DISTINCT profile_id) as c FROM enrollments WHERE expires_at > ?`).get(Date.now()).c;
      return send(res, 200, { payments, revenue, activeEnrollments });
    }

    if (p === '/api/admin/ai-budget' && method === 'GET') {
      const budget = getSetting('ai_budget', { monthlyCapInr: 500, enabled: true });
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const monthStats = db.prepare('SELECT COUNT(*) as calls, COALESCE(SUM(est_tokens), 0) as tokens, COALESCE(SUM(est_cost_inr), 0) as cost_inr FROM ai_usage_log WHERE created_at >= ?').get(monthStart.getTime());
      const byFeature = db.prepare('SELECT feature, COUNT(*) as calls, COALESCE(SUM(est_cost_inr), 0) as cost_inr FROM ai_usage_log GROUP BY feature ORDER BY calls DESC').all();
      const recent = db.prepare('SELECT * FROM ai_usage_log ORDER BY created_at DESC LIMIT 25').all();
      return send(res, 200, { budget, monthStats, byFeature, recent });
    }

    if (p === '/api/admin/ai-budget' && method === 'PUT') {
      const b = await readBody(req);
      const next = { monthlyCapInr: Math.max(0, Number(b.monthlyCapInr) || 500), enabled: b.enabled !== false };
      setSetting('ai_budget', next);
      return send(res, 200, { budget: next });
    }

    const adminUserMatch = p.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (adminUserMatch && method === 'DELETE') {
      const uid = decodeURIComponent(adminUserMatch[1]);
      if (sess?.pid === uid) return send(res, 400, { error: 'Cannot delete the currently active profile.' });
      const target = db.prepare('SELECT id, email, role FROM profiles WHERE id = ?').get(uid);
      if (!target) return send(res, 404, { error: 'User not found.' });
      if (target.email && target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
        return send(res, 400, { error: 'Cannot delete the primary administrator.' });
      }
      if (target.role === 'admin') {
        const activeAdmins = db.prepare("SELECT COUNT(*) as c FROM profiles WHERE role = 'admin' AND id != ?").all(uid)[0]?.c || 0;
        if (activeAdmins === 0) return send(res, 400, { error: 'Cannot delete the last administrator.' });
      }
      db.prepare('DELETE FROM profiles WHERE id = ?').run(uid);
      return send(res, 200, { ok: true });
    }

    if (p === '/api/admin/export' && method === 'GET') {
      return send(res, 200, {
        exportedAt: new Date().toISOString(),
        exams: db.prepare('SELECT * FROM exams').all(),
        papers: db.prepare('SELECT * FROM papers').all(),
        chapters: db.prepare('SELECT * FROM chapters').all(),
        content_blocks: db.prepare('SELECT * FROM content_blocks').all()
      });
    }

    // ---- AI SETTINGS & SMART ENDPOINTS ----
    if (p === '/api/settings/ai' && method === 'GET') {
      const cfg = getSetting('ai_config', { provider: 'openrouter', endpoint: 'https://openrouter.ai/api/v1/chat/completions', apiKey: '', model: 'deepseek/deepseek-chat', reasoningModel: 'deepseek/deepseek-chat', temperature: 0.35 });
      const envKey = extractValidKey(process.env.OPENROUTER_API_KEY, /^sk-/i);
      const dbKey = extractValidKey(cfg.apiKey, /^sk-/i);
      const dbKeyMalformed = Boolean(String(cfg.apiKey || '').trim()) && !/^sk-/i.test(String(cfg.apiKey || '').trim());
      return send(res, 200, {
        ...cfg,
        model: normalizeModelId(cfg.model),
        reasoningModel: normalizeModelId(cfg.reasoningModel),
        apiKey: '', // never expose raw key to client JS
        hasValidKey: Boolean(dbKey || envKey || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
        keyPreview: maskKey(dbKey || envKey),
        keySource: dbKey ? 'database' : envKey ? 'env' : process.env.OPENAI_API_KEY ? 'openai-env' : process.env.GEMINI_API_KEY ? 'gemini-env' : 'none',
        dbKeyMalformed
      });
    }
    if (p === '/api/settings/ai' && method === 'PUT') {
      if (!isAdminActor()) return send(res, 403, { error: 'Only an administrator may change AI settings.' });
      const b = await readBody(req);
      const prev = getSetting('ai_config', {});
      const cleanedIncoming = b.clearKey ? '' : extractValidKey(b.apiKey, /^sk-/i);
      const nextKey = b.clearKey ? '' : (cleanedIncoming || prev.apiKey || '');
      const next = {
        provider: 'openrouter',
        endpoint: String(b.endpoint || 'https://openrouter.ai/api/v1/chat/completions').trim(),
        apiKey: nextKey,
        model: normalizeModelId(b.model || 'deepseek/deepseek-chat'),
        reasoningModel: normalizeModelId(b.reasoningModel || 'deepseek/deepseek-chat'),
        temperature: Math.min(1, Math.max(0, Number(b.temperature ?? 0.35)))
      };
      setSetting('ai_config', next);
      return send(res, 200, { ...next, apiKey: '', hasValidKey: Boolean(extractValidKey(nextKey, /^sk-/i) || process.env.OPENROUTER_API_KEY), keyPreview: maskKey(extractValidKey(nextKey, /^sk-/i)) });
    }
    if (p === '/api/settings/ai/test' && method === 'POST') {
      const resAi = await callConfiguredAI([{ role: 'user', content: 'Reply with exactly: OK' }], { temperature: 0 });
      if (resAi) return send(res, 200, { ok: true, provider: resAi.provider, reply: resAi.text.slice(0, 60) });
      return send(res, 200, { ok: false, error: 'No valid reachable AI key found. Add a single valid sk-or-v1-... key in .env (OPENROUTER_API_KEY) or AI Settings.' });
    }

    // General AI Proxy (used by src/services/aiService.ts)
    if (p === '/api/ai/proxy' && method === 'POST') {
      if (!featureGate('ai_chat')) return send(res, 403, { error: 'AI features are disabled by the administrator.' });
      const { messages = [], temperature = 0.35, model = '' } = await readBody(req);
      const useReasoning = /r1|reason/i.test(String(model));
      const resAi = await callConfiguredAI(messages, { useReasoning, temperature: Number(temperature) || 0.35 });
      if (resAi) {
        return send(res, 200, {
          choices: [{ message: { role: 'assistant', content: resAi.text } }],
          provider: resAi.provider
        });
      }
      return send(res, 200, {
        choices: [{
          message: {
            role: 'assistant',
            content: `[Offline Preview Mode]\n\nNo AI API key is configured yet. Add \`OPENROUTER_API_KEY\`, \`OPENAI_API_KEY\`, or \`GEMINI_API_KEY\` in \`.env\` (or **Profile → AI Assistant**).\n\n| Feature | Status |\n| --- | --- |\n| Local Rubric & Structured Notes | Active |\n| Live LLM Grading & Chat | Configure API Key |`
          }
        }],
        provider: 'Offline Preview'
      });
    }

    // Context-aware AI Chatbot (supports structured concept map generation + India/world SVG schematics)
    if (p === '/api/ai/chat' && method === 'POST') {
      if (!featureGate('ai_chat')) return send(res, 403, { error: 'AI features are disabled by the administrator.' });
      const budget = checkAIBudget();
      if (!budget.allowed) return send(res, 429, { error: budget.reason });
      const { message = '', chapterContext = '', chapterTitle = '', history = [], model = '' } = await readBody(req);
      const wantsMap = /\b(map|flowchart|diagram|mind ?map|visual|flow)\b/i.test(String(message));
      const sys = `You are Toppercompass AI, a crisp mentor for UPSC CSE, MPPSC & RRB rankers. Be concise, factual, and exam-focused — no fluff.
Use **Markdown tables**, **bullet takeaways**, and **Prelims traps** where helpful.
When asked for a **concept map / flowchart / diagram**, include a \`\`\`tc-flow block with 4-6 concise nodes separated by \` -> \` OR an inline \`\`\`svg diagram (viewBox="0 0 600 320").${chapterTitle ? `\n\nActive chapter: "${chapterTitle}".\nContext excerpt:\n${String(chapterContext).slice(0, 4500)}` : ''}`;
      const msgs = [{ role: 'system', content: sys }, ...history.slice(-6), { role: 'user', content: String(message) }];
      const resAi = await callConfiguredAI(msgs, { modelOverride: String(model || '') });
      if (resAi) {
        logAIUsage(sess?.pid, 'ai_chat', resAi.provider, message, resAi.text);
        return send(res, 200, { reply: resAi.text, provider: resAi.provider });
      }
      const fallbackReply = wantsMap
        ? `Here is a crisp visual map for **${chapterTitle || String(message).slice(0, 50)}**:\n\n\`\`\`tc-flow\nCore Definition -> Constitutional / Historical Anchor -> Indian Case Study -> Key Challenges -> Way Forward\n\`\`\`\n\n| Dimension | Exam Focus |\n| --- | --- |\n| Prelims Hook | Facts, Articles, Committees & Chronology |\n| Mains Angle | Balanced pros/cons + Data + Diagram |\n\n*Tip: Add \`OPENROUTER_API_KEY\`, \`OPENAI_API_KEY\`, or \`GEMINI_API_KEY\` in \`.env\` for custom AI-generated SVGs & deep answers.*`
        : `I see you're studying **${chapterTitle || 'your dashboard'}**.\n\nTo activate live answers, add an \`OPENROUTER_API_KEY\`, \`OPENAI_API_KEY\`, or \`GEMINI_API_KEY\` in \`.env\` (or **Profile → AI Assistant**).\n\n\`\`\`tc-flow\nCore Definition -> Anchor / Article -> Current Example -> Way Forward\n\`\`\`\n\n| Section | Target Length | Focus |\n| --- | --- | --- |\n| Intro | 2 lines | Article, committee, or crisp definition |\n| Body | 3–4 subheads | Dimensions + Indian examples |\n| Conclusion | 2 lines | Balanced, constitutional, forward-looking |\n\nQuick coaching tip for **"${String(message).slice(0, 60)}"**: tie every point to *Claim + Evidence + Example*.`;
      logAIUsage(sess?.pid, 'ai_chat', 'offline', message, fallbackReply);
      return send(res, 200, { provider: 'Offline Mentor Preview', reply: fallbackReply });
    }

    // Mains Thinking Evaluator (returns scores, Markdown table, concept map & upgrades)
    if (p === '/api/ai/evaluate-mains' && method === 'POST') {
      if (!featureGate('ai_mains_eval')) return send(res, 403, { error: 'AI features are disabled by the administrator.' });
      const budget = checkAIBudget();
      if (!budget.allowed) return send(res, 429, { error: budget.reason });
      const { question = '', outline = '', examTitle = 'UPSC CSE' } = await readBody(req);
      const msgs = [
        {
          role: 'system',
          content: `You are a senior ${examTitle} Mains evaluator. Grade the student's answer OUTLINE out of 10 marks.
Format your response in crisp Markdown containing ALL of the following sections:
1. **Estimated Score:** \`X/10\` with a 1-line verdict.
2. **Dimension-wise Rubric Table:** A Markdown table with columns \`| Dimension | Score | Feedback |\` covering Intro, Core Content, Constitutional/Data Anchor, Diagrams/Examples, and Conclusion.
3. **Visual Answer Flow / Concept Map:** A compact ASCII/arrow diagram showing the ideal topper answer flow (e.g. \`[Hook/Article] → [Dimension 1] + [Dimension 2] → [Challenges] → [Way Forward]\`).
4. **Missing Dimensions & Concrete Upgrades:** Bullet points with specific Indian examples, committees, Articles, or data points to elevate the answer.`
        },
        { role: 'user', content: `Question: ${question}\n\nStudent Outline:\n${outline}` }
      ];
      const resAi = await callConfiguredAI(msgs, { useReasoning: true });
      if (resAi) {
        logAIUsage(sess?.pid, 'mains_eval', resAi.provider, outline, resAi.text);
        return send(res, 200, { evaluation: resAi.text, provider: resAi.provider });
      }
      const wordCnt = String(outline).trim().split(/\s+/).filter(Boolean).length;
      const hasConst = /art(icle)?|constitut|supreme court|committee|amendment/i.test(outline);
      const hasData = /\d+%|crore|lakh|billion|index|report/i.test(outline);
      const score = Math.min(8, Math.max(4, Math.round(wordCnt / 18) + (hasConst ? 1 : 0) + (hasData ? 1 : 0) + 2));
      const evaluation = `### Estimated Score: ${score}/10 *(Rubric Preview — add API key in .env for live AI grading)*\n\n#### 1. Dimension-wise Rubric Table\n| Dimension | Status | Feedback |\n| --- | --- | --- |\n| Structure & Length | ${wordCnt >= 60 ? 'Good' : 'Expand'} (${wordCnt} words) | Separate **Intro (2 lines)** → **Body (3–4 headers)** → **Way Forward** |\n| Constitutional / Committee Anchor | ${hasConst ? 'Present' : 'Missing'} | Add an Article, Supreme Court judgment, or Committee report |\n| Data / Evidence | ${hasData ? 'Present' : 'Missing'} | Include 1–2 verifiable stats or state-level best practices |\n| Visual / Map | Suggested | Draw a compact hub-and-spoke or flow diagram in the body |\n\n#### 2. Ideal Answer Flow Map\n\`\`\`\n[Intro: Define / Article]\n        │\n        ├──► [Core Pillars / Benefits]\n        ├──► [Challenges / Bottlenecks]\n        └──► [Indian Case Study / Data]\n        │\n[Conclusion: Balanced Way Forward + SDG/Vision]\n\`\`\`\n\n#### 3. Concrete Upgrade Tip\nTurn every generic bullet into *Claim + Evidence + Example* (e.g. instead of "good for farmers", write "e-NAM links 1,380+ mandis improving price discovery").`;
      logAIUsage(sess?.pid, 'mains_eval', 'offline', outline, evaluation);
      return send(res, 200, { provider: 'Offline Rubric Preview', evaluation });
    }

    // Admin AI Article Generator
    if (p === '/api/ai/generate-article' && method === 'POST') {
      if (!featureGate('ai_article')) return send(res, 403, { error: 'AI features are disabled by the administrator.' });
      const { title = '', examTitle = 'UPSC CSE', unit = '' } = await readBody(req);
      const msgs = [
        { role: 'system', content: 'Draft a crisp, top-0.1%-ranker textbook Markdown chapter with: In short (1 line), 3 structured subheadings, a Markdown comparison table, Prelims traps, and 1 Mains question.' },
        { role: 'user', content: `Draft chapter: "${title}" for ${examTitle} (Unit: ${unit}).` }
      ];
      const resAi = await callConfiguredAI(msgs);
      if (resAi) {
        logAIUsage(sess?.pid, 'article_gen', resAi.provider, title, resAi.text);
        return send(res, 200, { markdown: resAi.text, provider: resAi.provider });
      }
      logAIUsage(sess?.pid, 'article_gen', 'offline', title, '');
      return send(res, 200, {
        provider: 'Offline Template Draft',
        markdown: `**In short:** Concise top-ranker summary for **${title}** (${examTitle}).\n\n### Core Concept & Historical/Constitutional Anchor\n- Key definition and primary statutory/historical source.\n- Significance for **${unit || 'this module'}**.\n\n### Key Comparison\n| Dimension | Aspect A | Aspect B |\n| --- | --- | --- |\n| Scope | Detail | Detail |\n| Exam Hook | Prelims fact | Mains link |\n\n### Prelims Traps\n- Watch for absolute words (*only, always, never*) and chronological swaps.\n\n### Mains Practice\n- Critically examine the relevance of **${title}** in contemporary India. (10 marks, 150 words)`
      });
    }

    if (p === '/api/settings/plan' && method === 'PUT') {
      if (!featureGate('other')) return send(res, 403, { error: 'Study plans are disabled by the administrator.' });
      const { planMarkdown } = await readBody(req);
      setSetting('plan_markdown', String(planMarkdown || ''));
      return send(res, 200, { ok: true });
    }

    // ---- ONLINE USERS PRESENCE (IAM / analytics) ----
    if (p === '/api/presence/heartbeat' && method === 'POST') {
      const { profileId, sessionId, pagePath = '/' } = await readBody(req);
      if (!profileId || !sessionId) return send(res, 400, { error: 'profileId and sessionId required' });
      const prof = db.prepare('SELECT id, name, role FROM profiles WHERE id = ?').get(profileId);
      if (!prof) return send(res, 404, { error: 'Profile not found' });
      const now = Date.now();
      db.prepare(`
        INSERT INTO online_users (id, profile_id, profile_name, role, last_seen, session_id, page_path) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET profile_name = excluded.profile_name, role = excluded.role, last_seen = excluded.last_seen, session_id = excluded.session_id, page_path = excluded.page_path
      `).run(profileId, prof.name, prof.role, now, sessionId, pagePath);
      // Purge stale entries (older than 10 minutes)
      db.prepare('DELETE FROM online_users WHERE last_seen < ?').run(now - 10 * 60e3);
      return send(res, 200, { ok: true });
    }

    if (p === '/api/presence/online' && method === 'GET') {
      const cutoff = Date.now() - 10 * 60e3;
      const online = db.prepare('SELECT * FROM online_users WHERE last_seen >= ? ORDER BY last_seen DESC').all(cutoff);
      return send(res, 200, { online: online.map(o => ({ ...o, last_seen: o.last_seen })) });
    }

    // ---- AI STUDY PLAN GENERATOR (interactive Q&A → Topper-style plan + standard books) ----
    if (p === '/api/ai/study-plan' && method === 'POST') {
      if (!featureGate('ai_study_plan')) return send(res, 403, { error: 'AI features are disabled by the administrator.' });
      const budget = checkAIBudget();
      if (!budget.allowed) return send(res, 429, { error: budget.reason });
      const { examId, targetDate, dailyHours, bookPreference, weakSubjects, strongSubjects, examPhase } = await readBody(req);
      if (!examId) return send(res, 400, { error: 'examId is required' });
      const pid = sess?.pid;
      if (!pid) return send(res, 401, { error: 'Not authenticated.' });
      const msgs = [
        {
          role: 'system',
          content: `You are Toppercompass AI, an elite UPSC/state-PSC/RRB mentor. Generate a crisp, actionable, day-wise study plan in Markdown.
Include: (1) a short diagnostic summary from the user's answers, (2) a phased weekly plan (Foundation → Build → Revision → Mock), (3) daily time-blocked routine using ${dailyHours || 4} hrs/day, (4) subject-wise priority, (5) a "Topper Compass" standard-book resource list mapped to the user's book preference (${bookPreference || 'not specified'}), (6) PYQ-solving schedule, (7) answer-writing / mock-test cadence. Be specific with dates working backward from target date ${targetDate || 'not set'}. Mention weak areas: ${weakSubjects || 'none specified'}. Keep it exam-focused, no fluff, use Markdown tables and checklists.`
        },
        { role: 'user', content: `Generate a personalized study plan for exam ${examId}. Target date: ${targetDate || 'unset'}. Daily study hours: ${dailyHours || 'unset'}. Standard book preference: ${bookPreference || 'unset'}. Weak subjects: ${weakSubjects || 'none'}. Strong subjects: ${strongSubjects || 'none'}. Exam phase: ${examPhase || 'foundation'}.` }
      ];
      const resAi = await callConfiguredAI(msgs, { useReasoning: true, temperature: 0.4 });
      const planMarkdown = resAi ? resAi.text : buildOfflineStudyPlan({ examId, targetDate, dailyHours, bookPreference, weakSubjects, strongSubjects, examPhase });
      if (resAi) logAIUsage(pid, 'study_plan', resAi.provider, JSON.stringify({ examId, targetDate, dailyHours, bookPreference }), planMarkdown);
      return send(res, 200, { planMarkdown, provider: resAi ? resAi.provider : 'Offline Preview' });
    }

    return send(res, 404, { error: 'Unknown API endpoint: ' + p });
  })().catch(e => {
    console.error('[API Error]', e);
    send(res, 500, { error: e.message || 'Server error' });
  });
}

const server = http.createServer((req, res) => {
  const ch = corsHeaders(req);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, ch);
    return res.end();
  }
  // Attach CORS headers to API responses
  for (const [k, v] of Object.entries(ch)) res.setHeader(k, v);
  const urlObj = new URL(req.url || '/', 'http://localhost');
  if (urlObj.pathname.startsWith('/api/')) return handleApi(req, res, urlObj);
  const dist = path.join(ROOT, 'dist');
  const reqPath = decodeURIComponent(urlObj.pathname === '/' ? '/index.html' : urlObj.pathname);
  let f = path.join(dist, reqPath);
  if (!f.startsWith(dist + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) {
    f = path.join(dist, 'index.html');
  }
  if (!fs.existsSync(f)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Build not found. Run npm run build first.');
  }
  res.writeHead(200, { 'Content-Type': mimeTypes[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
try {
  const bootBackup = createBackup();
  console.log(`[Backup] Startup snapshot: ${path.relative(ROOT, bootBackup)}`);
} catch (e) {
  console.warn('[Backup] Startup backup failed:', e.message);
}
server.on('error', e => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Run PORT=${port + 1} node server.js`);
    process.exit(1);
  }
  throw e;
});
server.listen(port, host, () => {
  console.log(`\nToppercompass running at http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
  console.log(`Runtime DB: local SQLite (data/toppercompass.db) · Turso mirror: ${isTursoConfigured() ? 'configured (manual: npm run turso:push, not live)' : 'not configured'} · Google OAuth=${!!GOOGLE_CLIENT_ID} · Razorpay=${Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET)} · ENABLE_DEFAULT_LOGIN=${ENABLE_DEFAULT_LOGIN}\n`);
  if (isTursoConfigured()) {
    tursoPing().then(ok => console.log(`[Turso] Connectivity check: ${ok ? 'OK' : 'FAILED'}`)).catch(e => console.warn('[Turso] Ping warning:', e.message));
  }
});
