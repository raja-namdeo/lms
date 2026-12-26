import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDb, ROOT, DATA_DIR } from './database.js';
import { UPSC_FOUNDATION_CHAPTERS, RRB_SKELETON_CHAPTERS } from './foundations.js';
import { MPPSC_PAPERS, MPPSC_CHAPTERS, MPPSC_BOOKS } from './mppsc.js';

const walk = d =>
  fs.existsSync(d)
    ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? walk(path.join(d, e.name)) : /\.mdx?$/.test(e.name) ? [path.join(d, e.name)] : []
      )
    : [];

const readJson = (f, fallback) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
};

const slugify = s =>
  String(s || 'item')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || 'chapter';

// Official Hybrid Order: Paper -> Subject -> Unit + Chronological overrides
const PAPER_ORDER = [
  ['GS 1', 'GS Paper I', 'History, Heritage, Society & Geography'],
  ['GS 2', 'GS Paper II', 'Polity, Constitution, Governance, Social Justice & IR'],
  ['GS 3', 'GS Paper III', 'Economy, Agriculture, S&T, Environment, Security & DM'],
  ['GS 4', 'GS Paper IV', 'Ethics, Integrity, Aptitude & Case Studies'],
  ['Essay', 'Essay Paper', 'Philosophical & Thematic Essays (250 marks)'],
  ['Optional', 'Optional: Sociology', 'Sociology Paper I & Paper II (500 marks)'],
  ['Language', 'Compulsory Languages', 'English & Hindi Qualifying Papers (300 marks each)']
];

const SUBJECT_ORDER = {
  // GS 1
  'Indian Art and Culture': 10,
  'Modern Indian History': 20,
  'Post-Independence India': 30,
  'World History': 40,
  'Indian Society': 50,
  'Geography': 60,
  // GS 2
  'Polity and Constitution': 10,
  'Governance': 20,
  'Social Justice': 30,
  'International Relations': 40,
  // GS 3
  'Indian Economy': 10,
  'Agriculture and Food Processing': 20,
  'Science and Technology': 30,
  'Environment and Ecology': 40,
  'Disaster Management': 50,
  'Internal Security': 60,
  // GS 4
  'Ethics, Integrity and Aptitude': 10,
  // Essay
  'Essay method': 10,
  'Anecdotes': 20,
  'Quotes': 30,
  'Practice': 40,
  // Optional
  'Sociology Paper I': 10,
  'Sociology Paper II': 20,
  // Language
  'English (compulsory)': 10,
  'हिन्दी (अनिवार्य)': 20
};

