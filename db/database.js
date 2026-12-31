import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT, 'data');
export const DB_PATH = path.join(DATA_DIR, 'toppercompass.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

let _db = null;

export function getDb() {
  if (_db) return _db;
  _db = new DatabaseSync(DB_PATH);
  _db.exec('PRAGMA journal_mode = WAL;');
  _db.exec('PRAGMA foreign_keys = ON;');
  initSchema(_db);
  return _db;
}

export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS exams (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      target_date TEXT DEFAULT '2027-05-23',
      badge TEXT DEFAULT '',
      order_index INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS papers (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      order_index INTEGER DEFAULT 0,
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chapters (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      paper_id TEXT NOT NULL,
      paper_title TEXT NOT NULL,
      subject TEXT NOT NULL,
      unit TEXT DEFAULT '',
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      legacy_id TEXT,
      source_file TEXT,
      era_tag TEXT DEFAULT '',
      order_index INTEGER DEFAULT 0,
      subject_order INTEGER DEFAULT 0,
      unit_order INTEGER DEFAULT 0,
      is_stub INTEGER DEFAULT 0,
      is_foundation INTEGER DEFAULT 0,
      is_verified INTEGER DEFAULT 0,
      verified_by TEXT DEFAULT '',
      verified_at INTEGER DEFAULT 0,
      updated_at INTEGER DEFAULT 0,
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (paper_id) REFERENCES papers(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_chapters_exam_order ON chapters(exam_id, subject_order, unit_order, order_index);
    CREATE INDEX IF NOT EXISTS idx_chapters_legacy ON chapters(legacy_id);

    CREATE TABLE IF NOT EXISTS content_blocks (
      id TEXT PRIMARY KEY,
      chapter_id TEXT NOT NULL,
      block_type TEXT NOT NULL,
      title TEXT DEFAULT '',
      body TEXT NOT NULL,
      meta_json TEXT DEFAULT '{}',
      order_index INTEGER DEFAULT 0,
      updated_at INTEGER DEFAULT 0,
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_blocks_chapter ON content_blocks(chapter_id, order_index);

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'learner',
      avatar_color TEXT DEFAULT '#0B2545',
      daily_goal_min INTEGER DEFAULT 120,
      exam_id TEXT DEFAULT 'upsc-cse',
      target_date TEXT DEFAULT '2027-05-23',
      xp INTEGER DEFAULT 0,
      prefs_json TEXT DEFAULT '{}',
      created_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_notes (
      profile_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      note_text TEXT DEFAULT '',
      is_completed INTEGER DEFAULT 0,
      completed_at INTEGER DEFAULT 0,
      confidence TEXT DEFAULT 'med',
      is_verified INTEGER DEFAULT 0,
      time_spent_sec INTEGER DEFAULT 0,
      updated_at INTEGER DEFAULT 0,
      PRIMARY KEY (profile_id, chapter_id),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      profile_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      label TEXT DEFAULT '',
      created_at INTEGER DEFAULT 0,
      PRIMARY KEY (profile_id, chapter_id),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS test_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id TEXT NOT NULL,
      test_key TEXT NOT NULL,
      test_name TEXT NOT NULL,
      kind TEXT NOT NULL,
      correct_count INTEGER DEFAULT 0,
      wrong_count INTEGER DEFAULT 0,
      skipped_count INTEGER DEFAULT 0,
      score REAL DEFAULT 0,
      max_score REAL DEFAULT 0,
      duration_sec INTEGER DEFAULT 0,
      answers_json TEXT DEFAULT '{}',
      created_at INTEGER DEFAULT 0,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      label TEXT NOT NULL,
      day_key TEXT NOT NULL,
      seconds INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT 0,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_highlights (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      selected_text TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT 'yellow',
      note TEXT DEFAULT '',
      created_at INTEGER DEFAULT 0,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_highlights_prof_ch ON user_highlights(profile_id, chapter_id);

    CREATE TABLE IF NOT EXISTS study_days (
      profile_id TEXT NOT NULL,
      exam_id TEXT NOT NULL DEFAULT 'upsc-cse',
      day_key TEXT NOT NULL,
      active_sec INTEGER DEFAULT 0,
      PRIMARY KEY (profile_id, exam_id, day_key),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS feature_flags (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL DEFAULT '0',
      updated_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS syllabus_items (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      heading TEXT NOT NULL,
      text TEXT NOT NULL,
      order_index INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS syllabus_ticks (
      profile_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      checked INTEGER DEFAULT 0,
      PRIMARY KEY (profile_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      group_name TEXT NOT NULL,
      title TEXT NOT NULL,
      order_index INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS book_ticks (
      profile_id TEXT NOT NULL,
      book_id TEXT NOT NULL,
      stage TEXT NOT NULL,
      checked INTEGER DEFAULT 0,
      PRIMARY KEY (profile_id, book_id, stage)
    );

    CREATE TABLE IF NOT EXISTS pyq_prelims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id TEXT DEFAULT 'upsc-cse',
      year_label TEXT NOT NULL,
      q_number INTEGER DEFAULT 0,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL,
      answer_idx INTEGER DEFAULT -1,
      explanation TEXT DEFAULT '',
      subject TEXT DEFAULT '',
      is_verified INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS pyq_mains (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id TEXT DEFAULT 'upsc-cse',
      paper TEXT NOT NULL,
      year_label TEXT NOT NULL,
      marks INTEGER DEFAULT 10,
      question TEXT NOT NULL,
      topic TEXT DEFAULT '',
      subject TEXT DEFAULT '',
      is_verified INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS model_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      prefix TEXT UNIQUE NOT NULL,
      intro TEXT NOT NULL,
      body TEXT NOT NULL,
      conclusion TEXT NOT NULL,
      diagram_flow TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS atlas_maps (
      id TEXT PRIMARY KEY,
      exam_id TEXT DEFAULT 'upsc-cse',
      title TEXT NOT NULL,
      category TEXT DEFAULT 'Geography',
      svg_html TEXT NOT NULL,
      order_index INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      currency TEXT DEFAULT 'INR',
      razorpay_order_id TEXT DEFAULT '',
      razorpay_payment_id TEXT DEFAULT '',
      razorpay_signature TEXT DEFAULT '',
      status TEXT DEFAULT 'created',
      created_at INTEGER DEFAULT 0,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      profile_id TEXT NOT NULL,
      exam_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      expires_at INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT 0,
      PRIMARY KEY (profile_id, exam_id),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ai_usage_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id TEXT DEFAULT '',
      feature TEXT NOT NULL,
      provider TEXT DEFAULT '',
      est_tokens INTEGER DEFAULT 0,
      est_cost_inr REAL DEFAULT 0,
      created_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS referrals (
      code TEXT PRIMARY KEY,
      created_by TEXT DEFAULT '',
      bonus_days INTEGER DEFAULT 7,
      max_uses INTEGER DEFAULT 25,
      used_count INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      note TEXT DEFAULT '',
      created_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS online_users (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      profile_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'learner',
      last_seen INTEGER NOT NULL DEFAULT 0,
      session_id TEXT NOT NULL DEFAULT '',
      page_path TEXT DEFAULT '/'
    );
    CREATE INDEX IF NOT EXISTS idx_online_profile ON online_users(profile_id);
    CREATE INDEX IF NOT EXISTS idx_online_last_seen ON online_users(last_seen);
  `);

  // Presence is ephemeral and must not be blocked by a stale/missing profiles row
  // (Turso/remote DBs sometimes enforce a stale FK). Recreate without the FK if present.
  const onlineFks = db.prepare('PRAGMA foreign_key_list(online_users)').all();
  if (onlineFks.length > 0) {
    db.exec(`
      CREATE TABLE online_users_migration (
        id TEXT PRIMARY KEY,
        profile_id TEXT NOT NULL,
        profile_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'learner',
        last_seen INTEGER NOT NULL DEFAULT 0,
        session_id TEXT NOT NULL DEFAULT '',
        page_path TEXT DEFAULT '/'
      );
      INSERT INTO online_users_migration SELECT id, profile_id, profile_name, role, last_seen, session_id, page_path FROM online_users;
      DROP TABLE online_users;
      ALTER TABLE online_users_migration RENAME TO online_users;
      CREATE INDEX IF NOT EXISTS idx_online_profile ON online_users(profile_id);
      CREATE INDEX IF NOT EXISTS idx_online_last_seen ON online_users(last_seen);
    `);
  }

  // Safe idempotent column migrations for existing toppercompass.db databases
  const addCol = (table, col, def) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
    if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  addCol('profiles', 'email', "TEXT DEFAULT ''");
  addCol('profiles', 'avatar_url', "TEXT DEFAULT ''");
  addCol('profiles', 'onboarded', 'INTEGER DEFAULT 1');
  addCol('profiles', 'is_suspended', 'INTEGER DEFAULT 0');
  addCol('profiles', 'trial_ends_at', 'INTEGER DEFAULT 0');
  addCol('profiles', 'referred_by', "TEXT DEFAULT ''");
  addCol('profiles', 'first_seen_at', 'INTEGER DEFAULT 0');
}
