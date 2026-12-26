// Toppercompass — Zero-dependency Node 22 + built-in SQLite + .env + 7-day Cookie Auth Server
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getDb, ROOT } from './db/database.js';
import { runSeed } from './db/seed.js';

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
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

const db = getDb();
runSeed({ force: false });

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
  return `tc_sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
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

async function callConfiguredAI(messages, { useReasoning = false, temperature = 0.35 } = {}) {
  const cfg = getSetting('ai_config', {});
  const orKey = cfg.apiKey || process.env.OPENROUTER_API_KEY || '';
  const openaiKey = process.env.OPENAI_API_KEY || '';
  const geminiKey = process.env.GEMINI_API_KEY || '';

  if (orKey) {
    const model = useReasoning ? (cfg.reasoningModel || 'deepseek/deepseek-r1') : (cfg.model || process.env.DEFAULT_AI_MODEL || 'deepseek/deepseek-chat');
    const r = await fetch(cfg.endpoint || 'https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${orKey}`, 'X-Title': 'Toppercompass LMS' },
      body: JSON.stringify({ model, temperature, messages })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error?.message || 'OpenRouter error');
    return { text: j.choices?.[0]?.message?.content || '', provider: `OpenRouter (${model})` };
  }

  if (openaiKey) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({ model: 'gpt-4o-mini', temperature, messages })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error?.message || 'OpenAI error');
    return { text: j.choices?.[0]?.message?.content || '', provider: 'OpenAI (gpt-4o-mini)' };
  }

  if (geminiKey) {
    const promptText = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error?.message || 'Gemini error');
    const text = j.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { text, provider: 'Google Gemini' };
  }

  return null; // Signals caller to return helpful offline preview
}

