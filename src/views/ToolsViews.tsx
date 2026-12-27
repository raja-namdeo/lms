import React, { useMemo, useState } from 'react';
import {
  ArrowDown, ArrowUp, Award, BarChart3, Bookmark, BookOpen, Bot, CheckCircle2, CheckSquare, Compass,
  CreditCard, Download, Flame, Globe2, Plus, Save, Search, Settings, ShieldCheck, Sparkles, Target, Trash2
} from 'lucide-react';
import type {
  AIConfig, AtlasMap, BookItem, ChapterMeta, Exam, GoalPlan, Paper, PaymentRecord, Profile, ProfileState, ReferralCode, SyllabusItem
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
export function AnalyticsView({
  chapters, state, profile, onSaveGoal
}: {
  chapters: ChapterMeta[];
  state: ProfileState;
  profile: Profile;
  onSaveGoal?: (plan: GoalPlan) => Promise<void>;
}) {
  const savedGoal = profile.prefs?.goal_plan;
  const [goalDate, setGoalDate] = useState(savedGoal?.exam_date || profile.target_date || '2027-05-23');
  const [restDays, setRestDays] = useState(savedGoal?.rest_days_per_week ?? 1);
  const [editingGoal, setEditingGoal] = useState(!savedGoal);
  const [goalMsg, setGoalMsg] = useState('');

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
  const remainingChapters = Math.max(0, chapters.length - doneCount);
  const pyqsAttempted = state.tests.reduce((a, t) => a + (t.correct_count || 0) + (t.wrong_count || 0), 0);
  let streak = 0;
  while (state.studyDays[new Date(Date.now() - streak * 864e5).toLocaleDateString('en-CA')]) streak++;

  // Compute human-realistic daily goal based on deadline & rest days
  const daysUntilExam = Math.max(14, Math.ceil((new Date(goalDate).getTime() - Date.now()) / 864e5));
  const effectiveStudyDays = Math.max(10, Math.round(daysUntilExam * ((7 - restDays) / 7) * 0.85)); // 15% revision buffer!
  const realisticDailyArticles = Math.max(1, Math.min(8, Math.ceil(remainingChapters / effectiveStudyDays)));
  const realisticDailyPyqs = Math.max(10, Math.min(60, Math.ceil(1200 / effectiveStudyDays)));
  const realisticDailyMin = Math.max(45, Math.min(360, realisticDailyArticles * 30 + Math.round(realisticDailyPyqs * 1.2)));

  const handleSaveGoal = async () => {
    if (!onSaveGoal) return;
    await onSaveGoal({
      exam_date: goalDate,
      daily_articles: realisticDailyArticles,
      daily_pyqs: realisticDailyPyqs,
      daily_minutes: realisticDailyMin,
      rest_days_per_week: restDays,
      set_at: Date.now(),
      locked: true
    });
    setEditingGoal(false);
    setGoalMsg('Realistic goal locked & synced to your profile!');
    setTimeout(() => setGoalMsg(''), 3000);
  };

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

  const todayKey = new Date().toLocaleDateString('en-CA');
  const todayMin = Math.round((state.studyDays[todayKey] || 0) / 60);
  const dailyGoalPct = Math.min(100, Math.round((todayMin / Math.max(15, profile.daily_goal_min || 120)) * 100));
  const overallPct = chapters.length ? Math.round((doneCount / chapters.length) * 100) : 0;

  // Per-paper progress bars
  const paperNames = [...new Set(chapters.map(c => c.paper_title))];
  const paperStats = paperNames.map(pn => {
    const list = chapters.filter(c => c.paper_title === pn);
    const done = list.filter(c => state.userNotes[c.id]?.is_completed).length;
    const sec = list.reduce((a, c) => a + (state.userNotes[c.id]?.time_spent_sec || 0), 0);
    return { paper: pn, done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0, min: Math.round(sec / 60) };
  });

  // Time spent per subject
  const subjectTimeData: Array<[string, number]> = [...new Set(chapters.map(c => c.subject))]
    .map(s => {
      const sec = chapters
        .filter(c => c.subject === s)
        .reduce((a, c) => a + (state.userNotes[c.id]?.time_spent_sec || 0), 0);
      return [s, Math.round(sec / 60)] as [string, number];
    })
    .filter(x => x[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // 30-day heatmap data
  const heatmap30 = [...Array(30)].map((_, i) => {
    const dk = new Date(Date.now() - (29 - i) * 864e5).toLocaleDateString('en-CA');
    const mins = Math.round((state.studyDays[dk] || 0) / 60);
    return { dk, mins };
  });

  // PYQ accuracy across all tests
  const totalRight = state.tests.reduce((a, t) => a + (t.correct_count || 0), 0);
  const totalWrong = state.tests.reduce((a, t) => a + (t.wrong_count || 0), 0);
  const accuracyPct = totalRight + totalWrong > 0 ? Math.round((totalRight / (totalRight + totalWrong)) * 100) : 0;

  return (
    <div className="space-y-5 pb-12">
      {/* Live KPI + Progress Overview Strip */}
      <section className="tc-surface rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#c96a08]" />
            <h1 className="font-serif text-xl sm:text-2xl font-bold tc-ink">Study Analytics &amp; Time Tracking</h1>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full tc-surface-alt border tc-border tc-soft">
            {totalHrs}h {Math.floor(totalSec / 60) % 60}m total · {streak}d streak
          </span>
        </div>

        <div className="grid sm:grid-cols-3 gap-3.5">
          {/* Overall Syllabus Bar */}
          <div className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="tc-muted uppercase tracking-wider text-[10px]">Syllabus Progress</span>
              <span className="text-[#0b2545] dark:text-amber-300">{overallPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#0b2545] to-[#1d4ed8] transition-all" style={{ width: `${overallPct}%` }} />
            </div>
            <div className="text-[11px] tc-muted">{doneCount} of {chapters.length} chapters completed</div>
          </div>

          {/* Today's Time vs Goal Bar */}
          <div className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="tc-muted uppercase tracking-wider text-[10px]">Today's Study Time</span>
              <span className="text-[#c96a08]">{todayMin}m / {profile.daily_goal_min}m</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#c96a08] to-amber-400 transition-all" style={{ width: `${dailyGoalPct}%` }} />
            </div>
            <div className="text-[11px] tc-muted">{dailyGoalPct >= 100 ? 'Daily goal achieved! 🔥' : `${Math.max(0, profile.daily_goal_min - todayMin)}m remaining today`}</div>
          </div>

          {/* Test Accuracy Bar */}
          <div className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="tc-muted uppercase tracking-wider text-[10px]">PYQ Accuracy</span>
              <span className="text-emerald-700 dark:text-emerald-400">{accuracyPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${accuracyPct}%` }} />
            </div>
            <div className="text-[11px] tc-muted">{totalRight} right · {totalWrong} wrong ({state.tests.length} tests)</div>
          </div>
        </div>
      </section>

      {/* One-Time Human-Realistic Exam Goal Setter */}
      <section className="tc-surface rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 border-l-4 border-[#c96a08]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-[#c96a08]" />
            <div>
              <h2 className="font-serif font-bold text-lg tc-ink leading-tight">
                {savedGoal ? 'Your Exam Goal Plan' : 'One-Time Realistic Goal Setter'}
              </h2>
              <p className="text-[11px] tc-muted">Built-in 15% revision buffer + weekly rest days so your target stays sustainable.</p>
            </div>
          </div>
          {savedGoal && !editingGoal && (
            <button type="button" onClick={() => setEditingGoal(true)} className="px-3 py-1 rounded-lg border tc-border text-xs font-semibold tc-soft hover:border-[#0b2545]">
              Adjust Plan
            </button>
          )}
        </div>

        {editingGoal ? (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted">Target Exam Date / Deadline</span>
                <input
                  type="date"
                  value={goalDate}
                  onChange={e => setGoalDate(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted">Rest Days / Week</span>
                <select
                  value={restDays}
                  onChange={e => setRestDays(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                >
                  <option value={0}>0 days (intensive)</option>
                  <option value={1}>1 day / week (recommended)</option>
                  <option value={2}>2 days / week (working professional)</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl tc-surface-alt border tc-border">
                <div className="text-lg font-extrabold text-[#0b2545] dark:text-amber-300">{realisticDailyArticles}</div>
                <div className="text-[10px] tc-muted font-bold uppercase">Articles / day</div>
              </div>
              <div className="p-3 rounded-xl tc-surface-alt border tc-border">
                <div className="text-lg font-extrabold text-[#0b2545] dark:text-amber-300">{realisticDailyPyqs}</div>
                <div className="text-[10px] tc-muted font-bold uppercase">PYQs / day</div>
              </div>
              <div className="p-3 rounded-xl tc-surface-alt border tc-border">
                <div className="text-lg font-extrabold text-[#0b2545] dark:text-amber-300">{realisticDailyMin}m</div>
                <div className="text-[10px] tc-muted font-bold uppercase">Focus / day</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={handleSaveGoal} className="px-4 py-2 rounded-xl bg-[#0b2545] text-white text-xs font-bold inline-flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Lock Realistic Goal
              </button>
              {savedGoal && (
                <button type="button" onClick={() => setEditingGoal(false)} className="px-3 py-2 rounded-xl border tc-border text-xs font-semibold tc-muted">
                  Cancel
                </button>
              )}
              {goalMsg && <span className="text-xs font-semibold text-emerald-600">{goalMsg}</span>}
            </div>
          </div>
        ) : savedGoal ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-xl tc-surface-alt border tc-border">
              <div className="text-[10px] font-bold uppercase tc-muted">Articles Read</div>
              <div className="text-lg font-extrabold tc-ink mt-0.5">{doneCount} / {chapters.length}</div>
              <div className="text-[10px] text-[#c96a08] font-semibold">Target: {savedGoal.daily_articles}/day</div>
            </div>
            <div className="p-3 rounded-xl tc-surface-alt border tc-border">
              <div className="text-[10px] font-bold uppercase tc-muted">PYQs Attempted</div>
              <div className="text-lg font-extrabold tc-ink mt-0.5">{pyqsAttempted}</div>
              <div className="text-[10px] text-[#c96a08] font-semibold">Target: {savedGoal.daily_pyqs}/day</div>
            </div>
            <div className="p-3 rounded-xl tc-surface-alt border tc-border">
              <div className="text-[10px] font-bold uppercase tc-muted">Tests Submitted</div>
              <div className="text-lg font-extrabold tc-ink mt-0.5">{state.tests.length}</div>
              <div className="text-[10px] text-emerald-600 font-semibold">{streak}d streak active</div>
            </div>
            <div className="p-3 rounded-xl tc-surface-alt border tc-border">
              <div className="text-[10px] font-bold uppercase tc-muted">Exam Deadline</div>
              <div className="text-sm font-extrabold tc-ink mt-1">{savedGoal.exam_date}</div>
              <div className="text-[10px] tc-muted">{Math.max(0, Math.ceil((new Date(savedGoal.exam_date).getTime() - Date.now()) / 864e5))} days left</div>
            </div>
          </div>
        ) : null}
      </section>

      <section className="tc-surface rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
        {/* Per-Paper Progress Bars with Time Tracked */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider tc-muted mb-3">Paper-Wise Mastery &amp; Time Tracked</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {paperStats.map(ps => (
              <div key={ps.paper} className="p-3 rounded-xl tc-surface-alt border tc-border space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="tc-ink">{ps.paper}</span>
                  <span className="text-[#c96a08]">{ps.pct}% · {ps.min}m</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div className="h-full rounded-full bg-[#0b2545] dark:bg-amber-400 transition-all" style={{ width: `${ps.pct}%` }} />
                </div>
                <div className="text-[10.5px] tc-muted">{ps.done} / {ps.total} chapters done</div>
              </div>
            ))}
          </div>
        </div>

        {/* 30-Day Consistency Heatmap */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider tc-muted">30-Day Study Streak Heatmap</h3>
            <span className="text-[10px] tc-muted">Darker = More study minutes</span>
          </div>
          <div className="grid grid-cols-10 sm:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5">
            {heatmap30.map(d => {
              const cls =
                d.mins === 0 ? 'bg-slate-200/70 dark:bg-slate-800'
                  : d.mins < 20 ? 'bg-emerald-200 dark:bg-emerald-900'
                  : d.mins < 60 ? 'bg-emerald-400 dark:bg-emerald-700'
                  : d.mins < 120 ? 'bg-emerald-600 dark:bg-emerald-500'
                  : 'bg-[#0b2545] dark:bg-amber-400';
              return (
                <div
                  key={d.dk}
                  title={`${d.dk}: ${d.mins} min`}
                  className={`h-6 rounded-md ${cls} border border-black/5 transition`}
                />
              );
            })}
          </div>
        </div>

        <SvgBarChart title={`Active Study Minutes (Last 14 Days · Goal ${profile.daily_goal_min}m)`} data={days} unit="m" />
        <SvgBarChart title="Subject Completion (%)" data={subProgress} unit="%" />
        {subjectTimeData.length > 0 && (
          <SvgBarChart title="Time Spent per Subject (Minutes)" data={subjectTimeData} unit="m" />
        )}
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
   ATLAS & INTERACTIVE MAPS (Defaults to Real Projected Atlas Maps)
   ============================================================ */
const cleanAtlasTitle = (raw: string, i: number) => {
  const short = String(raw || '').split('.')[0].trim();
  return short || `Atlas Map ${i + 1}`;
};

export function MapsAtlasView({ maps }: { maps: AtlasMap[] }) {
  const [idx, setIdx] = useState(maps.length > 0 ? 0 : -1);
  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-serif text-xl sm:text-2xl font-bold tc-ink flex items-center gap-2">
            <Globe2 className="w-6 h-6 text-[#c96a08]" /> Atlas &amp; Projected Maps
          </h1>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#0b2545]/10 text-[#0b2545] dark:bg-blue-900/40 dark:text-blue-200">
            {maps.length} Projected Maps + 1 Interactive
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {maps.map((m, i) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                idx === i ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border tc-soft hover:border-[#0b2545]'
              }`}
            >
              {cleanAtlasTitle(m.title, i)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIdx(-1)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              idx === -1 ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border tc-soft hover:border-[#0b2545]'
            }`}
          >
            Interactive Sites Pin Map
          </button>
        </div>

        {idx >= 0 && maps[idx] ? (
          <div className="bg-[#f4f2ec] dark:bg-[#1d212b] border tc-border rounded-xl p-3 sm:p-4 overflow-x-auto [&_svg]:w-full [&_svg]:h-auto [&_figure]:m-0 [&_figcaption]:text-xs [&_figcaption]:tc-muted [&_figcaption]:mt-2 [&_figcaption]:text-center">
            <div dangerouslySetInnerHTML={{ __html: maps[idx].svg_html }} />
          </div>
        ) : (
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
        )}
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
export function AISettingsView({ aiConfig, onSave }: { aiConfig: AIConfig; onSave: (cfg: Partial<AIConfig> & { clearKey?: boolean }) => Promise<void> }) {
  const [cfg, setCfg] = useState<AIConfig>({
    provider: 'openrouter',
    endpoint: aiConfig?.endpoint || 'https://openrouter.ai/api/v1/chat/completions',
    apiKey: '',
    model: aiConfig?.model || 'deepseek/deepseek-chat',
    reasoningModel: aiConfig?.reasoningModel || 'deepseek/deepseek-r1',
    temperature: aiConfig?.temperature ?? 0.35
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [testResult, setTestResult] = useState('');
  const [testing, setTesting] = useState(false);
  const [stubOut, setStubOut] = useState('');
  const [topic, setTopic] = useState('Indus Valley Civilization');

  const save = async () => {
    await onSave(cfg);
    setCfg(c => ({ ...c, apiKey: '' }));
    setSavedMsg('Saved securely to SQLite settings.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const testConn = async () => {
    setTesting(true);
    setTestResult('');
    try {
      const r = await api.testAIConfig();
      setTestResult(r.ok ? `✅ Connected to ${r.provider} (reply: "${r.reply}")` : `⚠️ ${r.error}`);
    } catch (e: any) {
      setTestResult(`⚠️ ${e.message}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="w-6 h-6 text-[#c96a08]" />
            <div>
              <h1 className="font-serif text-2xl font-bold tc-ink">AI Assistant — OpenRouter + DeepSeek</h1>
              <p className="text-xs tc-muted">Keys are sanitized server-side so accidental whitespace or duplicate keys never trigger &ldquo;Missing Authentication header&rdquo;.</p>
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
            aiConfig?.hasValidKey ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
          }`}>
            {aiConfig?.hasValidKey ? `Key Active (${aiConfig.keyPreview || 'env'})` : 'Offline Preview Mode'}
          </span>
        </div>

        {aiConfig?.dbKeyMalformed && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-2">
            <span>The saved DB API key does not start with <code className="font-mono">sk-</code> (this causes &ldquo;Missing Authentication header&rdquo;). Click Clear to fall back cleanly to <code className="font-mono">.env</code>.</span>
            <button
              type="button"
              onClick={async () => {
                await onSave({ clearKey: true });
                setSavedMsg('Cleared malformed DB key override.');
              }}
              className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold"
            >
              Clear DB Key
            </button>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3.5">
          <label className="block sm:col-span-2">
            <span className="text-[11px] font-bold uppercase tc-muted">OpenRouter API Key (paste ONE single sk-or-v1-… key to override .env)</span>
            <input
              type="password"
              value={cfg.apiKey}
              onChange={e => setCfg(c => ({ ...c, apiKey: e.target.value }))}
              placeholder="sk-or-v1-… (leave blank to keep existing key)"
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

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button type="button" onClick={save} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b2545] text-white text-xs font-bold">
            <Save className="w-3.5 h-3.5" /> Save AI Configuration
          </button>
          <button type="button" disabled={testing} onClick={testConn} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border tc-border tc-surface-alt text-xs font-bold tc-ink hover:border-[#0b2545]">
            <Sparkles className="w-3.5 h-3.5 text-[#c96a08]" /> {testing ? 'Testing…' : 'Test Connection'}
          </button>
          <button
            type="button"
            onClick={async () => {
              await onSave({ clearKey: true });
              setSavedMsg('Cleared saved DB API key override — server will use clean .env key.');
              setTimeout(() => setSavedMsg(''), 3500);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-bold hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear DB Key
          </button>
          {savedMsg && <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{savedMsg}</span>}
        </div>
        {testResult && <div className="p-3 rounded-xl tc-surface-alt border tc-border text-xs tc-ink">{testResult}</div>}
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
   ADMIN CURRICULUM MANAGER (Advanced: Delete AI Articles, Audit Verification, Users, AI Budget, Payments)
   ============================================================ */
export function AdminCurriculumView({
  exam, papers, chapters, profile, onRefresh, onSelectChapter
}: {
  exam: Exam;
  papers: Paper[];
  chapters: ChapterMeta[];
  profile: Profile;
  onRefresh: () => Promise<void>;
  onSelectChapter: (id: string) => void;
}) {
  const [tab, setTab] = useState<'curriculum' | 'users' | 'referrals' | 'ai-budget' | 'payments' | 'analytics' | 'goals'>('curriculum');
  const [referrals, setReferrals] = useState<ReferralCode[]>([]);
  const [refCodeDraft, setRefCodeDraft] = useState('');
  const [refDaysDraft, setRefDaysDraft] = useState(7);
  const [refMaxDraft, setRefMaxDraft] = useState(25);
  const [refNoteDraft, setRefNoteDraft] = useState('');
  const [refMsg, setRefMsg] = useState('');
  const [chQuery, setChQuery] = useState('');
  const [chFilter, setChFilter] = useState<'all' | 'custom' | 'unverified' | 'verified'>('all');
  const [verStats, setVerStats] = useState<{
    totals: { total: number; verified: number };
    bySubject: Array<{ subject: string; total: number; verified: number }>;
    pyqTotals: { prelimsTotal: number; prelimsVerified: number; mainsTotal: number; mainsVerified: number };
  } | null>(null);
  const [aiBudget, setAiBudget] = useState<{
    budget: { monthlyCapInr: number; enabled: boolean };
    monthStats: { calls: number; tokens: number; cost_inr: number };
    byFeature: Array<{ feature: string; calls: number; cost_inr: number }>;
    recent: Array<{ id: number; profile_id: string; feature: string; provider: string; est_tokens: number; est_cost_inr: number; created_at: number }>;
  } | null>(null);
  const [payData, setPayData] = useState<{
    payments: PaymentRecord[];
    revenue: { total: number; count: number };
    activeEnrollments: number;
  } | null>(null);
  const [budgetCapDraft, setBudgetCapDraft] = useState(500);
  const [budgetEnabledDraft, setBudgetEnabledDraft] = useState(true);
  const [budgetMsg, setBudgetMsg] = useState('');

  const [devGoals, setDevGoals] = useState<Array<{ id: string; title: string; area: string; done: boolean }>>(() => {
    try {
      const s = localStorage.getItem('tc_admin_dev_goals_v1');
      if (s) return JSON.parse(s);
    } catch {}
    return [
      { id: 'g1', title: 'Configure Turso DB URL & Auth Token on Render', area: 'DB', done: false },
      { id: 'g2', title: 'Set Google OAuth Client ID & disable ENABLE_DEFAULT_LOGIN', area: 'Auth', done: false },
      { id: 'g3', title: 'Add Razorpay Live Keys for ₹499 / ₹299 passes', area: 'Payments', done: false },
      { id: 'g4', title: 'Audit remaining unverified UPSC chapters', area: 'Content', done: false }
    ];
  });
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalArea, setNewGoalArea] = useState('Product');

  const saveGoals = (next: typeof devGoals) => {
    setDevGoals(next);
    try { localStorage.setItem('tc_admin_dev_goals_v1', JSON.stringify(next)); } catch {}
  };
  const [users, setUsers] = useState<Array<{
    id: string; name: string; email?: string; role: 'admin' | 'learner'; avatar_color: string;
    daily_goal_min: number; exam_id: string; xp: number; is_suspended?: number;
    completed_chapters: number; total_sec: number; tests_taken: number; paid_inr?: number;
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
  const loadVerification = async () => {
    const res = await api.adminVerificationStats(exam.id);
    setVerStats(res);
  };
  const loadBudget = async () => {
    const res = await api.adminGetAIBudget();
    setAiBudget(res);
    setBudgetCapDraft(res.budget.monthlyCapInr);
    setBudgetEnabledDraft(res.budget.enabled);
  };
  const loadPayments = async () => {
    const res = await api.adminPayments();
    setPayData(res);
  };
  const loadReferrals = async () => {
    const res = await api.adminListReferrals();
    setReferrals(res.referrals || []);
  };

  const filteredChapters = useMemo(() => {
    const q = chQuery.trim().toLowerCase();
    return chapters
      .filter(c => {
        if (chFilter === 'custom' && !c.id.includes(':custom:')) return false;
        if (chFilter === 'verified' && !c.is_verified) return false;
        if (chFilter === 'unverified' && c.is_verified) return false;
        if (!q) return true;
        return `${c.title} ${c.subject} ${c.unit} ${c.paper_title}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aCustom = a.id.includes(':custom:') ? 1 : 0;
        const bCustom = b.id.includes(':custom:') ? 1 : 0;
        if (aCustom !== bCustom) return bCustom - aCustom; // AI/custom chapters on TOP for quick deletion!
        return (b.updated_at || 0) - (a.updated_at || 0);
      });
  }, [chapters, chQuery, chFilter]);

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

  const toggleSuspend = async (u: { id: string; is_suspended?: number }) => {
    await api.adminSuspendUser(u.id, !u.is_suspended);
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

  const toggleVerifyChapter = async (c: ChapterMeta) => {
    await api.toggleVerify(profile.id, 'chapter', c.id, !c.is_verified);
    await onRefresh();
    if (verStats) loadVerification();
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const a = filteredChapters[idx], b = filteredChapters[idx + dir];
    if (!a || !b) return;
    await api.reorderChapters([
      { id: a.id, order_index: b.order_index },
      { id: b.id, order_index: a.order_index }
    ]);
    await onRefresh();
  };

  const remove = async (id: string, name: string) => {
    if (!confirm(`Permanently delete chapter "${name}"?`)) return;
    await api.deleteChapter(id);
    await onRefresh();
    if (verStats) loadVerification();
  };

  const exportJson = async () => {
    const dump = await api.exportAllCurriculum();
    downloadTextFile(`toppercompass-curriculum-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(dump, null, 2), 'application/json');
  };

  const customCount = chapters.filter(c => c.id.includes(':custom:')).length;
  const verifiedCount = chapters.filter(c => c.is_verified).length;

  return (
    <div className="space-y-5 pb-12">
      <section className="tc-surface rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-serif text-xl sm:text-2xl font-bold tc-ink flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#c96a08]" /> Advanced Admin Console
            </h1>
            <p className="text-xs tc-muted">Manage curriculum, verification audit, users, AI budget &amp; Razorpay payments.</p>
          </div>
          <button type="button" onClick={exportJson} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border tc-border text-xs font-bold tc-ink">
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
        </div>

        <div className="flex flex-wrap p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-xs font-bold gap-1">
          <button type="button" onClick={() => setTab('curriculum')} className={`px-3 py-1.5 rounded-lg ${tab === 'curriculum' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
            Curriculum &amp; Audit
          </button>
          <button type="button" onClick={() => { setTab('users'); loadUsers(); }} className={`px-3 py-1.5 rounded-lg ${tab === 'users' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
            Users &amp; Access
          </button>
          <button type="button" onClick={() => { setTab('referrals'); loadReferrals(); }} className={`px-3 py-1.5 rounded-lg ${tab === 'referrals' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
            Referrals
          </button>
          <button type="button" onClick={() => { setTab('ai-budget'); loadBudget(); }} className={`px-3 py-1.5 rounded-lg ${tab === 'ai-budget' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
            AI Budget
          </button>
          <button type="button" onClick={() => { setTab('payments'); loadPayments(); }} className={`px-3 py-1.5 rounded-lg ${tab === 'payments' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
            Payments
          </button>
          <button type="button" onClick={() => { setTab('analytics'); loadUsers(); }} className={`px-3 py-1.5 rounded-lg ${tab === 'analytics' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
            Engagement
          </button>
          <button type="button" onClick={() => setTab('goals')} className={`px-3 py-1.5 rounded-lg ${tab === 'goals' ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}>
            Dev Goals
          </button>
        </div>

        {tab === 'referrals' ? (
          <div className="space-y-4">
            <form
              onSubmit={async e => {
                e.preventDefault();
                try {
                  await api.adminCreateReferral({
                    code: refCodeDraft.trim() || undefined,
                    bonus_days: refDaysDraft,
                    max_uses: refMaxDraft,
                    note: refNoteDraft.trim()
                  });
                  setRefCodeDraft('');
                  setRefNoteDraft('');
                  setRefMsg('Referral code created!');
                  await loadReferrals();
                  setTimeout(() => setRefMsg(''), 2500);
                } catch (err: any) {
                  setRefMsg(err.message || 'Could not create code.');
                }
              }}
              className="grid sm:grid-cols-4 gap-2.5 p-4 rounded-xl border tc-border tc-surface-alt"
            >
              <input value={refCodeDraft} onChange={e => setRefCodeDraft(e.target.value.toUpperCase())} placeholder="Code (blank = auto)" className="px-3 py-2 text-xs font-mono rounded-lg border tc-border tc-surface tc-ink" />
              <input type="number" min={1} max={365} value={refDaysDraft} onChange={e => setRefDaysDraft(Number(e.target.value))} placeholder="Bonus days" className="px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink" />
              <input type="number" min={1} max={10000} value={refMaxDraft} onChange={e => setRefMaxDraft(Number(e.target.value))} placeholder="Max uses" className="px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink" />
              <input value={refNoteDraft} onChange={e => setRefNoteDraft(e.target.value)} placeholder="Note (e.g. Friends beta)" className="px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink" />
              <div className="sm:col-span-4 flex items-center gap-3">
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#0A0A0A] text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> Create Referral Code
                </button>
                {refMsg && <span className="text-xs font-semibold text-emerald-600">{refMsg}</span>}
              </div>
            </form>
            <div className="overflow-x-auto border tc-border rounded-xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0A0A0A] text-white">
                    <th className="p-2.5 text-left">Code</th>
                    <th className="p-2.5 text-right">Bonus</th>
                    <th className="p-2.5 text-right">Used</th>
                    <th className="p-2.5 text-left">Note</th>
                    <th className="p-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y tc-border">
                  {referrals.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center tc-muted">No referral codes created yet.</td></tr>
                  ) : (
                    referrals.map(r => (
                      <tr key={r.code} className="tc-surface">
                        <td className="p-2.5 font-mono font-bold tc-ink">{r.code}</td>
                        <td className="p-2.5 text-right text-emerald-700 dark:text-emerald-400 font-bold">+{r.bonus_days}d</td>
                        <td className="p-2.5 text-right tc-soft">{r.used_count} / {r.max_uses}</td>
                        <td className="p-2.5 tc-muted">{r.note || '—'}</td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={async () => { await api.adminDeleteReferral(r.code); loadReferrals(); }}
                            className="p-1 rounded border border-red-300 text-red-600"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'ai-budget' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl border tc-border tc-surface-alt">
                <div className="text-[10px] font-bold uppercase tc-muted">Month Spend (Est.)</div>
                <div className="text-2xl font-extrabold tc-ink mt-1">₹{(aiBudget?.monthStats.cost_inr || 0).toFixed(2)}</div>
                <div className="text-[11px] tc-muted">of ₹{aiBudget?.budget.monthlyCapInr || 500} cap</div>
              </div>
              <div className="p-4 rounded-xl border tc-border tc-surface-alt">
                <div className="text-[10px] font-bold uppercase tc-muted">AI Requests (Month)</div>
                <div className="text-2xl font-extrabold tc-ink mt-1">{aiBudget?.monthStats.calls || 0}</div>
              </div>
              <div className="p-4 rounded-xl border tc-border tc-surface-alt col-span-2 lg:col-span-1">
                <div className="text-[10px] font-bold uppercase tc-muted">Est. Tokens</div>
                <div className="text-2xl font-extrabold tc-ink mt-1">{(aiBudget?.monthStats.tokens || 0).toLocaleString()}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border tc-border tc-surface-alt space-y-3">
              <div className="text-xs font-bold tc-ink">AI Controls &amp; Monthly Budget Cap</div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs tc-soft flex items-center gap-2">
                  <span>Monthly Cap (₹):</span>
                  <input
                    type="number"
                    min={0}
                    value={budgetCapDraft}
                    onChange={e => setBudgetCapDraft(Number(e.target.value))}
                    className="w-24 px-2.5 py-1.5 rounded-lg border tc-border tc-surface tc-ink"
                  />
                </label>
                <label className="text-xs tc-soft flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={budgetEnabledDraft} onChange={e => setBudgetEnabledDraft(e.target.checked)} />
                  <span>AI features enabled</span>
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    await api.adminSaveAIBudget({ monthlyCapInr: budgetCapDraft, enabled: budgetEnabledDraft });
                    setBudgetMsg('Saved budget settings.');
                    loadBudget();
                    setTimeout(() => setBudgetMsg(''), 2500);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0b2545] text-white text-xs font-bold"
                >
                  Save Controls
                </button>
                {budgetMsg && <span className="text-xs font-semibold text-emerald-600">{budgetMsg}</span>}
              </div>
            </div>

            {aiBudget?.byFeature && aiBudget.byFeature.length > 0 && (
              <div className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2">
                <div className="text-xs font-bold tc-ink">Usage by Feature</div>
                {aiBudget.byFeature.map(f => (
                  <div key={f.feature} className="flex justify-between text-xs border-b tc-border pb-1.5 last:border-0">
                    <span className="font-mono tc-ink">{f.feature}</span>
                    <span className="tc-muted">{f.calls} calls · ₹{Number(f.cost_inr || 0).toFixed(3)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : tab === 'payments' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl border tc-border tc-surface-alt">
                <div className="text-[10px] font-bold uppercase tc-muted">Total Revenue</div>
                <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">₹{payData?.revenue.total || 0}</div>
              </div>
              <div className="p-4 rounded-xl border tc-border tc-surface-alt">
                <div className="text-[10px] font-bold uppercase tc-muted">Paid Orders</div>
                <div className="text-2xl font-extrabold tc-ink mt-1">{payData?.revenue.count || 0}</div>
              </div>
              <div className="p-4 rounded-xl border tc-border tc-surface-alt col-span-2 lg:col-span-1">
                <div className="text-[10px] font-bold uppercase tc-muted">Active Paid Passes</div>
                <div className="text-2xl font-extrabold tc-ink mt-1">{payData?.activeEnrollments || 0}</div>
              </div>
            </div>
            <div className="overflow-x-auto border tc-border rounded-xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0b2545] text-white">
                    <th className="p-2.5 text-left">Learner</th>
                    <th className="p-2.5 text-left">Plan</th>
                    <th className="p-2.5 text-right">Amount</th>
                    <th className="p-2.5 text-left">Status</th>
                    <th className="p-2.5 text-left">Order ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y tc-border">
                  {(!payData || payData.payments.length === 0) ? (
                    <tr><td colSpan={5} className="p-6 text-center tc-muted">No Razorpay transactions yet.</td></tr>
                  ) : (
                    payData.payments.map(py => (
                      <tr key={py.id} className="tc-surface">
                        <td className="p-2.5 tc-ink font-semibold">{py.profile_name || py.profile_id}</td>
                        <td className="p-2.5 tc-soft">{py.plan_id}</td>
                        <td className="p-2.5 text-right font-bold tc-ink">₹{py.amount_inr}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            py.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : py.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                          }`}>{py.status}</span>
                        </td>
                        <td className="p-2.5 font-mono text-[10px] tc-muted">{py.razorpay_order_id}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'analytics' ? (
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
                      <div className="flex justify-between text-xs gap-2">
                        <span className="font-semibold tc-ink truncate">{u.name} <span className="tc-muted font-normal">({u.role})</span></span>
                        <span className="tc-muted shrink-0">{u.completed_chapters}/{chapters.length} ch ({pct}%) · {Math.round(u.total_sec / 60)}m</span>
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
                {['Product', 'UI/UX', 'AI', 'Content', 'PDF', 'Auth', 'DB', 'Payments'].map(a => <option key={a} value={a}>{a}</option>)}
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
                placeholder="New user name…"
                className="flex-1 min-w-[160px] px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink"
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
                    <th className="p-2.5 text-left">User / Email</th>
                    <th className="p-2.5 text-left">Role</th>
                    <th className="p-2.5 text-right">Paid</th>
                    <th className="p-2.5 text-right">Done</th>
                    <th className="p-2.5 text-right">Study</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y tc-border">
                  {users.map(u => (
                    <tr key={u.id} className={`tc-surface ${u.is_suspended ? 'opacity-60' : ''}`}>
                      <td className="p-2.5">
                        <div className="font-semibold tc-ink">{u.name} {u.is_suspended ? <span className="text-red-500 text-[10px]">(Suspended)</span> : null}</div>
                        {u.email && <div className="text-[10px] tc-muted">{u.email}</div>}
                      </td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${u.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 dark:bg-slate-700 tc-soft'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-2.5 text-right font-bold text-emerald-700 dark:text-emerald-400">₹{u.paid_inr || 0}</td>
                      <td className="p-2.5 text-right tc-soft">{u.completed_chapters}</td>
                      <td className="p-2.5 text-right tc-soft">{Math.round(u.total_sec / 60)}m</td>
                      <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                        <button type="button" onClick={() => toggleUserRole(u)} className="px-2 py-1 rounded border tc-border text-[10px] font-semibold hover:border-[#0b2545]">
                          {u.role === 'admin' ? 'Learner' : 'Admin'}
                        </button>
                        <button type="button" onClick={() => toggleSuspend(u)} className="px-2 py-1 rounded border border-amber-400 text-amber-700 dark:text-amber-300 text-[10px] font-semibold">
                          {u.is_suspended ? 'Activate' : 'Suspend'}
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
          {/* Active Verification Audit Summary */}
          <div className="p-4 rounded-xl border tc-border tc-surface-alt flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <div className="text-xs font-bold tc-ink">
                  Content Verification Status: {verifiedCount} / {chapters.length} verified ({chapters.length ? Math.round((verifiedCount / chapters.length) * 100) : 0}%)
                </div>
                <div className="text-[11px] tc-muted">
                  Custom / AI-Generated articles: <strong>{customCount}</strong> (listed at top for easy review &amp; deletion)
                </div>
              </div>
            </div>
            <button type="button" onClick={loadVerification} className="px-3 py-1.5 rounded-lg border tc-border tc-surface text-xs font-semibold tc-ink hover:border-[#0b2545]">
              Subject Audit
            </button>
          </div>

          {verStats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {verStats.bySubject.map(s => (
                <div key={s.subject} className="p-2.5 rounded-lg border tc-border tc-surface text-xs flex justify-between gap-2">
                  <span className="truncate tc-ink font-medium">{s.subject}</span>
                  <span className={`font-bold shrink-0 ${s.verified === s.total ? 'text-emerald-600' : 'text-[#c96a08]'}`}>
                    {s.verified}/{s.total}
                  </span>
                </div>
              ))}
            </div>
          )}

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

          {/* Search & Filter ALL Chapters (fixes missing generated articles bug!) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 tc-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={chQuery}
                onChange={e => setChQuery(e.target.value)}
                placeholder="Search any chapter to verify, open, or delete…"
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
              />
            </div>
            {([['all', `All (${chapters.length})`], ['custom', `AI / Custom (${customCount})`], ['unverified', 'Unverified'], ['verified', 'Verified']] as const).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setChFilter(k)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                  chFilter === k ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border tc-muted'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="max-h-[460px] overflow-y-auto tc-scroll border tc-border rounded-xl divide-y tc-border">
            {filteredChapters.length === 0 ? (
              <div className="p-6 text-center text-xs tc-muted">No chapters match this filter.</div>
            ) : (
              filteredChapters.map((c, idx) => (
                <div key={c.id} className="flex items-center gap-2 px-3 py-2.5 text-xs tc-surface">
                  <button
                    type="button"
                    onClick={() => onSelectChapter(c.id)}
                    className="flex-1 min-w-0 text-left hover:opacity-80"
                  >
                    <div className="font-semibold tc-ink truncate flex items-center gap-1.5">
                      <span>{c.title}</span>
                      {c.id.includes(':custom:') && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[9px] font-bold uppercase shrink-0">
                          Custom / AI
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] tc-muted truncate">{c.paper_title} · {c.subject} · {c.unit}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVerifyChapter(c)}
                    title={c.is_verified ? 'Verified — click to unverify' : 'Unverified — click to verify'}
                    className={`px-2 py-1 rounded border text-[10px] font-bold shrink-0 ${
                      c.is_verified ? 'bg-emerald-600 border-emerald-600 text-white' : 'tc-border tc-muted hover:border-emerald-500'
                    }`}
                  >
                    {c.is_verified ? '✓' : 'Verify'}
                  </button>
                  <button type="button" onClick={() => move(idx, -1)} className="hidden sm:inline-flex p-1 rounded border tc-border"><ArrowUp className="w-3 h-3" /></button>
                  <button type="button" onClick={() => move(idx, 1)} className="hidden sm:inline-flex p-1 rounded border tc-border"><ArrowDown className="w-3 h-3" /></button>
                  <button
                    type="button"
                    onClick={() => remove(c.id, c.title)}
                    title="Delete chapter"
                    className="p-1.5 rounded border border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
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
