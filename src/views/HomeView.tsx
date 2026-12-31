import React, { useEffect, useState } from 'react';
import {
  ArrowRight, Award, Bell, ClipboardList, Clock, CreditCard, FileDown, Flame, GraduationCap, Play, Plus, Timer, Trash2
} from 'lucide-react';
import type { ActiveRoute, ChapterMeta, Exam, Paper, Profile, ProfileState } from '../types';

interface Reminder {
  id: string;
  text: string;
  time: string;
  done: boolean;
}

const REMINDERS_KEY = 'tc_study_reminders_v1';

import { CheckCircle2 } from 'lucide-react';

interface Props {
  exam: Exam;
  exams: Exam[];
  papers: Paper[];
  chapters: ChapterMeta[];
  profile: Profile;
  state: ProfileState;
  counts: { prelims: number; mains: number; modelAnswers: number; maps: number };
  onSelectExam: (id: string) => void;
  onSelectChapter: (id: string) => void;
  onNavigate: (r: ActiveRoute) => void;
  onOpenPricing?: () => void;
  onOpenPomodoro?: () => void;
}

const dayKey = (o = 0) => new Date(Date.now() - o * 864e5).toLocaleDateString('en-CA');

export function HomeView({
  exam, exams, papers, chapters, profile, state, counts, onSelectExam, onSelectChapter, onNavigate, onOpenPricing, onOpenPomodoro
}: Props) {
  const daysLeft = Math.max(0, Math.ceil((new Date(exam.target_date || '2027-05-23').getTime() - Date.now()) / 864e5));
  const doneCount = chapters.filter(c => state.userNotes[c.id]?.is_completed).length;
  const pct = chapters.length ? Math.round((doneCount / chapters.length) * 100) : 0;
  const testsPassed = state.tests.filter(t => t.max_score > 0 && t.score / t.max_score >= 0.4).length;
  const examGrowth = Math.min(100, Math.round(pct * 0.75 + Math.min(25, testsPassed * 5)));
  const todayMin = Math.round((state.studyDays[dayKey()] || 0) / 60);
  const firstUnread = chapters.find(c => !state.userNotes[c.id]?.is_completed) || chapters[0];
  let streak = 0;
  while (state.studyDays[dayKey(streak)]) streak++;

  // Study Reminders (localStorage backed)
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    try {
      const saved = localStorage.getItem(REMINDERS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'r1', text: 'Revise 10 Prelims PYQs (Polity)', time: '08:00', done: false },
      { id: 'r2', text: 'Write 1 Mains answer outline (GS-2)', time: '18:30', done: false }
    ];
  });
  const [newRemText, setNewRemText] = useState('');
  const [newRemTime, setNewRemTime] = useState('09:00');

  useEffect(() => {
    try { localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders)); } catch {}
  }, [reminders]);

  const addReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemText.trim()) return;
    setReminders(prev => [...prev, { id: String(Date.now()), text: newRemText.trim(), time: newRemTime || '09:00', done: false }]);
    setNewRemText('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Minimal Monochrome Hero Banner aligned with Compass Logo */}
      <section className="rounded-2xl overflow-hidden shadow-sm bg-[#0A0A0A] text-white border border-white/10">
        <div className="p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold leading-tight">
              {profile.name}
            </h1>
            <p className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-bold mt-1">
              {exam.title} · Prepare · Practice · Perform.
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              {firstUnread && (
                <button
                  type="button"
                  onClick={() => onSelectChapter(firstUnread.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Continue
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('tests')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
                title="Tests & PYQs"
              >
                <ClipboardList className="w-3.5 h-3.5" /> Tests
              </button>
              <button
                type="button"
                onClick={() => onNavigate('booklet')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
                title="PDF Booklet"
              >
                <FileDown className="w-3.5 h-3.5" /> PDF
              </button>
              {onOpenPomodoro && (
                <button
                  type="button"
                  onClick={onOpenPomodoro}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 transition"
                  title="Pomodoro Timer"
                  aria-label="Pomodoro Timer"
                >
                  <Timer className="w-4 h-4" />
                </button>
              )}
              {onOpenPricing && (
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
                >
                  <CreditCard className="w-3.5 h-3.5" /> ₹299+
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end bg-white/5 border border-white/10 rounded-xl p-4 min-w-[160px]">
            <div className="text-[10px] uppercase tracking-wider text-white/60 font-bold">Days Left</div>
            <div className="font-serif text-3xl font-bold leading-none mt-1">{daysLeft}</div>
            <div className="w-full h-1.5 rounded-full bg-white/15 mt-3 overflow-hidden">
              <div className="h-full bg-amber-400 rounded-full transition-all duration-500" style={{ width: `${examGrowth}%` }} />
            </div>
            <div className="text-[10.5px] text-white/75 mt-1.5">{doneCount}/{chapters.length} · {examGrowth}%</div>
          </div>
        </div>
      </section>

      {/* KPI Strip (dark-mode safe!) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Active Today', val: `${todayMin}m`, sub: `Goal: ${profile.daily_goal_min}m`, icon: Clock, col: 'text-[#141414] bg-black/5 dark:text-slate-200 dark:bg-white/10' },
          { label: 'Study Streak', val: `${streak}d`, sub: `${profile.xp} XP earned`, icon: Flame, col: 'text-amber-700 bg-amber-100/70 dark:text-amber-300 dark:bg-amber-950/50' },
          { label: 'Completed', val: `${pct}%`, sub: `${doneCount} of ${chapters.length}`, icon: CheckCircle2, col: 'text-emerald-700 bg-emerald-100/70 dark:text-emerald-300 dark:bg-emerald-950/50' },
          { label: 'PYQ Bank', val: `${counts.prelims + counts.mains}`, sub: `${counts.modelAnswers} answers`, icon: Award, col: 'text-indigo-700 bg-indigo-100/70 dark:text-indigo-300 dark:bg-indigo-950/50' }
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="tc-surface rounded-xl p-4 flex items-center gap-3 shadow-sm">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.col}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xl font-extrabold tc-ink leading-tight">{k.val}</div>
                <div className="text-[11px] font-bold tc-muted">{k.label}</div>
                <div className="text-[10px] tc-muted truncate">{k.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Exam Tracks Switcher */}
      <section>
        <h2 className="font-serif text-lg font-bold tc-ink mb-3">Exam Tracks</h2>
        <div className="grid sm:grid-cols-2 gap-3.5">
          {exams.map(ex => {
            const active = ex.id === exam.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExam(ex.id)}
                className={`p-4 rounded-xl border text-left transition ${
                  active
                    ? 'tc-surface border-[#0b2545] ring-2 ring-[#0b2545]/15 shadow-sm'
                    : 'tc-surface tc-border hover:border-[#0b2545]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-serif font-bold text-base tc-ink">{ex.title}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    active ? 'bg-[#0b2545] text-white' : 'bg-slate-200 dark:bg-slate-700 tc-muted'
                  }`}>
                    {active ? 'Active' : ex.badge}
                  </span>
                </div>
                <p className="text-xs tc-muted leading-relaxed">{ex.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Papers Progress Grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-lg font-bold tc-ink">{exam.title} Papers</h2>
          <span className="text-xs tc-muted">Paper → Subject → Unit · Chronological</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {papers.map(p => {
            const list = chapters.filter(c => c.paper_id === p.id);
            const d = list.filter(c => state.userNotes[c.id]?.is_completed).length;
            const pp = list.length ? Math.round((d / list.length) * 100) : 0;
            const first = list[0];
            return (
              <button
                key={p.id}
                type="button"
                disabled={!first}
                onClick={() => first && onSelectChapter(first.id)}
                className="tc-surface rounded-xl p-4 text-left border tc-border hover:border-[#0b2545] hover:shadow-md transition flex flex-col gap-2.5 group"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#0b2545]/10 text-[#0b2545] dark:bg-blue-900/40 dark:text-blue-200 text-xs font-extrabold">
                    {p.code}
                  </span>
                  <span className="text-xs font-bold text-[#c96a08]">{pp}%</span>
                </div>
                <div>
                  <div className="font-serif font-bold text-sm tc-ink group-hover:text-[#0b2545]">{p.title}</div>
                  <div className="text-[11px] tc-muted line-clamp-2 mt-0.5">{p.description}</div>
                </div>
                <div className="mt-auto space-y-1.5">
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div className="h-full rounded-full bg-[#0b2545]" style={{ width: `${pp}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] tc-muted">
                    <span>{d} / {list.length} chapters</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-[#0b2545] dark:text-amber-400">
                      Open <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Study Reminders */}
      <section className="tc-surface rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold tc-ink leading-tight">Daily Study Reminders</h2>
              <p className="text-[11px] tc-muted">Saved locally on this device to keep your streak alive</p>
            </div>
          </div>
          <span className="text-[11px] font-bold tc-muted">
            {reminders.filter(r => r.done).length}/{reminders.length} done
          </span>
        </div>

        <form onSubmit={addReminder} className="flex flex-col sm:flex-row gap-2">
          <input
            value={newRemText}
            onChange={e => setNewRemText(e.target.value)}
            placeholder="e.g. Revise Modern History timeline..."
            className="flex-1 min-h-[38px] px-3 py-1.5 text-xs rounded-xl border tc-border tc-surface-alt tc-ink focus:outline-none focus:border-[#0b2545]"
          />
          <div className="flex gap-2">
            <input
              type="time"
              value={newRemTime}
              onChange={e => setNewRemTime(e.target.value)}
              className="min-h-[38px] px-2.5 py-1.5 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-xs font-bold transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {reminders.map(r => (
            <div key={r.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl tc-surface-alt border tc-border">
              <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={r.done}
                  onChange={() => setReminders(prev => prev.map(x => x.id === r.id ? { ...x, done: !x.done } : x))}
                  className="w-4 h-4 accent-[#0b2545] rounded shrink-0"
                />
                <span className={`text-xs truncate ${r.done ? 'line-through tc-muted' : 'tc-ink font-medium'}`}>
                  {r.text}
                </span>
              </label>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-[10px] font-bold tc-muted">
                  {r.time}
                </span>
                <button
                  type="button"
                  aria-label="Delete reminder"
                  onClick={() => setReminders(prev => prev.filter(x => x.id !== r.id))}
                  className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30 text-slate-400 hover:text-red-600 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
