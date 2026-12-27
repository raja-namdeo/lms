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
      {/* Modern Government-Editorial Welcome Banner with Blue-Screen Image Overlay */}
      <section className="relative rounded-2xl overflow-hidden shadow-md bg-gradient-to-br from-[#0b2545] via-[#11335d] to-[#081b33] text-white">
        <div className="tc-gov-stripe relative z-10" />
        {/* UPSC Beacon / Pillar & Highway Silhouette Overlay */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 320"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.14]"
        >
          <defs>
            <linearGradient id="tcBlueOverlay" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          {/* Abstract Parliament / Pillar Dome */}
          <path d="M520 280 L520 155 Q620 95 720 155 L720 280 Z" fill="url(#tcBlueOverlay)" />
          <rect x="540" y="170" width="16" height="110" fill="#fff" fillOpacity="0.45" />
          <rect x="572" y="170" width="16" height="110" fill="#fff" fillOpacity="0.45" />
          <rect x="604" y="170" width="16" height="110" fill="#fff" fillOpacity="0.45" />
          <rect x="636" y="170" width="16" height="110" fill="#fff" fillOpacity="0.45" />
          <rect x="668" y="170" width="16" height="110" fill="#fff" fillOpacity="0.45" />
          <rect x="505" y="275" width="230" height="14" rx="4" fill="#fff" fillOpacity="0.5" />
          {/* Rising Progress Route / Compass Arcs */}
          <path d="M40 310 Q280 220 500 120" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="6 6" />
          <circle cx="620" cy="86" r="24" fill="none" stroke="#93c5fd" strokeWidth="2" />
          <circle cx="620" cy="86" r="6" fill="#fbbf24" />
        </svg>

        <div className="relative z-10 p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-3">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{exam.title} · {profile.role === 'admin' ? 'Admin Mode' : 'Learner Mode'}</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight">
              Welcome back, {profile.name}
            </h1>
            <p className="text-[11px] uppercase tracking-[0.22em] text-amber-300/90 font-bold mt-1">
              Prepare · Practice · Perform.
            </p>
            <p className="text-sm text-white/80 mt-2 leading-relaxed">
              {exam.subtitle}
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              {firstUnread && (
                <button
                  type="button"
                  onClick={() => onSelectChapter(firstUnread.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#d97706] hover:bg-[#b86206] text-white text-xs sm:text-sm font-bold transition shadow"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Continue: {firstUnread.title.slice(0, 26)}{firstUnread.title.length > 26 ? '…' : ''}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('tests')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition"
              >
                <ClipboardList className="w-4 h-4" /> 15-Yr PYQs
              </button>
              <button
                type="button"
                onClick={() => onNavigate('booklet')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition"
              >
                <FileDown className="w-4 h-4" /> Booklet PDF
              </button>
              {onOpenPomodoro && (
                <button
                  type="button"
                  onClick={onOpenPomodoro}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition"
                >
                  <Timer className="w-4 h-4 text-amber-300" /> Pomodoro
                </button>
              )}
              {onOpenPricing && (
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition"
                >
                  <CreditCard className="w-4 h-4" /> Exam Pass ₹299+
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-5 min-w-[190px]">
            <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">Target Countdown</div>
            <div className="font-serif text-4xl font-bold leading-none mt-1">{daysLeft}</div>
            <div className="text-xs text-white/75 mt-1">days remaining</div>
            <div className="w-full h-2 rounded-full bg-white/20 mt-3 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-500" style={{ width: `${examGrowth}%` }} />
            </div>
            <div className="text-[11px] text-white/85 mt-1.5 font-semibold">Exam Growth: {examGrowth}%</div>
            <div className="text-[10px] text-white/70">{doneCount}/{chapters.length} chapters · {testsPassed} tests passed</div>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Active Today', val: `${todayMin}m`, sub: `Goal: ${profile.daily_goal_min}m`, icon: Clock, col: 'text-[#0b2545] bg-[#eef2f7]' },
          { label: 'Study Streak', val: `${streak}d`, sub: `${profile.xp} XP earned`, icon: Flame, col: 'text-amber-700 bg-amber-50' },
          { label: 'Completed', val: `${pct}%`, sub: `${doneCount} of ${chapters.length}`, icon: CheckCircle2, col: 'text-emerald-700 bg-emerald-50' },
          { label: 'PYQ Bank', val: `${counts.prelims + counts.mains}`, sub: `${counts.modelAnswers} model answers`, icon: Award, col: 'text-indigo-700 bg-indigo-50' }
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
          <span className="text-xs tc-muted">Hybrid Chronological + Thematic Order</span>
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