// Smart Hybrid Unit + Chapter Reordering (fixes Pottery being Chapter 1!)
function classifyHybrid(paper, subject, unit, title) {
  const t = String(title || '').toLowerCase();
  const u = String(unit || '').toLowerCase();

  if (subject === 'Indian Art and Culture') {
    if (/\b(prehistoric|indus|harappa|harappan|ivc)\b/.test(t)) return { unit: '1. Prehistoric & Indus Valley', uo: 10, co: 10 };
    if (/\b(vedic|buddhis\w*|jainis\w*)\b/.test(t)) return { unit: '2. Vedic Age & Shramana Traditions', uo: 20, co: /\bvedic\b/.test(t) ? 10 : /\bbuddhis/.test(t) ? 20 : 30 };
    if (/\b(mahajanapada\w*|maurya\w*|ashoka\w*)\b/.test(t)) return { unit: '3. Mahajanapadas & Mauryan Empire', uo: 30, co: /\bmahajanapada/.test(t) ? 10 : /\bdecline\b/.test(t) ? 40 : /\bsites\b/.test(t) ? 30 : 20 };
    if (/\b(central asian|gupta|satavahana|sangam)\b/.test(t)) return { unit: '4. Post-Mauryan & Classical Gupta Age', uo: 40, co: /\bgupta\b/.test(t) ? 20 : 10 };
    if (/\b(temple|dravida|nagara|vesara|rashtrakuta|chola|vijayanagar|krishnadev\w*|indo-islamic|sultanate|slave|mughal|jahangir|akbar|shah jahan|architecture)\b/.test(t)) {
      return {
        unit: '5. Temple & Medieval Architecture',
        uo: 50,
        co: /temple styles/.test(t) ? 10 : /dravida/.test(t) ? 20 : /rashtrakuta/.test(t) ? 30 : /slave|sultanate/.test(t) ? 40 : /krishnadev/.test(t) ? 45 : /indo-islamic/.test(t) ? 50 : /jahangir|akbar|mughal/.test(t) ? 60 : 70
      };
    }
    if (/\b(philosophy|bhakti|sufi|literature|language|religion)\b/.test(t)) return { unit: '6. Philosophy, Literature & Bhakti-Sufi', uo: 60, co: 40 };
    if (/\b(dance|dances|music|theatre|puppet\w*)\b/.test(t)) return { unit: '7. Performing Arts (Dance, Music & Theatre)', uo: 70, co: /\bdance/.test(t) ? 10 : 20 };
    if (/\b(painting\w*|pottery|craft\w*|sculpture\w*)\b/.test(t)) return { unit: '8. Painting, Pottery & Living Crafts', uo: 80, co: /painting/.test(t) ? 10 : /pottery/.test(t) ? 20 : 30 };
    return { unit: unit || '9. Miscellaneous Heritage', uo: 90, co: 50 };
  }

  if (subject === 'Modern Indian History') {
    if (/european|plassey|buxar|transition|colonial state/.test(t)) return { unit: '1. Advent of Europeans & British Expansion', uo: 10, co: 20 };
    if (/reform|revolt|1857|peasant|islamic reform|course of the revolt|deindustrial|revenue|railways|civil services|police/.test(t)) {
      return { unit: '2. Socio-Religious Reforms, Economy & 1857', uo: 20, co: /civil services|revenue|deindustrial|railways/.test(t) ? 15 : 30 };
    }
    if (/national congress|home rule|swadeshi|revolutionary|gandhi|ina|education|two-nation|constitutional acts|partition/.test(t)) {
      return {
        unit: '3. Indian National Movement (1885–1947)',
        uo: 30,
        co: /congress/.test(t) ? 10 : /home rule/.test(t) ? 20 : /gandhi/.test(t) ? 30 : /revolutionary/.test(t) ? 40 : /ina/.test(t) ? 50 : /two-nation/.test(t) ? 60 : /constitutional/.test(t) ? 70 : 35
      };
    }
    return { unit: unit || '4. Personalities & Key Themes', uo: 40, co: 50 };
  }

  if (subject === 'Geography') {
    if (/interior|isostasy|plate|earthquake|tsunami|volcan|mass movement|landform|forces shaping/.test(t) || u.includes('geomorph')) {
      return {
        unit: '1. Geomorphology',
        uo: 10,
        co: /interior/.test(t) ? 10 : /isostasy/.test(t) ? 20 : /plate/.test(t) ? 30 : /earthquake/.test(t) ? 40 : /volcan/.test(t) ? 50 : 60
      };
    }
    if (/atmosphere|jet|classical|el ni|monsoon|cyclone|air mass|climate|cryosphere|temperature/.test(t) || u.includes('climate')) {
      return { unit: '2. Climatology & Oceanography', uo: 20, co: /indian monsoon mechanism/.test(t) ? 15 : /el ni/.test(t) ? 20 : 40 };
    }
    if (/groundwater|industrial|iron|steel|petro|fertilizer|jute|coal|geothermal|nuclear|agricultur|virtual water|resource/.test(t) || u.includes('resource')) {
      return { unit: '3. Resources, Agriculture & Industries', uo: 30, co: 40 };
    }
    return { unit: unit || '4. Indian & Human Geography', uo: 40, co: 50 };
  }

  if (subject === 'Polity and Constitution') {
    if (/syllabus|overview|historical|preamble|salient/.test(t)) return { unit: '1. Constitutional Foundations & Preamble', uo: 10, co: /syllabus|overview/.test(t) ? 10 : /preamble/.test(t) ? 20 : 30 };
    if (/fundamental right|fundamental dut|directive principle|ucc|citizenship|basic structure|amend/.test(t)) return { unit: '2. Rights, Duties, DPSP & Amendments', uo: 20, co: 30 };
    if (/parliament|speaker|anti-defection|privilege|cabinet|ministr|president|governor/.test(t)) return { unit: '3. Union & State Executive and Legislatures', uo: 30, co: 30 };
    if (/judic|writ|tribunal|dispute redressal|prison/.test(t)) return { unit: '4. Judiciary, Tribunals & Dispute Redressal', uo: 40, co: 30 };
    if (/federal|inter-state|panchayat|local|sixth schedule|fiscal|river water/.test(t)) return { unit: '5. Federalism, Inter-State & Local Government', uo: 50, co: 30 };
    if (/rpa|elect|simultaneous|body|commission|cag/.test(t)) return { unit: '6. Elections & Constitutional/Statutory Bodies', uo: 60, co: 30 };
    return { unit: unit || '7. Comparative & Advanced Topics', uo: 70, co: 50 };
  }

  if (subject === 'International Relations') {
    if (/pakistan|china|sri lanka|bangladesh|nepal|bhutan|maldives|afghanistan|myanmar/.test(t) || u.includes('neigh')) {
      return { unit: '1. India & Its Neighbourhood', uo: 10, co: 30 };
    }
    if (/united states|russia|japan|europe|france|uk|united kingdom|canada|australia|asean|iran|israel|central asia|africa|latin|pacific|gulf|west asia/.test(t) || u.includes('major')) {
      return { unit: '2. Major Powers & Extended Neighbourhood', uo: 20, co: 30 };
    }
    return { unit: '3. Regional Groupings, Institutions & Diaspora', uo: 30, co: 30 };
  }

  // Default unit order for everything else
  const cleanUnit = unit || `${subject} Core`;
  return { unit: cleanUnit, uo: 20, co: 50 };
}

