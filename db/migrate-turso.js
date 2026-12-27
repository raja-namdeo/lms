// Push local SQLite schema + data to Turso (libSQL) cloud DB for persistent consistency across Render deploys.
// Usage: TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... node db/migrate-turso.js
import fs from 'node:fs';
import path from 'node:path';
import { getDb, ROOT } from './database.js';
import { isTursoConfigured, tursoPipeline, tursoPing } from './turso.js';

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

const TABLES = [
  'exams', 'papers', 'chapters', 'content_blocks', 'profiles',
  'user_notes', 'bookmarks', 'test_analytics', 'activity_log',
  'user_highlights', 'study_days', 'settings', 'syllabus_items',
  'syllabus_ticks', 'books', 'book_ticks', 'pyq_prelims',
  'pyq_mains', 'model_answers', 'atlas_maps', 'payments',
  'enrollments', 'ai_usage_log'
];

async function run() {
  if (!isTursoConfigured()) {
    console.error('Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env');
    console.error('Run: turso db create toppercompass && turso db show toppercompass --url && turso db tokens create toppercompass');
    process.exit(1);
  }
  console.log('Checking Turso connection…');
  await tursoPing();
  console.log('Connected to Turso!');

  const db = getDb();

  // Mirror exact DDL from local SQLite
  const ddlRows = db.prepare(`SELECT sql FROM sqlite_master WHERE type IN ('table','index') AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%'`).all();
  const ddlStmts = ddlRows.map(r => r.sql.replace(/^CREATE TABLE\b/i, 'CREATE TABLE IF NOT EXISTS').replace(/^CREATE INDEX\b/i, 'CREATE INDEX IF NOT EXISTS'));
  await tursoPipeline(ddlStmts);
  console.log(`Synced ${ddlStmts.length} schema statements.`);

  // Upload rows in batches of 40
  for (const table of TABLES) {
    const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(table);
    if (!exists) continue;
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    if (!rows.length) {
      console.log(`  ${table}: 0 rows (skipped)`);
      continue;
    }
    const cols = Object.keys(rows[0]);
    const placeholders = cols.map(() => '?').join(', ');
    const sql = `INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
    for (let i = 0; i < rows.length; i += 40) {
      const batch = rows.slice(i, i + 40).map(r => ({ sql, args: cols.map(c => r[c]) }));
      await tursoPipeline(batch);
    }
    console.log(`  ${table}: synced ${rows.length} rows`);
  }

  console.log('\nDone! Your local Toppercompass data is now mirrored to Turso.');
}

run().catch(e => {
  console.error('Turso migration failed:', e);
  process.exit(1);
});