function handleApi(req, res, urlObj) {
  const p = urlObj.pathname;
  const method = req.method;

  return (async () => {
    const sess = readSession(req);

    // ---- AUTH ENDPOINTS (7-day HTTP-only cookie) ----
    if (p === '/api/auth/me' && method === 'GET') {
      return send(res, 200, {
        authenticated: !!sess,
        session: sess,
        enableDefaultLogin: ENABLE_DEFAULT_LOGIN,
        googleEnabled: !!GOOGLE_CLIENT_ID,
        googleClientId: GOOGLE_CLIENT_ID,
        sessionMaxAgeSec: SESSION_MAX_AGE
      });
    }

    if (p === '/api/auth/default-login' && method === 'POST') {
      if (!ENABLE_DEFAULT_LOGIN) {
        return send(res, 403, { error: 'Default login is disabled via ENABLE_DEFAULT_LOGIN=false. Use Google Sign-In.' });
      }
      const { role = 'learner' } = await readBody(req);
      const targetRole = role === 'admin' ? 'admin' : 'learner';
      const prof = db.prepare('SELECT * FROM profiles WHERE role = ? ORDER BY created_at ASC LIMIT 1').get(targetRole)
        || db.prepare('SELECT * FROM profiles ORDER BY created_at ASC LIMIT 1').get();
      if (!prof) return send(res, 404, { error: 'No local profile found.' });
      setSetting('active_profile_id', prof.id);
      const token = signSession(prof.id, prof.role);
      return send(res, 200, { activeProfile: formatProfile(prof) }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    if (p === '/api/auth/google' && method === 'POST') {
      if (!GOOGLE_CLIENT_ID) {
        return send(res, 501, {
          error: 'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env to enable.'
        });
      }
      const { email = '', name = '' } = await readBody(req);
      const role = ADMIN_EMAILS.includes(String(email).toLowerCase()) ? 'admin' : 'learner';
      const id = `google-${crypto.createHash('sha1').update(String(email)).digest('hex').slice(0, 12)}`;
      const exists = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id);
      if (!exists) {
        db.prepare(`INSERT INTO profiles (id, name, role, avatar_color, daily_goal_min, exam_id, target_date, xp, prefs_json, created_at) VALUES (?, ?, ?, '#0B2545', 120, 'upsc-cse', '2027-05-23', 0, '{}', ?)`)
          .run(id, String(name || email.split('@')[0] || 'Scholar'), role, Date.now());
      }
      const prof = formatProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(id));
      const token = signSession(prof.id, prof.role);
      return send(res, 200, { activeProfile: prof }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    if (p === '/api/auth/logout' && method === 'POST') {
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookieHeader('', 0) });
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
      const aiConfig = getSetting('ai_config', {});
      const planMarkdown = getSetting('plan_markdown', '');
      const resourcesText = getSetting('resources_text', '');
      const auth = {
        authenticated: !!sess,
        enableDefaultLogin: ENABLE_DEFAULT_LOGIN,
        googleEnabled: !!GOOGLE_CLIENT_ID,
        sessionMaxAgeSec: SESSION_MAX_AGE
      };
      return send(res, 200, { profiles, activeProfile, exams, papers, state, counts, aiConfig, planMarkdown, resourcesText, auth });
    }

    // ---- PROFILES ----
    if (p === '/api/profiles' && method === 'POST') {
      const b = await readBody(req);
      const name = String(b.name || '').trim();
      const role = b.role === 'admin' ? 'admin' : 'learner';
      if (name.length < 2 || name.length > 32) return send(res, 400, { error: 'Profile name must be 2–32 characters.' });
      const id = `${role}-${Date.now().toString(36)}`;
      const colors = ['#0B2545', '#134E4A', '#7C2D12', '#312E81', '#1E3A5F'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const prefs = JSON.stringify({ theme: 'ivory', font: 'serif', fontSize: 16, width: 'normal' });
      db.prepare(`INSERT INTO profiles (id, name, role, avatar_color, daily_goal_min, exam_id, target_date, xp, prefs_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`)
        .run(id, name, role, color, Number(b.daily_goal_min) || 120, b.exam_id || 'upsc-cse', b.target_date || '2027-05-23', prefs, Date.now());
      setSetting('active_profile_id', id);
      const profile = formatProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(id));
      const token = signSession(profile.id, profile.role);
      return send(res, 201, { profile, state: getProfileState(id, profile.exam_id) }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    if (p === '/api/profiles/switch' && method === 'POST') {
      const { profileId } = await readBody(req);
      const prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
      if (!prof) return send(res, 404, { error: 'Profile not found.' });
      setSetting('active_profile_id', profileId);
      const token = signSession(prof.id, prof.role);
      return send(res, 200, { activeProfile: formatProfile(prof), state: getProfileState(profileId, prof.exam_id) }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    const profMatch = p.match(/^\/api\/profiles\/([^/]+)$/);
    if (profMatch && method === 'PATCH') {
      const id = decodeURIComponent(profMatch[1]);
      const prof = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id);
      if (!prof) return send(res, 404, { error: 'Profile not found.' });
      const b = await readBody(req);
      const nextName = b.name !== undefined ? String(b.name).trim() : prof.name;
      const nextRole = b.role === 'admin' || b.role === 'learner' ? b.role : prof.role;
      const nextGoal = b.daily_goal_min !== undefined ? Math.max(15, Number(b.daily_goal_min) || 120) : prof.daily_goal_min;
      const nextExam = b.exam_id !== undefined ? String(b.exam_id) : prof.exam_id;
      const nextDate = b.target_date !== undefined ? String(b.target_date) : prof.target_date;
      const nextPrefs = b.prefs !== undefined ? { ...parseJson(prof.prefs_json, {}), ...b.prefs } : parseJson(prof.prefs_json, {});
      db.prepare(`UPDATE profiles SET name = ?, role = ?, daily_goal_min = ?, exam_id = ?, target_date = ?, prefs_json = ? WHERE id = ?`)
        .run(nextName, nextRole, nextGoal, nextExam, nextDate, JSON.stringify(nextPrefs), id);
      const updated = formatProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(id));
      const token = signSession(updated.id, updated.role);
      return send(res, 200, { profile: updated, state: getProfileState(id, updated.exam_id) }, { 'Set-Cookie': sessionCookieHeader(token) });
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
      const { profileId, chapterId, selected_text, color = 'yellow', note = '' } = await readBody(req);
      if (!profileId || !chapterId || !String(selected_text || '').trim()) {
        return send(res, 400, { error: 'profileId, chapterId, and selected_text required' });
      }
      const id = `hl-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
      const row = { id, profile_id: profileId, chapter_id: chapterId, selected_text: String(selected_text).trim().slice(0, 800), color, note: String(note || ''), created_at: Date.now() };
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
        ORDER BY subject_order ASC, unit_order ASC, order_index ASC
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
        ? `SELECT DISTINCT c.id, c.exam_id, c.paper_title, c.subject, c.unit, c.title, c.subtitle, c.is_verified FROM chapters c LEFT JOIN content_blocks b ON b.chapter_id = c.id WHERE c.exam_id = ? AND (c.title LIKE ? OR c.subject LIKE ? OR c.unit LIKE ? OR b.body LIKE ?) LIMIT 35`
        : `SELECT DISTINCT c.id, c.exam_id, c.paper_title, c.subject, c.unit, c.title, c.subtitle, c.is_verified FROM chapters c LEFT JOIN content_blocks b ON b.chapter_id = c.id WHERE (c.title LIKE ? OR c.subject LIKE ? OR c.unit LIKE ? OR b.body LIKE ?) LIMIT 35`;
      const rows = examId ? db.prepare(sql).all(examId, like, like, like, like) : db.prepare(sql).all(like, like, like, like);
      return send(res, 200, { results: rows });
    }

    // ---- CHAPTERS CRUD ----
    if (p === '/api/chapters' && method === 'POST') {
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
      const kw = ch.title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !['with', 'from', 'that', 'this', 'indian', 'india', 'paper', 'role', 'overview', 'their'].includes(w)).slice(0, 4);
      let prelims = [], mains = [];
      if (ch.exam_id === 'upsc-cse' && kw.length) {
        const likes = kw.map(() => 'question LIKE ?').join(' OR ');
        const params = kw.map(w => `%${w}%`);
        prelims = db.prepare(`SELECT * FROM pyq_prelims WHERE ${likes} ORDER BY year_label DESC LIMIT 5`).all(...params)
          .map(q => ({ ...q, options: parseJson(q.options_json, []) }));
        mains = db.prepare(`SELECT * FROM pyq_mains WHERE ${likes} ORDER BY year_label DESC LIMIT 4`).all(...params);
      }
      return send(res, 200, { chapter: ch, related: { prelims, mains } });
    }
    if (chMatch && method === 'PATCH') {
      const id = decodeURIComponent(chMatch[1]);
      const cur = db.prepare('SELECT * FROM chapters WHERE id = ?').get(id);
      if (!cur) return send(res, 404, { error: 'Chapter not found' });
      const b = await readBody(req);
      db.prepare(`UPDATE chapters SET title = ?, subtitle = ?, subject = ?, unit = ?, era_tag = ?, updated_at = ? WHERE id = ?`)
        .run(b.title ?? cur.title, b.subtitle ?? cur.subtitle, b.subject ?? cur.subject, b.unit ?? cur.unit, b.era_tag ?? cur.era_tag, Date.now(), id);
      return send(res, 200, { chapter: getChapterWithBlocks(id) });
    }
    if (chMatch && method === 'DELETE') {
      db.prepare('DELETE FROM chapters WHERE id = ?').run(decodeURIComponent(chMatch[1]));
      return send(res, 200, { ok: true });
    }

    if (p === '/api/booklet/chapters' && method === 'POST') {
      const { chapterIds = [], examId, subject } = await readBody(req);
      let ids = chapterIds;
      if (!ids.length && examId && subject) {
        ids = db.prepare('SELECT id FROM chapters WHERE exam_id = ? AND subject = ? ORDER BY unit_order ASC, order_index ASC').all(examId, subject).map(r => r.id);
      }
      return send(res, 200, { chapters: ids.slice(0, 80).map(getChapterWithBlocks).filter(Boolean) });
    }

    // ---- PROGRESS ----
    if (p === '/api/progress/note' && method === 'PUT') {
      const b = await readBody(req);
      const prev = db.prepare('SELECT * FROM user_notes WHERE profile_id = ? AND chapter_id = ?').get(b.profileId, b.chapterId) || {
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
      `).run(b.profileId, b.chapterId, nextNote, nextCompleted, nextCompletedAt, nextConf, prev.is_verified, nextTime, Date.now());
      if (b.is_completed && !prev.is_completed) {
        db.prepare('UPDATE profiles SET xp = xp + 25 WHERE id = ?').run(b.profileId);
        db.prepare('INSERT INTO activity_log (profile_id, event_type, label, day_key, seconds, created_at) VALUES (?, ?, ?, ?, 0, ?)').run(b.profileId, 'Completed', String(b.title || b.chapterId), dayKey(), Date.now());
      }
      return send(res, 200, { note: db.prepare('SELECT * FROM user_notes WHERE profile_id = ? AND chapter_id = ?').get(b.profileId, b.chapterId) });
    }

    if (p === '/api/progress/bookmark' && method === 'POST') {
      const { profileId, chapterId, label = '' } = await readBody(req);
      const exists = db.prepare('SELECT 1 FROM bookmarks WHERE profile_id = ? AND chapter_id = ?').get(profileId, chapterId);
      if (exists) {
        db.prepare('DELETE FROM bookmarks WHERE profile_id = ? AND chapter_id = ?').run(profileId, chapterId);
        return send(res, 200, { saved: false });
      }
      db.prepare('INSERT INTO bookmarks (profile_id, chapter_id, label, created_at) VALUES (?, ?, ?, ?)').run(profileId, chapterId, String(label), Date.now());
      return send(res, 200, { saved: true });
    }

    if (p === '/api/progress/tick' && method === 'POST') {
      const { profileId, examId = 'upsc-cse', addSec = 10, chapterId } = await readBody(req);
      if (!profileId) return send(res, 400, { error: 'profileId required' });
      const dk = dayKey();
      const sec = Math.max(0, Math.min(300, Number(addSec) || 0));
      db.prepare(`
        INSERT INTO study_days (profile_id, exam_id, day_key, active_sec) VALUES (?, ?, ?, ?)
        ON CONFLICT(profile_id, exam_id, day_key) DO UPDATE SET active_sec = active_sec + excluded.active_sec
      `).run(profileId, examId, dk, sec);
      if (chapterId) {
        db.prepare(`
          INSERT INTO user_notes (profile_id, chapter_id, time_spent_sec, updated_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(profile_id, chapter_id) DO UPDATE SET time_spent_sec = time_spent_sec + excluded.time_spent_sec, updated_at = excluded.updated_at
        `).run(profileId, chapterId, sec, Date.now());
      }
      return send(res, 200, { ok: true, day_key: dk });
    }

    if (p === '/api/progress/syllabus' && method === 'POST') {
      const { profileId, itemId, checked } = await readBody(req);
      db.prepare(`INSERT INTO syllabus_ticks (profile_id, item_id, checked) VALUES (?, ?, ?) ON CONFLICT(profile_id, item_id) DO UPDATE SET checked = excluded.checked`).run(profileId, itemId, checked ? 1 : 0);
      return send(res, 200, { ok: true });
    }

    if (p === '/api/progress/book' && method === 'POST') {
      const { profileId, bookId, stage, checked } = await readBody(req);
      db.prepare(`INSERT INTO book_ticks (profile_id, book_id, stage, checked) VALUES (?, ?, ?, ?) ON CONFLICT(profile_id, book_id, stage) DO UPDATE SET checked = excluded.checked`).run(profileId, bookId, stage, checked ? 1 : 0);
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
      const b = await readBody(req);
      const now = Date.now();
      db.prepare(`INSERT INTO test_analytics (profile_id, test_key, test_name, kind, correct_count, wrong_count, skipped_count, score, max_score, duration_sec, answers_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(b.profileId, String(b.testKey || ''), String(b.testName || ''), b.kind || 'prelims', Number(b.correct) || 0, Number(b.wrong) || 0, Number(b.skipped) || 0, Number(b.score) || 0, Number(b.maxScore) || 0, Number(b.durationSec) || 0, JSON.stringify(b.answers || {}), now);
      db.prepare('UPDATE profiles SET xp = xp + 50 WHERE id = ?').run(b.profileId);
      db.prepare('INSERT INTO activity_log (profile_id, event_type, label, day_key, seconds, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(b.profileId, 'Test submitted', String(b.testName || b.testKey), dayKey(), Number(b.durationSec) || 0, now);
      return send(res, 201, { ok: true });
    }

    // ---- ADMIN EXPORT & USER MANAGEMENT ----
    if (p === '/api/admin/users' && method === 'GET') {
      const list = db.prepare(`
        SELECT p.id, p.name, p.role, p.avatar_color, p.daily_goal_min, p.exam_id, p.target_date, p.xp, p.created_at,
               (SELECT COUNT(*) FROM user_notes un WHERE un.profile_id = p.id AND un.is_completed = 1) as completed_chapters,
               (SELECT COALESCE(SUM(active_sec), 0) FROM study_days sd WHERE sd.profile_id = p.id) as total_sec,
               (SELECT COUNT(*) FROM test_analytics ta WHERE ta.profile_id = p.id) as tests_taken
        FROM profiles p ORDER BY p.created_at ASC
      `).all();
      return send(res, 200, { users: list });
    }

    const adminUserMatch = p.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (adminUserMatch && method === 'DELETE') {
      const uid = decodeURIComponent(adminUserMatch[1]);
      if (sess?.pid === uid) return send(res, 400, { error: 'Cannot delete the currently active profile.' });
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
      return send(res, 200, getSetting('ai_config', { provider: 'openrouter', endpoint: 'https://openrouter.ai/api/v1/chat/completions', apiKey: '', model: 'deepseek/deepseek-chat', reasoningModel: 'deepseek/deepseek-r1', temperature: 0.35 }));
    }
    if (p === '/api/settings/ai' && method === 'PUT') {
      const b = await readBody(req);
      const next = { provider: 'openrouter', endpoint: String(b.endpoint || 'https://openrouter.ai/api/v1/chat/completions'), apiKey: String(b.apiKey || ''), model: String(b.model || 'deepseek/deepseek-chat'), reasoningModel: String(b.reasoningModel || 'deepseek/deepseek-r1'), temperature: Math.min(1, Math.max(0, Number(b.temperature ?? 0.35))) };
      setSetting('ai_config', next);
      return send(res, 200, next);
    }

    // General AI Proxy (used by src/services/aiService.ts)
    if (p === '/api/ai/proxy' && method === 'POST') {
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

    // Context-aware AI Chatbot
    if (p === '/api/ai/chat' && method === 'POST') {
      const { message = '', chapterContext = '', chapterTitle = '', history = [] } = await readBody(req);
      const sys = `You are Toppercompass AI, a concise, authoritative mentor for top 0.1% UPSC CSE & MPPSC rankers. Ground answers strictly in standard Indian constitutional, historical, and scientific facts. When helpful, include a crisp **Markdown comparison table**, a **structured concept map/flow** (using arrows like \`A → B → C\`), or a **Prelims trap box** so the learner gets visual clarity.${chapterTitle ? `\n\nThe learner currently has this chapter open: "${chapterTitle}".\nContext excerpt:\n${String(chapterContext).slice(0, 4500)}` : ''}`;
      const msgs = [{ role: 'system', content: sys }, ...history.slice(-6), { role: 'user', content: String(message) }];
      const resAi = await callConfiguredAI(msgs);
      if (resAi) return send(res, 200, { reply: resAi.text, provider: resAi.provider });
      return send(res, 200, {
        provider: 'Offline Mentor Preview',
        reply: `I see you're studying **${chapterTitle || 'your dashboard'}**.\n\nTo activate live answers, add an \`OPENROUTER_API_KEY\`, \`OPENAI_API_KEY\`, or \`GEMINI_API_KEY\` in \`.env\` (or **Profile → AI Assistant**).\n\n### Quick Concept Map\n\`Core Definition\` → \`Constitutional / Historical Anchor\` → \`Current Example\` → \`Way Forward\`\n\n### Answer Structure Snapshot\n| Section | Target Length | Focus |\n| --- | --- | --- |\n| Intro | 2 lines | Article, committee, or crisp definition |\n| Body | 3–4 subheads | Dimensions + Indian examples |\n| Conclusion | 2 lines | Balanced, constitutional, forward-looking |\n\nQuick coaching tip for **"${String(message).slice(0, 60)}"**: tie every point to *Claim + Evidence + Example*.`
      });
    }

    // Mains Thinking Evaluator (returns scores, Markdown table, concept map & upgrades)
    if (p === '/api/ai/evaluate-mains' && method === 'POST') {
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
      if (resAi) return send(res, 200, { evaluation: resAi.text, provider: resAi.provider });
      const wordCnt = String(outline).trim().split(/\s+/).filter(Boolean).length;
      const hasConst = /art(icle)?|constitut|supreme court|committee|amendment/i.test(outline);
      const hasData = /\d+%|crore|lakh|billion|index|report/i.test(outline);
      const score = Math.min(8, Math.max(4, Math.round(wordCnt / 18) + (hasConst ? 1 : 0) + (hasData ? 1 : 0) + 2));
      return send(res, 200, {
        provider: 'Offline Rubric Preview',
        evaluation: `### Estimated Score: ${score}/10 *(Rubric Preview — add API key in .env for live AI grading)*\n\n#### 1. Dimension-wise Rubric Table\n| Dimension | Status | Feedback |\n| --- | --- | --- |\n| Structure & Length | ${wordCnt >= 60 ? 'Good' : 'Expand'} (${wordCnt} words) | Separate **Intro (2 lines)** → **Body (3–4 headers)** → **Way Forward** |\n| Constitutional / Committee Anchor | ${hasConst ? 'Present' : 'Missing'} | Add an Article, Supreme Court judgment, or Committee report |\n| Data / Evidence | ${hasData ? 'Present' : 'Missing'} | Include 1–2 verifiable stats or state-level best practices |\n| Visual / Map | Suggested | Draw a compact hub-and-spoke or flow diagram in the body |\n\n#### 2. Ideal Answer Flow Map\n\`\`\`\n[Intro: Define / Article]\n        │\n        ├──► [Core Pillars / Benefits]\n        ├──► [Challenges / Bottlenecks]\n        └──► [Indian Case Study / Data]\n        │\n[Conclusion: Balanced Way Forward + SDG/Vision]\n\`\`\`\n\n#### 3. Concrete Upgrade Tip\nTurn every generic bullet into *Claim + Evidence + Example* (e.g. instead of "good for farmers", write "e-NAM links 1,380+ mandis improving price discovery").`
      });
    }

    // Admin AI Article Generator
    if (p === '/api/ai/generate-article' && method === 'POST') {
      const { title = '', examTitle = 'UPSC CSE', unit = '' } = await readBody(req);
      const msgs = [
        { role: 'system', content: 'Draft a crisp, top-0.1%-ranker textbook Markdown chapter with: In short (1 line), 3 structured subheadings, a Markdown comparison table, Prelims traps, and 1 Mains question.' },
        { role: 'user', content: `Draft chapter: "${title}" for ${examTitle} (Unit: ${unit}).` }
      ];
      const resAi = await callConfiguredAI(msgs);
      if (resAi) return send(res, 200, { markdown: resAi.text, provider: resAi.provider });
      return send(res, 200, {
        provider: 'Offline Template Draft',
        markdown: `**In short:** Concise top-ranker summary for **${title}** (${examTitle}).\n\n### Core Concept & Historical/Constitutional Anchor\n- Key definition and primary statutory/historical source.\n- Significance for **${unit || 'this module'}**.\n\n### Key Comparison\n| Dimension | Aspect A | Aspect B |\n| --- | --- | --- |\n| Scope | Detail | Detail |\n| Exam Hook | Prelims fact | Mains link |\n\n### Prelims Traps\n- Watch for absolute words (*only, always, never*) and chronological swaps.\n\n### Mains Practice\n- Critically examine the relevance of **${title}** in contemporary India. (10 marks, 150 words)`
      });
    }

    if (p === '/api/settings/plan' && method === 'PUT') {
      const { planMarkdown } = await readBody(req);
      setSetting('plan_markdown', String(planMarkdown || ''));
      return send(res, 200, { ok: true });
    }

    return send(res, 404, { error: 'Unknown API endpoint: ' + p });
  })().catch(e => {
    console.error('[API Error]', e);
    send(res, 500, { error: e.message || 'Server error' });
  });
}

const server = http.createServer((req, res) => {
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
server.on('error', e => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Run PORT=${port + 1} node server.js`);
    process.exit(1);
  }
  throw e;
});
server.listen(port, host, () => {
  console.log(`\nToppercompass running at http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
  console.log(`SQLite DB: data/toppercompass.db · 7-day session retention (${SESSION_MAX_AGE}s) · ENABLE_DEFAULT_LOGIN=${ENABLE_DEFAULT_LOGIN}\n`);
});