function seedMediaForKnownLegacy(title, subject) {
  const t = String(title || '').toLowerCase();
  if (subject === 'Polity and Constitution' && t === 'preamble') {
    return {
      title: 'Original Illuminated Preamble — Constitution of India',
      body: 'Calligraphed by Prem Behari Narain Raizada and illuminated by Beohar Rammanohar Sinha at Santiniketan (adopted 26 November 1949).',
      meta: {
        src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Constitution_of_India.jpg?width=800',
        credit: 'Wikimedia Commons · File:Constitution of India.jpg (Public Domain)',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Constitution_of_India.jpg',
        plate: 'Plate 2.1'
      }
    };
  }
  if (subject === 'Indian Art and Culture' && /temple styles/.test(t)) {
    return {
      title: 'Kandariya Mahadeva Temple, Khajuraho (Nagara Pinnacle)',
      body: 'Peak of Chandela-era Nagara architecture (c. 1030 CE, Madhya Pradesh) featuring clustered urushringas rising like Himalayan peaks above a raised jagati platform.',
      meta: {
        src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Kandariya_mahadeva_temple.jpg?width=900',
        credit: 'Wikimedia Commons · File:Kandariya mahadeva temple.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kandariya_mahadeva_temple.jpg',
        plate: 'Plate 1.8'
      }
    };
  }
  if (subject === 'Indian Art and Culture' && /indo-islamic/.test(t)) {
    return {
      title: 'Taj Mahal, Agra — Synthesis of Persian & Indian Forms',
      body: 'Charbagh garden symmetry, pietra dura inlay, double dome, and Makrana white marble blending Timurid geometry with Rajasthani chhatris.',
      meta: {
        src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Taj_Mahal.jpg?width=900',
        credit: 'Wikimedia Commons · File:Taj Mahal.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Taj_Mahal.jpg',
        plate: 'Plate 1.9'
      }
    };
  }
  if (subject === 'Modern Indian History' && /gandhian mass/.test(t)) {
    return {
      title: 'Mahatma Gandhi Picking Salt at Dandi (5 April 1930)',
      body: 'Culmination of the 240-mile Salt March from Sabarmati Ashram to Dandi — launching the nationwide Civil Disobedience Movement.',
      meta: {
        src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Gandhi_at_Dandi_5_April_1930.jpg?width=900',
        credit: 'Wikimedia Commons · File:Gandhi at Dandi 5 April 1930.jpg (Public Domain)',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gandhi_at_Dandi_5_April_1930.jpg',
        plate: 'Plate 1.10'
      }
    };
  }
  return null;
}

