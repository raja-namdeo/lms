import React, { useMemo, useState } from 'react';
import {
  ArrowDown, ArrowUp, Award, BarChart3, Bookmark, BookOpen, Bot, CheckSquare, Compass,
  Download, Flame, Globe2, Plus, Save, Settings, ShieldCheck, Sparkles, Trash2
} from 'lucide-react';
import type {
  AIConfig, AtlasMap, BookItem, ChapterMeta, Exam, Paper, Profile, ProfileState, SyllabusItem
} from '../types';
import { api } from '../services/api';
import { draftMissingChapter, generatePYQs, RECOMMENDED_MODELS } from '../services/aiService';
import { InteractiveIndiaMap, MarkdownProse } from '../components/PedagogicalBlocks';
import { downloadTextFile } from '../components/MarkdownExporter';

/* ============================================================
   VECTOR SVG BAR CHART (Prints razor-sharp in PDF!)
   ============================================================ */
function SvgBarChart({ title, data, unit = '' }: { title: string; data: Array<[string, number]>; unit?: string }) {
  const max = Math.max(1, ...data.map(d => d[1]));
  return (
    <div className="tc-avoid-break">
      <h3 className="text-xs font-extrabold uppercase tracking-wider tc-muted mb-3">{title}</h3>
      <div className="space-y-2">
        {data.map(([label, val]) => (
          <div key={label} className="grid grid-cols-[120px_1fr_48px] gap-2.5 items-center text-xs">
            <span className="truncate tc-soft font-medium" title={label}>{label}</span>
            <svg viewBox="0 0 300 14" className="w-full h-3.5" preserveAspectRatio="none">
              <rect width="300" height="14" rx="7" fill="#e2e8f0" />
              <rect width={(val / max) * 300} height="14" rx="7" fill="#0b2545" />
            </svg>
            <span className="text-right font-bold tc-ink tabular-nums">{val}{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   ANALYTICS VIEW
   ============================================================ */
export function AnalyticsView({ chapters, state, profile }: { chapters: ChapterMeta[]; state: ProfileState; profile: Profile }) {
  const days = [...Array(14)].map((_, i): [string, number] => {
    const dk = new Date(Date.now() - (13 - i) * 864e5).toLocaleDateString('en-CA');
    return [dk.slice(5), Math.round((state.studyDays[dk] || 0) / 60)];
  });

  const subjects = [...new Set(chapters.map(c => c.subject))].slice(0, 10);
  const subProgress: Array<[string, number]> = subjects.map(s => {
    const list = chapters.filter(c => c.subject === s);
    const done = list.filter(c => state.userNotes[c.id]?.is_completed).length;
    return [s, list.length ? Math.round((done / list.length) * 100) : 0];
  });

  const totalSec = Object.values(state.studyDays || {}).reduce((a, b) => a + b, 0);
  const totalHrs = Math.floor(totalSec / 3600);
  const doneCount = chapters.filter(c => state.userNotes[c.id]?.is_completed).length;
  let streak = 0;
  while (state.studyDays[new Date(Date.now() - streak * 864e5).toLocaleDateString('en-CA')]) streak++;

  const completedSubjects = subjects.filter(s => {
    const list = chapters.filter(c => c.subject === s);
    return list.length > 0 && list.every(c => state.userNotes[c.id]?.is_completed);
  }).length;

  const badges = [
    { label: 'First Step', sub: '1 chapter done', kind: 'Course', earned: doneCount >= 1 },
    { label: 'Momentum Builder', sub: '10 chapters done', kind: 'Course', earned: doneCount >= 10 },
    { label: 'Subject Master', sub: 'Finish 1 full subject', kind: 'Course', earned: completedSubjects >= 1 },
    { label: 'PYQ Challenger', sub: 'Submit 1 mock test', kind: 'Course', earned: state.tests.length >= 1 },
    { label: '3-Day Streak', sub: '3 consecutive days', kind: 'Time', earned: streak >= 3 },
    { label: '7-Day Discipline', sub: '7 consecutive days', kind: 'Time', earned: streak >= 7 },
    { label: 'Deep Focus (5h)', sub: '5+ hours in this exam', kind: 'Time', earned: totalHrs >= 5 },
    { label: 'Ranker Hours (25h)', sub: '25+ hours in this exam', kind: 'Time', earned: totalHrs >= 25 }
  ];

  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#c96a08]" />
            <h1 className="font-serif text-2xl font-bold tc-ink">Study Analytics &amp; Insights</h1>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full tc-surface-alt border tc-border tc-soft">
            {totalHrs}h {(Math.floor(totalSec / 60) % 60)}m · {streak}d streak · {doneCount}/{chapters.length} done
          </span>
        </div>
        <SvgBarChart title={`Active Study Minutes (Last 14 Days · Goal ${profile.daily_goal_min}m)`} data={days} unit="m" />
        <SvgBarChart title="Subject Completion (%)" data={subProgress} unit="%" />
      </section>

      {/* Digital Awards & Badges */}
      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif font-bold text-lg tc-ink flex items-center gap-2">
            <Award className="w-5 h-5 text-[#c96a08]" /> Digital Awards &amp; Badges
          </h2>
          <span className="text-xs font-bold text-[#0b2545] dark:text-amber-300">
            {badges.filter(b => b.earned).length} / {badges.length} unlocked
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {badges.map(b => (
            <div
              key={b.label}
              className={`p-3 rounded-xl border text-center transition ${
                b.earned
                  ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-400 shadow-sm'
                  : 'tc-surface-alt tc-border opacity-55 grayscale'
              }`}
            >
              <div className={`w-9 h-9 mx-auto rounded-full flex items-center justify-center mb-2 ${
                b.earned ? 'bg-[#0b2545] text-amber-300' : 'bg-slate-200 dark:bg-slate-700 tc-muted'
              }`}>
                {b.kind === 'Time' ? <Flame className="w-4 h-4" /> : <Award className="w-4 h-4" />}
              </div>
              <div className="text-xs font-bold tc-ink">{b.label}</div>
              <div className="text-[10px] tc-muted mt-0.5">{b.sub}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="tc-surface rounded-2xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-lg tc-ink mb-3">Submitted Test History ({state.tests.length})</h2>
        {state.tests.length === 0 ? (
          <p className="text-sm tc-muted">No mock tests recorded yet. Launch a Prelims drill from Tests &amp; PYQs.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#0b2545] text-white">
                  <th className="p-2.5 text-left">Test</th>
                  <th className="p-2.5 text-right">Right</th>
                  <th className="p-2.5 text-right">Wrong</th>
                  <th className="p-2.5 text-right">Score</th>
                </tr>
              </thead>
              <tbody>
                {state.tests.slice(0, 15).map(t => (
                  <tr key={t.id} className="border-b tc-border">
                    <td className="p-2.5 font-semibold tc-ink">{t.test_name}</td>
                    <td className="p-2.5 text-right text-emerald-700 font-bold">{t.correct_count}</td>
                    <td className="p-2.5 text-right text-red-600 font-bold">{t.wrong_count}</td>
                    <td className="p-2.5 text-right font-bold tc-ink">{t.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/* ============================================================
   BOOKMARKS & MARGIN NOTES
   ============================================================ */
export function BookmarksView({
  chapters, state, onSelectChapter
}: { chapters: ChapterMeta[]; state: ProfileState; onSelectChapter: (id: string) => void }) {
  const saved = chapters.filter(c => state.bookmarks[c.id]);
  const noted = chapters.filter(c => state.userNotes[c.id]?.note_text?.trim());

  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-6 shadow-sm">
        <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2 mb-4">
          <Bookmark className="w-6 h-6 text-[#c96a08]" /> Saved Bookmarks ({saved.length})
        </h1>
        {saved.length === 0 ? (
          <p className="text-sm tc-muted">Click <strong>Save</strong> inside any chapter to pin it here.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {saved.map(c => (
              <button key={c.id} type="button" onClick={() => onSelectChapter(c.id)} className="p-3.5 rounded-xl border tc-border tc-surface-alt hover:border-[#0b2545] text-left">
                <div className="text-[10px] font-bold uppercase text-[#c96a08]">{c.paper_title} · {c.subject}</div>
                <div className="font-serif font-bold text-sm tc-ink mt-0.5">{c.title}</div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="tc-surface rounded-2xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-lg tc-ink mb-3">Personal Margin Notes ({noted.length})</h2>
        {noted.length === 0 ? (
          <p className="text-sm tc-muted">Open <strong>Margin Notes</strong> inside any chapter to add private highlights.</p>
        ) : (
          <div className="space-y-3">
            {noted.map(c => (
              <div key={c.id} className="p-4 rounded-xl border tc-border tc-surface-alt">
                <button type="button" onClick={() => onSelectChapter(c.id)} className="font-serif font-bold text-sm text-[#0b2545] dark:text-amber-300 hover:underline">
                  {c.title}
                </button>
                <p className="text-xs tc-soft whitespace-pre-wrap mt-1.5">{state.userNotes[c.id].note_text}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ============================================================
   SYLLABUS TRACKER
   ============================================================ */
export function SyllabusView({
  items, ticks, onToggle
}: { items: SyllabusItem[]; ticks: Record<string, boolean>; onToggle: (id: string, checked: boolean) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, SyllabusItem[]>();
    for (const it of items) {
      if (!m.has(it.heading)) m.set(it.heading, []);
      m.get(it.heading)!.push(it);
    }
    return [...m.entries()];
  }, [items]);

  const done = items.filter(x => ticks[x.id]).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  return (
    <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-4 mb-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
          <CheckSquare className="w-6 h-6 text-[#c96a08]" /> Official Syllabus Tracker
        </h1>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#0b2545] text-white">{done}/{items.length} ({pct}%)</span>
      </div>
      <div className="space-y-3">
        {groups.map(([head, list]) => {
          const hd = list.filter(x => ticks[x.id]).length;
          return (
            <details key={head} className="rounded-xl border tc-border tc-surface-alt overflow-hidden">
              <summary className="px-4 py-3 cursor-pointer font-bold text-sm tc-ink flex justify-between items-center">
                <span>{head}</span>
                <span className="text-xs tc-muted">{hd}/{list.length}</span>
              </summary>
              <div className="divide-y tc-border border-t tc-border tc-surface">
                {list.map(it => (
                  <label key={it.id} className="flex items-start gap-3 px-4 py-2.5 text-xs sm:text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <input type="checkbox" checked={!!ticks[it.id]} onChange={e => onToggle(it.id, e.target.checked)} className="mt-1 shrink-0" />
                    <span className={ticks[it.id] ? 'line-through tc-muted' : 'tc-soft'}>{it.text}</span>
                  </label>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}

/* ============================================================
   BOOKS TRACKER
   ============================================================ */
export function BooksView({
  books, ticks, onToggle
}: { books: BookItem[]; ticks: Record<string, boolean>; onToggle: (bookId: string, stage: string, checked: boolean) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, BookItem[]>();
    for (const b of books) {
      if (!m.has(b.group_name)) m.set(b.group_name, []);
      m.get(b.group_name)!.push(b);
    }
    return [...m.entries()];
  }, [books]);

  return (
    <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-5 mb-12">
      <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
        <BookOpen className="w-6 h-6 text-[#c96a08]" /> Standard Book Tracker
      </h1>
      {groups.length === 0 ? (
        <p className="text-sm tc-muted">No standard books assigned for this exam track yet.</p>
      ) : (
        groups.map(([g, list]) => (
          <div key={g} className="space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-amber-400 border-b tc-border pb-1.5">{g}</h2>
            {list.map(b => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2 border-b tc-border text-sm">
                <span className="font-medium tc-ink">{b.title}</span>
                <div className="flex gap-1.5">
                  {['R1', 'R2', 'R3', 'Rev'].map(stage => {
                    const on = !!ticks[`${b.id}:${stage}`];
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => onToggle(b.id, stage, !on)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition ${
                          on ? 'bg-emerald-700 border-emerald-700 text-white' : 'tc-surface-alt tc-border tc-muted'
                        }`}
                      >
                        {stage}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </section>
  );
}

/* ============================================================
   ATLAS & INTERACTIVE MAPS
   ============================================================ */
export function MapsAtlasView({ maps }: { maps: AtlasMap[] }) {
  const [idx, setIdx] = useState(-1); // -1 = Interactive Archaeological Sites Map
  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-4">
        <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
          <Globe2 className="w-6 h-6 text-[#c96a08]" /> Atlas &amp; Interactive Maps
        </h1>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setIdx(-1)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${idx === -1 ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border tc-soft'}`}
          >
            Ancient Indian Sites (Interactive)
          </button>
          {maps.map((m, i) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${idx === i ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border tc-soft'}`}
            >
              {m.title.slice(0, 30)}
            </button>
          ))}
        </div>

        {idx === -1 ? (
          <InteractiveIndiaMap
            block={{
              id: 'atlas-ancient',
              chapter_id: '',
              block_type: 'map',
              title: 'Interactive Archaeological & Heritage Sites of India',
              body: 'Click any marker to inspect era & Prelims facts. Prints as a crisp vector SVG in Booklet PDF export.',
              meta: {},
              order_index: 0
            }}
          />
        ) : maps[idx] ? (
          <div className="bg-white border tc-border rounded-xl p-4 overflow-x-auto" dangerouslySetInnerHTML={{ __html: maps[idx].svg_html }} />
        ) : null}
      </section>
    </div>
  );
}

/* ============================================================
   STUDY PLAN
   ============================================================ */
export function PlanView({ planMarkdown, resourcesText, onSavePlan }: { planMarkdown: string; resourcesText: string; onSavePlan: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(planMarkdown);
  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
            <Compass className="w-6 h-6 text-[#c96a08]" /> Study Plan &amp; Strategy
          </h1>
          <button type="button" onClick={() => setEditing(e => !e)} className="px-3 py-1.5 rounded-lg border tc-border text-xs font-semibold">
            {editing ? 'Cancel' : 'Edit Plan'}
          </button>
        </div>
        {editing ? (
          <div className="space-y-2">
            <textarea rows={10} value={draft} onChange={e => setDraft(e.target.value)} className="w-full p-3 font-mono text-xs rounded-xl border tc-border tc-surface tc-ink" />
            <button type="button" onClick={() => { onSavePlan(draft); setEditing(false); }} className="px-4 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-bold">
              Save Plan to SQLite
            </button>
          </div>
        ) : (
          <MarkdownProse text={planMarkdown} />
        )}
      </section>
      <section className="tc-surface rounded-2xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-lg tc-ink mb-3">Core Resource List</h2>
        <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
          {resourcesText.trim().split('\n').filter(Boolean).map(l => {
            const [k, v] = l.split(':');
            return (
              <div key={l} className="p-3 rounded-xl border tc-border tc-surface-alt">
                <div className="font-bold tc-ink">{k}</div>
                <div className="tc-muted mt-0.5">{v}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ============================================================
   AI ASSISTANT SETTINGS (OpenRouter + DeepSeek Ready)
   ============================================================ */
export function AISettingsView({ aiConfig, onSave }: { aiConfig: AIConfig; onSave: (cfg: AIConfig) => Promise<void> }) {
  const [cfg, setCfg] = useState<AIConfig>({
    provider: 'openrouter',
    endpoint: aiConfig?.endpoint || 'https://openrouter.ai/api/v1/chat/completions',
    apiKey: aiConfig?.apiKey || '',
    model: aiConfig?.model || 'deepseek/deepseek-chat',
    reasoningModel: aiConfig?.reasoningModel || 'deepseek/deepseek-r1',
    temperature: aiConfig?.temperature ?? 0.35
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [stubOut, setStubOut] = useState('');
  const [topic, setTopic] = useState('Indus Valley Civilization');

  const save = async () => {
    await onSave(cfg);
    setSavedMsg('Saved securely to local SQLite settings.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Bot className="w-6 h-6 text-[#c96a08]" />
          <div>
            <h1 className="font-serif text-2xl font-bold tc-ink">AI Assistant — OpenRouter + DeepSeek</h1>
            <p className="text-xs tc-muted">Modular <code className="font-mono">src/services/aiService.ts</code> bridged through your local Node server.</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <label className="block sm:col-span-2">
            <span className="text-[11px] font-bold uppercase tc-muted">OpenRouter API Key</span>
            <input
              type="password"
              value={cfg.apiKey}
              onChange={e => setCfg(c => ({ ...c, apiKey: e.target.value }))}
              placeholder="sk-or-v1-…"
              className="mt-1 w-full px-3 py-2 text-sm font-mono rounded-lg border tc-border tc-surface tc-ink"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold uppercase tc-muted">Primary Model (Summaries &amp; Drafting)</span>
            <select value={cfg.model} onChange={e => setCfg(c => ({ ...c, model: e.target.value }))} className="mt-1 w-full px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink">
              {RECOMMENDED_MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-bold uppercase tc-muted">Reasoning Model (PYQs &amp; Deep Analysis)</span>
            <select value={cfg.reasoningModel} onChange={e => setCfg(c => ({ ...c, reasoningModel: e.target.value }))} className="mt-1 w-full px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink">
              {RECOMMENDED_MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="button" onClick={save} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b2545] text-white text-xs font-bold">
            <Save className="w-3.5 h-3.5" /> Save AI Configuration
          </button>
          {savedMsg && <span className="text-xs font-semibold text-emerald-700">{savedMsg}</span>}
        </div>
      </section>

      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold tc-ink">
          <Sparkles className="w-4 h-4 text-[#c96a08]" /> Mains Thinking Evaluator (Outline Grader)
        </div>
        <input value={topic} onChange={e => setTopic(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink" placeholder="Enter Mains question…" />
        <textarea id="tc-mains-outline" rows={4} className="w-full p-3 text-xs rounded-lg border tc-border tc-surface tc-ink" placeholder="Write your quick outline: Intro (2 lines) · Body points · Conclusion…" />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const el = document.getElementById('tc-mains-outline') as HTMLTextAreaElement | null;
              const res = await api.aiEvaluateMains(topic, el?.value || '', 'UPSC CSE');
              setStubOut(`[${res.provider}]\n\n${res.evaluation}`);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-[#0b2545] text-white text-xs font-bold"
          >
            Evaluate Outline &amp; Score
          </button>
          <button type="button" onClick={async () => setStubOut(await generatePYQs(topic, 'UPSC CSE', 'prelims', cfg))} className="px-3 py-1.5 rounded-lg border tc-border tc-surface-alt text-xs font-semibold">
            Generate PYQs
          </button>
          <button type="button" onClick={async () => setStubOut(await draftMissingChapter(topic, 'MPPSC / UPSC', 'Core Module', cfg))} className="px-3 py-1.5 rounded-lg border tc-border tc-surface-alt text-xs font-semibold">
            Draft Missing Note
          </button>
        </div>
        {stubOut && <pre className="p-3 rounded-xl tc-surface-alt border tc-border text-xs whitespace-pre-wrap leading-relaxed tc-ink">{stubOut}</pre>}
      </section>
    </div>
  );
}

/* ============================================================
   ADMIN CURRICULUM MANAGER
   ============================================================ */
export function AdminCurriculumView({
  exam, papers, chapters, onRefresh, onSelectChapter
}: { exam: Exam; papers: Paper[]; chapters: ChapterMeta[]; onRefresh: () => Promise<void>; onSelectChapter: (id: string) => void }) {
  const [tab, setTab] = useState<'curriculum' | 'users' | 'analytics' | 'goals'>('curriculum');
  const [devGoals, setDevGoals] = useState<Array<{ id: string; title: string; area: string; done: boolean }>>(() => {
    try {
      const s = localStorage.getItem('tc_admin_dev_goals_v1');
      if (s) return JSON.parse(s);
    } catch {}
    return [
      { id: 'g1', title: 'Configure Google OAuth after custom domain setup', area: 'Auth', done: false },
      { id: 'g2', title: 'Add OpenRouter / Gemini API key in Vercel env', area: 'AI', done: false },
      { id: 'g3', title: 'Add more SVG diagrams for GS-2 & GS-3 chapters', area: 'Content', done: false },
      { id: 'g4', title: 'Verify A4 PDF booklet print across Safari & Chrome', area: 'PDF', done: true }
    ];
  });
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalArea, setNewGoalArea] = useState('Product');

  const saveGoals = (next: typeof devGoals) => {
    setDevGoals(next);
    try { localStorage.setItem('tc_admin_dev_goals_v1', JSON.stringify(next)); } catch {}
  };
  const [users, setUsers] = useState<Array<{
    id: string; name: string; role: 'admin' | 'learner'; avatar_color: string;
    daily_goal_min: number; exam_id: string; xp: number;
    completed_chapters: number; total_sec: number; tests_taken: number;
  }>>([]);
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<'learner' | 'admin'>('learner');
  const [userMsg, setUserMsg] = useState('');

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(chapters[0]?.subject || papers[0]?.code || 'General');
  const [unit, setUnit] = useState('1. Core Foundations');
  const [paperId, setPaperId] = useState(papers[0]?.id || '');

  const loadUsers = async () => {
    const res = await api.adminListUsers();
    setUsers(res.users);
  };

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    await api.createProfile({ name: newUserName.trim(), role: newUserRole, exam_id: exam.id });
    setNewUserName('');
    setUserMsg('User profile created.');
    await loadUsers();
  };

  const toggleUserRole = async (u: { id: string; role: 'admin' | 'learner' }) => {
    await api.updateProfile(u.id, { role: u.role === 'admin' ? 'learner' : 'admin' });
    await loadUsers();
  };

  const deleteUser = async (u: { id: string; name: string }) => {
    if (!confirm(`Delete profile "${u.name}" and its progress?`)) return;
    try {
      await api.adminDeleteUser(u.id);
      setUserMsg('');
      await loadUsers();
    } catch (e: any) {
      setUserMsg(e.message || 'Could not delete user.');
    }
  };

  const addChapter = async (e: React.FormEvent, body?: string) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await api.createChapter({ exam_id: exam.id, paper_id: paperId || papers[0]?.id, subject, unit, title: title.trim(), body });
    setTitle('');
    await onRefresh();
    onSelectChapter(res.chapter.id);
  };

  const generateWithAI = async () => {
    if (!title.trim()) return;
    const res = await api.aiGenerateArticle(title.trim(), exam.title, unit);
    const created = await api.createChapter({
      exam_id: exam.id, paper_id: paperId || papers[0]?.id, subject, unit, title: title.trim(), body: res.markdown
    });
    setTitle('');
    await onRefresh();
    onSelectChapter(created.chapter.id);
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const a = chapters[idx], b = chapters[idx + dir];
    if (!a || !b) return;
    await api.reorderChapters([
      { id: a.id, order_index: b.order_index },
      { id: b.id, order_index: a.order_index }
    ]);
    await onRefresh();
  };

  const remove = async (id: string, name: string) => {
    if (!confirm(`Delete chapter "${name}"?`)) return;
    await api.deleteChapter(id);
    await onRefresh();
  };

  const exportJson = async () => {
    const dump = await api.exportAllCurriculum();
    downloadTextFile(`toppercompass-curriculum-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(dump, null, 2), 'application/json');
  };

  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#c96a08]" /> Admin Console
            </h1>
            <p className="text-xs tc-muted">Manage curriculum &amp; beta tester accounts directly in SQLite.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex flex-wrap p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-xs font-bold gap-0.5">
              <button type="button" onClick={() => setTab('curriculum')} className={`px-3 py-1 rounded-md ${tab === 'curriculum' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
                Curriculum
              </button>
              <button type="button" onClick={() => { setTab('users'); loadUsers(); }} className={`px-3 py-1 rounded-md ${tab === 'users' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
                Users
              </button>
              <button type="button" onClick={() => { setTab('analytics'); loadUsers(); }} className={`px-3 py-1 rounded-md ${tab === 'analytics' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
                Analytics
              </button>
              <button type="button" onClick={() => setTab('goals')} className={`px-3 py-1 rounded-md ${tab === 'goals' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
                Dev Goals
              </button>
            </div>
            <button type="button" onClick={exportJson} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border tc-border text-xs font-bold">
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
          </div>
        </div>

        {tab === 'analytics' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Total Users', val: users.length || 1 },
                { label: 'Total Study Time', val: `${Math.round(users.reduce((a, u) => a + (u.total_sec || 0), 0) / 60)}m` },
                { label: 'Chapters Completed', val: users.reduce((a, u) => a + (u.completed_chapters || 0), 0) },
                { label: 'Tests Submitted', val: users.reduce((a, u) => a + (u.tests_taken || 0), 0) }
              ].map(k => (
                <div key={k.label} className="p-4 rounded-xl border tc-border tc-surface-alt">
                  <div className="text-[11px] font-bold uppercase tracking-wider tc-muted">{k.label}</div>
                  <div className="text-2xl font-extrabold tc-ink mt-1">{k.val}</div>
                </div>
              ))}
            </div>
            <div className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2.5">
              <div className="text-xs font-bold tc-ink">Engagement by Learner</div>
              {users.length === 0 ? (
                <div className="text-xs tc-muted">No user activity loaded yet.</div>
              ) : (
                users.map(u => {
                  const pct = chapters.length ? Math.min(100, Math.round((u.completed_chapters / chapters.length) * 100)) : 0;
                  return (
                    <div key={u.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold tc-ink">{u.name} <span className="tc-muted font-normal">({u.role})</span></span>
                        <span className="tc-muted">{u.completed_chapters}/{chapters.length} ch ({pct}%) · {Math.round(u.total_sec / 60)}m</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div className="h-full rounded-full bg-[#0b2545] dark:bg-amber-400" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : tab === 'goals' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2">
              <div className="flex items-center justify-between text-xs font-bold tc-ink">
                <span>Development Feel Goals Progress</span>
                <span>{devGoals.filter(g => g.done).length} / {devGoals.length} completed</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${devGoals.length ? Math.round((devGoals.filter(g => g.done).length / devGoals.length) * 100) : 0}%` }}
                />
              </div>
            </div>
            <form
              onSubmit={e => {
                e.preventDefault();
                if (!newGoalTitle.trim()) return;
                saveGoals([...devGoals, { id: String(Date.now()), title: newGoalTitle.trim(), area: newGoalArea, done: false }]);
                setNewGoalTitle('');
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                value={newGoalTitle}
                onChange={e => setNewGoalTitle(e.target.value)}
                placeholder="Add a development goal…"
                className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink"
              />
              <select value={newGoalArea} onChange={e => setNewGoalArea(e.target.value)} className="px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink">
                {['Product', 'UI/UX', 'AI', 'Content', 'PDF', 'Auth'].map(a => <option key={a} value={a}>{a}</option>)}
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-bold inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Goal
              </button>
            </form>
            <div className="space-y-2">
              {devGoals.map(g => (
                <div key={g.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border tc-border tc-surface-alt">
                  <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={g.done}
                      onChange={() => saveGoals(devGoals.map(x => x.id === g.id ? { ...x, done: !x.done } : x))}
                      className="w-4 h-4 accent-[#0b2545] shrink-0"
                    />
                    <span className={`text-xs truncate ${g.done ? 'line-through tc-muted' : 'tc-ink font-semibold'}`}>{g.title}</span>
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold tc-muted">{g.area}</span>
                    <button
                      type="button"
                      onClick={() => saveGoals(devGoals.filter(x => x.id !== g.id))}
                      className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'users' ? (
          <div className="space-y-4">
            <form onSubmit={addUser} className="flex flex-wrap gap-2 p-4 rounded-xl border tc-border tc-surface-alt">
              <input
                value={newUserName}
                onChange={e => setNewUserName(e.target.value)}
                placeholder="New beta tester name…"
                className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink"
              />
              <select value={newUserRole} onChange={e => setNewUserRole(e.target.value as 'learner' | 'admin')} className="px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink">
                <option value="learner">Learner</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-bold inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add User
              </button>
            </form>
            {userMsg && <div className="text-xs font-semibold text-amber-700">{userMsg}</div>}
            <div className="overflow-x-auto border tc-border rounded-xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0b2545] text-white">
                    <th className="p-2.5 text-left">User</th>
                    <th className="p-2.5 text-left">Role</th>
                    <th className="p-2.5 text-right">Done</th>
                    <th className="p-2.5 text-right">Study</th>
                    <th className="p-2.5 text-right">Tests</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y tc-border">
                  {users.map(u => (
                    <tr key={u.id} className="tc-surface">
                      <td className="p-2.5 font-semibold tc-ink">{u.name}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${u.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 dark:bg-slate-700 tc-soft'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-2.5 text-right tc-soft">{u.completed_chapters}</td>
                      <td className="p-2.5 text-right tc-soft">{Math.round(u.total_sec / 60)}m</td>
                      <td className="p-2.5 text-right tc-soft">{u.tests_taken}</td>
                      <td className="p-2.5 text-right space-x-1.5 whitespace-nowrap">
                        <button type="button" onClick={() => toggleUserRole(u)} className="px-2 py-1 rounded border tc-border text-[11px] font-semibold hover:border-[#0b2545]">
                          {u.role === 'admin' ? 'Make Learner' : 'Make Admin'}
                        </button>
                        <button type="button" onClick={() => deleteUser(u)} className="p-1 rounded border border-red-300 text-red-600 align-middle">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
        <>

        <form onSubmit={addChapter} className="grid sm:grid-cols-4 gap-2.5 p-4 rounded-xl border tc-border tc-surface-alt">
          <select value={paperId} onChange={e => setPaperId(e.target.value)} className="px-2.5 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink">
            {papers.map(p => <option key={p.id} value={p.id}>{p.code}</option>)}
          </select>
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" className="px-2.5 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink" />
          <input value={unit} onChange={e => setUnit(e.target.value)} placeholder="Unit name" className="px-2.5 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink" />
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="New chapter title…" className="px-2.5 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink" />
          <div className="sm:col-span-4 flex flex-wrap gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-bold">
              <Plus className="w-4 h-4" /> Create Blank Chapter
            </button>
            <button type="button" onClick={generateWithAI} disabled={!title.trim()} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#c96a08] text-white text-xs font-bold disabled:opacity-40">
              <Sparkles className="w-4 h-4" /> AI Draft Chapter
            </button>
          </div>
        </form>

        <div className="max-h-[420px] overflow-y-auto tc-scroll border tc-border rounded-xl divide-y tc-border">
          {chapters.slice(0, 60).map((c, idx) => (
            <div key={c.id} className="flex items-center gap-2 px-3 py-2 text-xs tc-surface">
              <div className="flex-1 min-w-0">
                <div className="font-semibold tc-ink truncate">{c.title}</div>
                <div className="text-[11px] tc-muted truncate">{c.paper_title} · {c.subject} · {c.unit}</div>
              </div>
              <button type="button" onClick={() => move(idx, -1)} className="p-1 rounded border tc-border"><ArrowUp className="w-3 h-3" /></button>
              <button type="button" onClick={() => move(idx, 1)} className="p-1 rounded border tc-border"><ArrowDown className="w-3 h-3" /></button>
              <button type="button" onClick={() => remove(c.id, c.title)} className="p-1 rounded border border-red-300 text-red-600"><Trash2 className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
        </>
        )}
      </section>
    </div>
  );
}

/* ============================================================
   APP SETTINGS
   ============================================================ */
export function SettingsView({ profile, onUpdateProfile }: { profile: Profile; onUpdateProfile: (p: Partial<Profile>) => Promise<void> }) {
  const [goal, setGoal] = useState(profile.daily_goal_min);
  const [date, setDate] = useState(profile.target_date);
  const [name, setName] = useState(profile.name);
  const [msg, setMsg] = useState('');

  return (
    <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-4 max-w-2xl mb-12">
      <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
        <Settings className="w-6 h-6 text-[#c96a08]" /> App &amp; Profile Settings
      </h1>
      <div className="grid sm:grid-cols-2 gap-3.5">
        <label className="block">
          <span className="text-[11px] font-bold uppercase tc-muted">Display Name</span>
          <input value={name} onChange={e => setName(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border tc-border tc-surface tc-ink" />
        </label>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tc-muted">Daily Goal (minutes)</span>
          <input type="number" min={15} max={720} step={15} value={goal} onChange={e => setGoal(Number(e.target.value))} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border tc-border tc-surface tc-ink" />
        </label>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tc-muted">Target Exam Date</span>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border tc-border tc-surface tc-ink" />
        </label>
      </div>
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={async () => {
            await onUpdateProfile({ name, daily_goal_min: goal, target_date: date });
            setMsg('Profile updated in SQLite.');
            setTimeout(() => setMsg(''), 2500);
          }}
          className="px-4 py-2 rounded-xl bg-[#0b2545] text-white text-xs font-bold"
        >
          Save Settings
        </button>
        {msg && <span className="text-xs font-semibold text-emerald-700">{msg}</span>}
      </div>
    </section>
  );
}
