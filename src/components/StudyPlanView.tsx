import React, { useCallback, useMemo, useState } from 'react';
import { marked } from 'marked';
import { ArrowRight, BookOpen, Check, Compass, Clock, GraduationCap, Loader2, Sparkles, Target, X } from 'lucide-react';
import type { Exam } from '../types';
import { api } from '../services/api';

const sanitizePlanHtml = (html: string) => {
  if (typeof document === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach(el => el.remove());
  doc.querySelectorAll('*').forEach(el => {
    Array.from(el.attributes).forEach(attr => {
      const name = attr.name.toLowerCase();
      if (/^on/.test(name)) el.removeAttribute(attr.name);
      if ((name === 'href' || name === 'src') && /^\s*(javascript|data|vbscript):/i.test(attr.value)) el.removeAttribute(attr.name);
    });
  });
  return doc.body.innerHTML;
};

const BOOK_GROUPS = [
  { key: 'ncert', label: 'NCERT Foundation', desc: 'Class 6–12 NCERTs for strong basics' },
  { key: 'standard', label: 'Standard Reference Books', desc: 'Laxmikanth, Spectrum, Bipan Chandra, Goh Cheng Leong, etc.' },
  { key: 'mixed', label: 'Mixed (NCERT + Standard)', desc: 'Balanced mix of NCERTs and standard references' },
  { key: 'notes', label: 'Coaching / Topper Notes', desc: 'Reliable coaching notes and compiled topper materials' }
];

const PHASES = [
  { key: 'foundation', label: 'Foundation', desc: 'Starting from scratch — build concepts' },
  { key: 'build', label: 'Build', desc: 'Have basics, now deepen subject grip' },
  { key: 'revision', label: 'Revision & Mocks', desc: 'Close to exam — revise + full mocks' }
];

interface Props {
  exam: Exam;
  exams: Exam[];
  profile?: { name?: string; daily_goal_min?: number; target_date?: string; exam_id?: string };
  onNavigate?: (r: string) => void;
  onSavePlan?: (markdown: string) => Promise<void>;
}

function stepPercent(step: number, total: number) {
  return Math.round((step / total) * 100);
}

export function StudyPlanView({ exam, exams, profile, onNavigate, onSavePlan }: Props) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    examId: profile?.exam_id || exam.id,
    targetDate: profile?.target_date || '',
    dailyHours: Math.round(Math.max(1, Math.min(8, (profile?.daily_goal_min || 120) / 60))),
    bookPreference: 'mixed',
    weakSubjects: '',
    strongSubjects: '',
    examPhase: 'foundation'
  });
  const [plan, setPlan] = useState('');
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);

  const totalSteps = 4;
  const currentExam = exams.find(e => e.id === form.examId) || exam;

  const handleChange = useCallback((k: string, v: string | number) => {
    setForm(f => ({ ...f, [k]: v }));
  }, []);

  const generatePlan = async () => {
    setErr('');
    setLoading(true);
    try {
      const res = await api.aiStudyPlan({
        examId: form.examId,
        targetDate: form.targetDate || undefined,
        dailyHours: Number(form.dailyHours),
        bookPreference: form.bookPreference,
        weakSubjects: form.weakSubjects || undefined,
        strongSubjects: form.strongSubjects || undefined,
        examPhase: form.examPhase
      });
      setPlan(res.planMarkdown);
      setProvider(res.provider);
      setStep(3);
    } catch (e: any) {
      setErr(e.message || 'Could not generate plan. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!plan) return;
    try {
      await onSavePlan?.(plan);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setErr(e.message || 'Could not save plan.');
    }
  };

  const planHtml = useMemo(() => sanitizePlanHtml(marked.parse(plan) as string), [plan]);

  const progressBar = (label: string, pct: number) => (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="tc-muted uppercase tracking-wider">{label}</span>
        <span className="text-[#0b2545] font-bold">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-[#0b2545] to-[#c96a08] transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );

  // ---- STEP 0: Intro ----
  if (step === 0) {
    return (
      <div className="space-y-6 pb-12">
        <section className="tc-surface rounded-2xl p-6 sm:p-8 shadow-sm text-center border tc-border">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#0b2545]/10 border border-[#0b2545]/20 flex items-center justify-center mb-4">
            <Compass className="w-7 h-7 text-[#c96a08]" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tc-ink mb-2">Topper Compass Study Plan</h1>
          <p className="tc-soft text-sm max-w-md mx-auto leading-relaxed">
            Get a personalized, day-wise study plan for <strong>{currentExam.title}</strong>. Answer a few quick questions and we'll assign standard book resources + a phased schedule built backward from your exam date.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <button type="button" onClick={() => setStep(1)} className="px-6 py-2.5 rounded-xl bg-[#0b2545] text-white text-xs font-bold hover:bg-[#133256] transition inline-flex items-center gap-2">
              <ArrowRight className="w-4 h-4" /> Begin Setup
            </button>
            {onNavigate && (
              <button type="button" onClick={() => onNavigate('home')} className="px-4 py-2.5 rounded-xl border tc-border tc-surface-alt tc-ink text-xs font-semibold hover:border-[#0b2545] transition">
                Skip for now
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // ---- STEP 1: Questions ----
  if (step === 1) {
    return (
      <div className="space-y-6 pb-12">
        <section className="tc-surface rounded-2xl p-6 sm:p-8 shadow-sm border tc-border">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tc-muted">Questionnaire {stepPercent(step, totalSteps)}%</p>
              <h2 className="font-serif text-xl sm:text-2xl font-bold tc-ink">Tell us about your preparation</h2>
            </div>
            {progressBar('Progress', stepPercent(step, totalSteps))}
          </div>

          <form onSubmit={e => e.preventDefault()} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted block mb-1.5">Target Exam</span>
                <select
                  value={form.examId}
                  onChange={e => handleChange('examId', e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                >
                  {exams.map(ex => (
                    <option key={ex.id} value={ex.id}>{ex.title}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted block mb-1.5">Target Exam Date</span>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={e => handleChange('targetDate', e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted block mb-1.5">Daily Study Hours</span>
                <select
                  value={String(form.dailyHours)}
                  onChange={e => handleChange('dailyHours', Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(h => (
                    <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''} / day</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted block mb-1.5">Exam Phase</span>
                <select
                  value={form.examPhase}
                  onChange={e => handleChange('examPhase', e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                >
                  {PHASES.map(p => (
                    <option key={p.key} value={p.key}>{p.label} — {p.desc}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold uppercase tc-muted block mb-1.5">Standard Book Preference</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BOOK_GROUPS.map(g => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => handleChange('bookPreference', g.key)}
                    className={`p-3 rounded-xl border text-left transition ${
                      form.bookPreference === g.key
                        ? 'bg-[#0b2545]/10 border-[#0b2545] text-[#0b2545]'
                        : 'tc-surface-alt tc-border tc-soft hover:border-[#0b2545]'
                    }`}
                  >
                    <div className="font-bold tc-ink text-sm">{g.label}</div>
                    <div className="text-[10px] tc-muted mt-0.5">{g.desc}</div>
                  </button>
                ))}
              </div>
            </label>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted block mb-1.5">Weak Subjects (optional)</span>
                <input
                  value={form.weakSubjects}
                  onChange={e => handleChange('weakSubjects', e.target.value)}
                  placeholder="e.g. Economy, Ethics"
                  className="w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tc-muted block mb-1.5">Strong Subjects (optional)</span>
                <input
                  value={form.strongSubjects}
                  onChange={e => handleChange('strongSubjects', e.target.value)}
                  placeholder="e.g. History, Polity"
                  className="w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
                />
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={generatePlan}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-xs font-bold disabled:opacity-60 transition"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                Generate My Plan
              </button>
            </div>
          </form>
        </section>
        {err && <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">{err}</div>}
      </div>
    );
  }

  // ---- STEP 2: Generating ----
  if (step === 2) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-[400px] tc-muted">
        <Loader2 className="w-10 h-10 animate-spin text-[#c96a08]" />
        <div className="font-serif font-bold text-lg tc-ink">Building your Topper Compass plan…</div>
        <p className="text-xs max-w-xs text-center">Assigning standard book resources &amp; phased schedule.</p>
      </div>
    );
  }

  // ---- STEP 3: Result ----
  return (
    <div className="space-y-6 pb-12">
      <section className="tc-surface rounded-2xl p-6 sm:p-8 shadow-sm border tc-border space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tc-muted">Your Plan · Step {stepPercent(step, totalSteps)}%</p>
            <h1 className="font-serif text-xl sm:text-2xl font-bold tc-ink">Personalized Study Plan</h1>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold mt-2 ${
              provider === 'Offline Preview' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
            }`}>
              <Sparkles className="w-3 h-3" /> {provider === 'Offline Preview' ? 'Offline Preview · Personalized Template' : `AI-generated · ${provider}`}
            </span>
          </div>
          <button type="button" onClick={() => setStep(0)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4 tc-muted" />
          </button>
        </div>

        <div className="prose prose-sm tc-ink max-w-none leading-relaxed" dangerouslySetInnerHTML={{ __html: planHtml }} />

        <div className="flex gap-3 pt-4">
          <button type="button" disabled={!plan || saved} onClick={handleSave} className="flex-1 px-4 py-2.5 rounded-xl bg-[#0b2545] text-white text-xs font-bold disabled:opacity-60 transition">
            {saved ? <><Check className="w-3.5 h-3.5" /> Saved to SQLite</> : <><BookOpen className="w-3.5 h-3.5" /> Save Plan</>}
          </button>
          <button type="button" onClick={() => setStep(1)} className="px-4 py-2.5 rounded-xl border tc-border tc-surface-alt tc-ink text-xs font-semibold hover:border-[#0b2545] transition">
            Edit Answers
          </button>
        </div>
      </section>
    </div>
  );
}