export function runSeed({ force = false } = {}) {
  const db = getDb();
  const existingExams = db.prepare('SELECT COUNT(*) as c FROM exams').get().c;
  if (existingExams > 0 && !force) {
    return { skipped: true, chapters: db.prepare('SELECT COUNT(*) as c FROM chapters').get().c };
  }

  console.log('[Toppercompass] Seeding SQLite database…');
  const now = Date.now();

  db.exec('BEGIN TRANSACTION');
  try {
    // 1. Seed Exams
    const insertExam = db.prepare(`
      INSERT OR REPLACE INTO exams (id, slug, title, subtitle, target_date, badge, order_index, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertExam.run('upsc-cse', 'upsc-cse', 'UPSC CSE', 'Civil Services Examination — Prelims, Mains GS I–IV, Essay, Sociology Optional & Qualifying Languages', '2027-05-23', 'Primary', 1);
    insertExam.run('mppsc-sse', 'mppsc-sse', 'MPPSC SSE', 'Madhya Pradesh State Services — GS I–IV, MP Special, General Hindi & Essay', '2027-04-18', 'State PSC', 2);
    insertExam.run('rrb-sm', 'rrb-sm', 'RRB Station Master', 'NTPC Graduate Level — General Awareness, Mathematics, Reasoning & Railway-Specific GK', '2027-02-15', 'Track 3', 3);

    // 2. Seed Papers
    const insertPaper = db.prepare(`
      INSERT OR REPLACE INTO papers (id, exam_id, code, title, description, order_index)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    PAPER_ORDER.forEach(([code, title, desc], idx) => {
      insertPaper.run(`upsc:${code}`, 'upsc-cse', code, title, desc, (idx + 1) * 10);
    });
    MPPSC_PAPERS.forEach(([code, title, desc], idx) => {
      insertPaper.run(`mppsc:${code}`, 'mppsc-sse', code, title, desc, (idx + 1) * 10);
    });
    const rrbPapers = [
      ['General Awareness', 'General Awareness', 'Current events, General Science & Social Studies'],
      ['Mathematics', 'Mathematics', 'Arithmetic, Number Systems, Geometry, Trig & DI'],
      ['General Intelligence & Reasoning', 'General Intelligence & Reasoning', 'Verbal, Analytical, Puzzles & Non-Verbal Reasoning'],
      ['Railway-Specific GK', 'Railway-Specific GK', 'Zones, Safety, Kavach, DFC & Station Master Role']
    ];
    rrbPapers.forEach(([code, title, desc], idx) => {
      insertPaper.run(`rrb:${code}`, 'rrb-sm', code, title, desc, (idx + 1) * 10);
    });

    // Clear content tables when force re-seeding
    if (force) {
      db.exec('DELETE FROM content_blocks; DELETE FROM chapters; DELETE FROM syllabus_items; DELETE FROM books; DELETE FROM pyq_prelims; DELETE FROM pyq_mains; DELETE FROM model_answers; DELETE FROM atlas_maps;');
    }

    const insertChapter = db.prepare(`
      INSERT OR REPLACE INTO chapters
        (id, exam_id, paper_id, paper_title, subject, unit, slug, title, subtitle, legacy_id, source_file, era_tag, order_index, subject_order, unit_order, is_stub, is_foundation, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertBlock = db.prepare(`
      INSERT OR REPLACE INTO content_blocks (id, chapter_id, block_type, title, body, meta_json, order_index, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const legacyToChapterId = new Map();

    // 3. Seed NEW UPSC Foundation Chapters FIRST
    for (const ch of UPSC_FOUNDATION_CHAPTERS) {
      insertChapter.run(
        ch.id, 'upsc-cse', `upsc:${ch.paperCode}`, ch.paperTitle,
        ch.subject, ch.unit, slugify(ch.title), ch.title, ch.subtitle || '',
        null, 'foundation', ch.eraTag || '', ch.orderIndex,
        ch.subjectOrder, ch.unitOrder, 0, 1, now
      );
      ch.blocks.forEach((b, bi) => {
        const bodyStr = typeof b.body === 'string' ? b.body : JSON.stringify(b.body);
        insertBlock.run(
          `${ch.id}:b:${bi}`, ch.id, b.block_type, b.title || '',
          bodyStr, JSON.stringify(b.meta || {}), bi, now
        );
      });
    }

    // 4. Migrate ALL 467 Markdown Notes from lms/content/ with HYBRID reordering
    const contentDir = path.join(ROOT, 'content');
    const files = walk(contentDir)
      .filter(f => path.dirname(f) !== contentDir)
      .sort((a, b) => path.basename(a).localeCompare(path.basename(b)));

    files.forEach((f, idx) => {
      const raw = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
      const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
      const meta = {};
      (m ? m[1] : '').split('\n').forEach(l => {
        const i = l.indexOf(':');
        if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
      });
      const body = m ? raw.slice(m[0].length) : raw;
      const paperCode = meta.paper || 'GS 1';
      const subject = meta.subject || 'Other';
      const title = meta.title || path.basename(f, '.md');
      const legacyId = meta.id || path.relative(ROOT, f);
      const hyb = classifyHybrid(paperCode, subject, meta.unit || '', title);
      const chId = `upsc:${slugify(paperCode)}:${slugify(subject)}:${path.basename(f, '.md')}`;
      legacyToChapterId.set(legacyId, chId);

      // Extract subtle subtitle from "**In short:** ..."
      const shortMatch = body.match(/\*\*(?:In short|संक्षेप में):\*\*\s*([^\n]+)/);
      const subtitle = shortMatch ? shortMatch[1].replace(/\*\*/g, '').replace(/\*/g, '').trim().slice(0, 180) : '';

      const subOrder = SUBJECT_ORDER[subject] || 99;
      insertChapter.run(
        chId, 'upsc-cse', `upsc:${paperCode}`, paperCode,
        subject, hyb.unit, slugify(title), title, subtitle,
        legacyId, path.relative(ROOT, f), '', hyb.co * 1000 + idx,
        subOrder, hyb.uo, 0, 0, now
      );

      let bIdx = 0;
      const extraMedia = seedMediaForKnownLegacy(title, subject);
      if (extraMedia) {
        insertBlock.run(
          `${chId}:b:img`, chId, 'image', extraMedia.title,
          extraMedia.body, JSON.stringify(extraMedia.meta), bIdx++, now
        );
      }

      insertBlock.run(`${chId}:b:main`, chId, 'markdown', 'Chapter Content', body, '{}', bIdx++, now);
    });

    // 4b. Seed MPPSC SSE Track Chapters
    for (const ch of MPPSC_CHAPTERS) {
      insertChapter.run(
        ch.id, 'mppsc-sse', `mppsc:${ch.paperCode}`, ch.paperCode,
        ch.subject, ch.unit, slugify(ch.title), ch.title, ch.subtitle || '',
        null, 'mppsc', ch.eraTag || '', ch.orderIndex,
        ch.subjectOrder, ch.unitOrder, 0, 1, now
      );
      ch.blocks.forEach((b, bi) => {
        const bodyStr = typeof b.body === 'string' ? b.body : JSON.stringify(b.body);
        insertBlock.run(`${ch.id}:b:${bi}`, ch.id, b.block_type, b.title || '', bodyStr, JSON.stringify(b.meta || {}), bi, now);
      });
    }

    // 5. Seed Complete RRB Station Master Syllabus Skeleton
    RRB_SKELETON_CHAPTERS.forEach(([paperCode, unit, title, subtitle], idx) => {
      const chId = `rrb:${slugify(paperCode)}:${String(idx + 1).padStart(2, '0')}`;
      const pOrder = rrbPapers.findIndex(x => x[0] === paperCode) * 10 + 10;
      insertChapter.run(
        chId, 'rrb-sm', `rrb:${paperCode}`, paperCode,
        paperCode, unit, slugify(title), title, subtitle,
        null, 'skeleton', 'RRB NTPC / SM', (idx + 1) * 10,
        pOrder, 10, 1, 1, now
      );
      insertBlock.run(
        `${chId}:b:0`, chId, 'takeaways', 'Syllabus Scope & High-Yield Focus',
        JSON.stringify([
          subtitle,
          'Exam Weightage: High-priority module for RRB NTPC Graduate / Station Master CBT-1 & CBT-2.',
          'Use the Edit Chapter button (Admin or Learner mode) or the upcoming DeepSeek AI Auto-Filler to populate full formula sheets, solved examples, and quizzes.'
        ]), '{}', 0, now
      );
      insertBlock.run(
        `${chId}:b:1`, chId, 'markdown', 'Study Notes (Ready to Populate)',
        `### Overview: ${title}\n\nThis chapter is pre-structured in your **RRB Station Master** syllabus skeleton. Click **Edit Chapter** above to write notes directly, paste coaching summaries, or attach practice problems.\n\n- **Core Area:** ${unit}\n- **Focus:** ${subtitle}\n- **Recommended Strategy:** Build a crisp 1-page formula/fact sheet and solve 30 timed previous-year RRB questions.`,
        '{}', 1, now
      );
    });

    // 6. Seed Syllabus Checklist, Books, PYQs, Model Answers, Maps from data-bank/
    const syl = readJson(path.join(ROOT, 'data-bank', 'syllabus.json'), []);
    const insSyl = db.prepare('INSERT OR REPLACE INTO syllabus_items (id, exam_id, heading, text, order_index) VALUES (?, ?, ?, ?, ?)');
    let sOrd = 0;
    for (const [heading, lines] of syl) {
      lines.forEach((line, j) => {
        insSyl.run(`upsc:${heading}:${j}`, 'upsc-cse', heading, line, sOrd++);
      });
    }
    // Add RRB syllabus checklist lines too
    RRB_SKELETON_CHAPTERS.forEach(([paperCode, unit, title], j) => {
      insSyl.run(`rrb:${paperCode}:${j}`, 'rrb-sm', `RRB · ${paperCode}`, `${unit} — ${title}`, j);
    });

    const books = readJson(path.join(ROOT, 'data-bank', 'books.json'), []);
    const insBook = db.prepare('INSERT OR REPLACE INTO books (id, exam_id, group_name, title, order_index) VALUES (?, ?, ?, ?, ?)');
    let bOrd = 0;
    for (const [group, listStr] of books) {
      listStr.split('|').filter(Boolean).forEach(title => {
        insBook.run(`upsc:${slugify(title)}`, 'upsc-cse', group, title, bOrd++);
      });
    }
    for (const [group, listStr] of MPPSC_BOOKS) {
      listStr.split('|').filter(Boolean).forEach(title => {
        insBook.run(`mppsc:${slugify(title)}`, 'mppsc-sse', group, title, bOrd++);
      });
    }

    const prelims = readJson(path.join(ROOT, 'data-bank', 'prelims.json'), []);
    const insPre = db.prepare('INSERT INTO pyq_prelims (exam_id, year_label, q_number, question, options_json, answer_idx, explanation, subject) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (const q of prelims) {
      insPre.run('upsc-cse', String(q[0]), Number(q[1]) || 0, String(q[2] || ''), JSON.stringify(q[3] || []), typeof q[4] === 'number' ? q[4] : -1, String(q[5] || ''), String(q[6] || ''));
    }

    const mains = readJson(path.join(ROOT, 'data-bank', 'mains.json'), []);
    const insMain = db.prepare('INSERT INTO pyq_mains (exam_id, paper, year_label, marks, question, topic, subject) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const q of mains) {
      insMain.run('upsc-cse', String(q[0] || ''), String(q[1] || ''), Number(q[2]) || 10, String(q[3] || ''), String(q[4] || ''), String(q[5] || ''));
    }

    const answers = readJson(path.join(ROOT, 'data-bank', 'answers.json'), []);
    const insAns = db.prepare('INSERT OR REPLACE INTO model_answers (prefix, intro, body, conclusion, diagram_flow) VALUES (?, ?, ?, ?, ?)');
    for (const a of answers) {
      insAns.run(String(a[0]), String(a[1] || ''), String(a[2] || ''), String(a[3] || ''), String(a[4] || ''));
    }

    const maps = readJson(path.join(ROOT, 'data-bank', 'maps.json'), []);
    const insMap = db.prepare('INSERT OR REPLACE INTO atlas_maps (id, exam_id, title, category, svg_html, order_index) VALUES (?, ?, ?, ?, ?, ?)');
    maps.forEach((svgHtml, i) => {
      const cap = String(svgHtml).match(/<figcaption>([\s\S]*?)<\/figcaption>/i) || String(svgHtml).match(/aria-label="([^"]+)"/i);
      const title = cap ? cap[1].replace(/<[^>]+>/g, '').trim().slice(0, 60) : `Atlas Map ${i + 1}`;
      insMap.run(`map:${i + 1}`, 'upsc-cse', title, 'Geography & IR', svgHtml, i);
    });

    // 7. Seed Passwordless Local Profiles & Migrate Existing data/progress-raja.json
    const insProf = db.prepare(`
      INSERT OR IGNORE INTO profiles (id, name, role, avatar_color, daily_goal_min, exam_id, target_date, xp, prefs_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const defaultPrefs = JSON.stringify({ theme: 'ivory', font: 'serif', fontSize: 16, width: 'normal', highlight: true });
    insProf.run('learner-raja', 'Raja', 'learner', '#0B2545', 120, 'upsc-cse', '2027-05-23', 125, defaultPrefs, now);
    insProf.run('admin-default', 'Curriculum Admin', 'admin', '#C2610C', 90, 'upsc-cse', '2027-05-23', 0, defaultPrefs, now);

    // Import legacy progress-raja.json if present
    const legacyProgFile = path.join(DATA_DIR, 'progress-raja.json');
    if (fs.existsSync(legacyProgFile)) {
      const lp = readJson(legacyProgFile, {});
      const insNote = db.prepare(`
        INSERT OR IGNORE INTO user_notes (profile_id, chapter_id, note_text, is_completed, completed_at, confidence, is_verified, time_spent_sec, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const allIds = new Set([
        ...Object.keys(lp.done || {}),
        ...Object.keys(lp.notes || {}),
        ...Object.keys(lp.time || {}),
        ...Object.keys(lp.ver || {})
      ]);
      for (const oldId of allIds) {
        const mapped = legacyToChapterId.get(oldId);
        if (!mapped) continue;
        insNote.run(
          'learner-raja',
          mapped,
          String(lp.notes?.[oldId] || ''),
          lp.done?.[oldId] ? 1 : 0,
          Number(lp.done?.[oldId] || 0),
          'med',
          lp.ver?.[oldId] ? 1 : 0,
          Number(lp.time?.[oldId] || 0),
          now
        );
      }
      const insDay = db.prepare('INSERT OR REPLACE INTO study_days (profile_id, exam_id, day_key, active_sec) VALUES (?, ?, ?, ?)');
      for (const [dk, sec] of Object.entries(lp.day || {})) {
        insDay.run('learner-raja', 'upsc-cse', dk, Number(sec) || 0);
      }
      const insAct = db.prepare('INSERT INTO activity_log (profile_id, event_type, label, day_key, seconds, created_at) VALUES (?, ?, ?, ?, ?, ?)');
      for (const ev of (lp.log || []).slice(-100)) {
        const dKey = new Date(ev.t || now).toLocaleDateString('en-CA');
        insAct.run('learner-raja', String(ev.type || 'Event'), String(ev.label || ''), dKey, 0, Number(ev.t || now));
      }
      const insHist = db.prepare('INSERT INTO test_analytics (profile_id, test_key, test_name, kind, correct_count, wrong_count, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      for (const h of lp.hist || []) {
        insHist.run('learner-raja', h.name || String(h.y || ''), h.name || String(h.y || ''), 'prelims', Number(h.c || 0), Number(h.w || 0), Number(h.s || 0), now);
      }
    }

    // 8. Default Settings (including OpenRouter DeepSeek readiness config)
    const insSet = db.prepare('INSERT OR IGNORE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)');
    insSet.run('ai_config', JSON.stringify({
      provider: 'openrouter',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: '',
      model: 'deepseek/deepseek-chat',
      reasoningModel: 'deepseek/deepseek-r1',
      temperature: 0.35
    }), now);
    insSet.run('active_profile_id', JSON.stringify('learner-raja'), now);
    insSet.run('plan_markdown', JSON.stringify(fs.existsSync(path.join(contentDir, 'plan.md')) ? fs.readFileSync(path.join(contentDir, 'plan.md'), 'utf8') : ''), now);
    insSet.run('resources_text', JSON.stringify(fs.existsSync(path.join(contentDir, 'resources.txt')) ? fs.readFileSync(path.join(contentDir, 'resources.txt'), 'utf8') : ''), now);

    db.exec('COMMIT');
    const summary = {
      exams: db.prepare('SELECT COUNT(*) as c FROM exams').get().c,
      papers: db.prepare('SELECT COUNT(*) as c FROM papers').get().c,
      chapters: db.prepare('SELECT COUNT(*) as c FROM chapters').get().c,
      blocks: db.prepare('SELECT COUNT(*) as c FROM content_blocks').get().c,
      prelims: db.prepare('SELECT COUNT(*) as c FROM pyq_prelims').get().c,
      mains: db.prepare('SELECT COUNT(*) as c FROM pyq_mains').get().c,
      modelAnswers: db.prepare('SELECT COUNT(*) as c FROM model_answers').get().c
    };
    console.log('[Toppercompass] SQLite seed complete:', summary);
    return summary;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runSeed({ force: process.argv.includes('--force') });
}
