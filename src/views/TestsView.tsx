import React, { useEffect, useMemo, useState } from 'react';
import { marked as md } from 'marked';
import { ArrowLeft, CheckCircle2, ClipboardList, Flag, Layers, Play, Printer, RotateCcw, Sparkles } from 'lucide-react';
import type { MainsPYQ, ModelAnswer, PrelimsPYQ, Profile } from '../types';
import { api } from '../services/api';
import { printTestPaper } from '../components/BookletPrintEngine';

interface Props {
  profile: Profile;
  onSubmitted: () => void;
}

const shuffle = <T,>(arr: T[]) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function TestsView({ profile, onSubmitted }: Props) {
  const [bank, setBank] = useState<{ prelims: PrelimsPYQ[]; mains: MainsPYQ[]; answers: ModelAnswer[] } | null>(null);
  const [activeTest, setActiveTest] = useState<{
    key: string;
    name: string;
    kind: 'prelims' | 'mains';
    items: any[];
  } | null>(null);
  const [mode, setMode] = useState<'prelims' | 'mains'>('prelims');
  const [subject, setSubject] = useState('All');
  const [size, setSize] = useState(15);
  const [keyedOnly, setKeyedOnly] = useState(true);

  useEffect(() => {
    api.getTestBank().then(setBank);
  }, []);

  const years = useMemo(() => {
    if (!bank) return [];
    const m: Record<string, { total: number; keyed: number }> = {};
    for (const q of bank.prelims) {
      if (!/^\d{4}$/.test(q.year_label)) continue;
      m[q.year_label] ??= { total: 0, keyed: 0 };
      m[q.year_label].total++;
      if (q.answer_idx >= 0) m[q.year_label].keyed++;
    }
    return Object.entries(m).sort((a, b) => Number(b[0]) - Number(a[0]));
  }, [bank]);

  const preSubs = useMemo(() => [...new Set(bank?.prelims.map(q => q.subject || 'General / Mixed').filter(Boolean) || [])].sort(), [bank]);
  const mainSubs = useMemo(() => [...new Set(bank?.mains.map(q => q.subject || 'General').filter(Boolean) || [])].sort(), [bank]);

  // Uniform GS 1 / GS 2 / GS 3 / GS 4 Paper-wise Sectional Map (ensures parity across ALL GS papers!)
  const GS_PAPER_SUBJECTS: Record<string, string[]> = {
    'GS 1': ['Indian Art and Culture', 'Modern Indian History', 'World History', 'Indian Society', 'Geography'],
    'GS 2': ['Polity and Constitution', 'Governance', 'Social Justice', 'International Relations'],
    'GS 3': ['Indian Economy', 'Agriculture and Food Processing', 'Science and Technology', 'Environment and Ecology', 'Disaster Management', 'Internal Security'],
    'GS 4': ['Ethics, Integrity and Aptitude']
  };

  if (!bank) return <div className="py-12 text-center text-sm tc-muted">Loading PYQ archive from SQLite…</div>;

  if (activeTest) {
    return (
      <TestRunner
        test={activeTest}
        answers={bank.answers}
        profileId={profile.id}
        onBack={() => setActiveTest(null)}
        onSubmitted={onSubmitted}
      />
    );
  }

  const startCustom = () => {
    if (mode === 'prelims') {
      const pool = bank.prelims.filter(q => (subject === 'All' || q.subject === subject) && (!keyedOnly || q.answer_idx >= 0));
      setActiveTest({
        key: `custom:pre:${subject}:${size}`,
        name: `Custom Prelims · ${subject} (${size} Qs)`,
        kind: 'prelims',
        items: shuffle(pool).slice(0, size)
      });
    } else {
      const pool = bank.mains.filter(q => subject === 'All' || q.subject === subject);
      setActiveTest({
        key: `custom:main:${subject}:${size}`,
        name: `Custom Mains · ${subject} (${size} Qs)`,
        kind: 'mains',
        items: shuffle(pool).slice(0, Math.min(10, size))
      });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="tc-surface rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-[#c96a08]" />
            Mock Tests &amp; PYQ Hub
          </h1>
          <p className="text-xs sm:text-sm tc-muted mt-1">
            {bank.prelims.length} Prelims MCQs · {bank.mains.length} Mains questions · {bank.answers.length} structured model answers — results saved directly to SQLite.
          </p>
        </div>

        <div className="grid sm:grid-cols-4 gap-3 items-end pt-2 border-t tc-border">
          <div>
            <span className="text-[11px] font-bold uppercase tc-muted block mb-1">Mode</span>
            <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
              {(['prelims', 'mains'] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMode(m); setSubject('All'); }}
                  className={`py-1.5 text-xs font-bold rounded-md capitalize ${mode === m ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tc-muted block mb-1">Subject</span>
            <select value={subject} onChange={e => setSubject(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink">
              <option value="All">All Subjects</option>
              {(mode === 'prelims' ? preSubs : mainSubs).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tc-muted block mb-1">Questions</span>
            <select value={size} onChange={e => setSize(Number(e.target.value))} className="w-full px-3 py-2 text-xs rounded-lg border tc-border tc-surface tc-ink">
              {(mode === 'prelims' ? [10, 15, 25, 50] : [3, 5, 10]).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={startCustom}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-xs font-bold"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Launch Mock
          </button>
        </div>

        {mode === 'prelims' && (
          <label className="inline-flex items-center gap-2 text-xs tc-muted cursor-pointer">
            <input type="checkbox" checked={keyedOnly} onChange={e => setKeyedOnly(e.target.checked)} />
            Only include questions with answer keys
          </label>
        )}
      </div>

      {/* Prelims Papers by Year (All Past 15 Years: 2011–2025) */}
      <section className="tc-surface rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-serif font-bold text-lg tc-ink">Prelims PYQ Papers (Past 15 Years: 2011–2025)</h2>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            {years.length} Years · {bank.prelims.length} Qs
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {years.map(([y, info]) => {
            const items = bank.prelims.filter(q => q.year_label === y);
            return (
              <div key={y} className="p-3 rounded-xl border tc-border tc-surface-alt hover:border-[#0b2545] transition flex flex-col justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTest({ key: `pre:${y}`, name: `Prelims ${y}`, kind: 'prelims', items })}
                  className="text-left"
                >
                  <div className="font-bold text-sm tc-ink">{y}</div>
                  <div className="text-[11px] tc-muted">{info.total} Qs · {info.keyed} keyed</div>
                </button>
                <button
                  type="button"
                  onClick={() => printTestPaper({ title: `UPSC Prelims PYQ ${y}`, kind: 'prelims', items, includeAnswers: true })}
                  className="inline-flex items-center justify-center gap-1 py-1 rounded-lg border tc-border tc-surface text-[10px] font-bold tc-soft hover:border-[#0b2545]"
                  title={`Download ${y} Prelims PDF`}
                >
                  <Printer className="w-3 h-3" /> PDF
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Paper-Wise Sectional Tests (Equal Parity: GS 1, GS 2, GS 3, GS 4 — Prelims + Mains!) */}
      <section className="tc-surface rounded-2xl p-4 sm:p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif font-bold text-lg tc-ink flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#c96a08]" /> GS Paper-Wise Sectional Tests
          </h2>
          <span className="text-[11px] font-bold tc-muted">Uniform Prelims &amp; Mains coverage</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {Object.entries(GS_PAPER_SUBJECTS).map(([gs, subs]) => {
            const prePool = bank.prelims.filter(q => subs.includes(q.subject));
            const mainPool = bank.mains.filter(q => q.paper === gs);
            return (
              <div key={gs} className="p-3.5 rounded-xl border tc-border tc-surface-alt flex flex-col justify-between gap-2.5">
                <div>
                  <div className="font-bold text-sm tc-ink">{gs}</div>
                  <div className="text-[11px] tc-muted mt-0.5">{prePool.length} Prelims · {mainPool.length} Mains</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {prePool.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTest({ key: `sec-gs-pre:${gs}`, name: `${gs} Prelims Sectional`, kind: 'prelims', items: shuffle(prePool).slice(0, 25) })}
                      className="flex-1 px-2 py-1.5 rounded-lg bg-[#0A0A0A] text-white text-[10.5px] font-bold"
                    >
                      Prelims
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTest({ key: `sec-gs-main:${gs}`, name: `${gs} Mains Sectional`, kind: 'mains', items: shuffle(mainPool).slice(0, 8) })}
                    className="flex-1 px-2 py-1.5 rounded-lg bg-[#c96a08] text-white text-[10.5px] font-bold"
                  >
                    Mains (AI)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subject-Wise Sectional Tests (Prelims Drills + PDF Download) */}
      <section className="tc-surface rounded-2xl p-4 sm:p-6 shadow-sm">
        <h2 className="font-serif font-bold text-lg tc-ink flex items-center gap-2 mb-3">
          <Layers className="w-5 h-5 text-[#c96a08]" /> Subject Sectional Tests
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {preSubs.map(sub => {
            const items = bank.prelims.filter(q => (q.subject || 'General / Mixed') === sub);
            return (
              <div key={sub} className="p-3.5 rounded-xl border tc-border tc-surface-alt flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-xs sm:text-sm tc-ink truncate">{sub}</div>
                  <div className="text-[11px] tc-muted">{items.length} PYQs available</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTest({ key: `sec:${sub}`, name: `Sectional · ${sub}`, kind: 'prelims', items: shuffle(items).slice(0, 25) })}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0b2545] text-white text-[11px] font-bold"
                  >
                    Start
                  </button>
                  <button
                    type="button"
                    onClick={() => printTestPaper({ title: `Sectional Test — ${sub}`, kind: 'prelims', items: items.slice(0, 40), includeAnswers: true })}
                    className="p-1.5 rounded-lg border tc-border tc-surface tc-soft hover:border-[#0b2545]"
                    title={`Print ${sub} Sectional PDF`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mains by GS Paper (ALL Years, No Cap + PDF Download) */}
      <section className="tc-surface rounded-2xl p-4 sm:p-6 shadow-sm">
        <h2 className="font-serif font-bold text-lg tc-ink mb-3">Mains PYQs by GS Paper (All Available Years + AI Evaluator)</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {['GS 1', 'GS 2', 'GS 3', 'GS 4'].map(gs => {
            const gsQs = bank.mains.filter(q => q.paper === gs);
            const yrs = [...new Set(gsQs.map(q => q.year_label))].sort().reverse();
            return (
              <div key={gs} className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm tc-ink">{gs} <span className="text-xs font-normal tc-muted">({gsQs.length} Qs)</span></div>
                  <button
                    type="button"
                    onClick={() => printTestPaper({ title: `UPSC Mains ${gs} PYQ Compilation`, kind: 'mains', items: gsQs, includeAnswers: false })}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border tc-border tc-surface text-[10px] font-bold tc-soft hover:border-[#0b2545]"
                  >
                    <Printer className="w-3 h-3" /> All PDF
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {yrs.map(y => (
                    <button
                      key={y}
                      type="button"
                      onClick={() =>
                        setActiveTest({
                          key: `main:${gs}:${y}`,
                          name: `Mains ${gs} · ${y}`,
                          kind: 'mains',
                          items: gsQs.filter(q => q.year_label === y)
                        })
                      }
                      className="px-2.5 py-1 rounded-lg border tc-border tc-surface text-xs font-semibold tc-ink hover:border-[#0b2545]"
                    >
                      {y} ({gsQs.filter(q => q.year_label === y).length})
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function TestRunner({
  test, answers, profileId, onBack, onSubmitted
}: {
  test: { key: string; name: string; kind: 'prelims' | 'mains'; items: any[] };
  answers: ModelAnswer[];
  profileId: string;
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [resp, setResp] = useState<Record<number, any>>({});
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [elim, setElim] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showAns, setShowAns] = useState(false);
  const [aiEval, setAiEval] = useState<Record<number, { text: string; provider: string }>>({});
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState('');

  const handleEvaluateMains = async () => {
    const outline = String(resp[idx] || '').trim();
    if (!outline) {
      setAiErr('Write a brief answer outline or points first.');
      return;
    }
    setAiBusy(true);
    setAiErr('');
    try {
      const res = await api.aiEvaluateMains(q.question, outline, 'UPSC CSE');
      setAiEval(prev => ({ ...prev, [idx]: { text: res.evaluation, provider: res.provider || 'AI Evaluator' } }));
    } catch (e: any) {
      setAiErr(e.message || 'Evaluation failed.');
    } finally {
      setAiBusy(false);
    }
  };
  const [sec, setSec] = useState(0);

  useEffect(() => {
    if (submitted) return;
    const t = setInterval(() => setSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [submitted]);

  const q = test.items[idx];
  const isPre = test.kind === 'prelims';
  if (!q) return null;

  const keyed = isPre ? test.items.map((x, i) => [x.answer_idx, resp[i]]).filter(x => x[0] >= 0) : [];
  const correct = keyed.filter(x => x[1] === x[0]).length;
  const wrong = keyed.filter(x => x[1] !== undefined && x[1] !== x[0]).length;
  const skipped = test.items.length - Object.values(resp).filter(v => v !== undefined && v !== '').length;
  const score = Number((correct * 2 - (wrong * 2) / 3).toFixed(2));
  const modelSol = !isPre ? answers.find(a => String(q.question).replace(/^["“\s]+/, '').startsWith(a.prefix)) : null;

  const submit = async () => {
    if (!confirm('Submit test and record score in SQLite analytics?')) return;
    setSubmitted(true);
    await api.submitTest({
      profileId,
      testKey: test.key,
      testName: test.name,
      kind: test.kind,
      correct,
      wrong,
      skipped,
      score,
      maxScore: keyed.length * 2,
      durationSec: sec,
      answers: resp
    });
    onSubmitted();
  };

  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-4 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs font-semibold tc-muted hover:tc-ink">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Tests Hub
          </button>
          <h1 className="font-serif text-xl font-bold tc-ink mt-1">{test.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => printTestPaper({ title: test.name, kind: test.kind, items: test.items, includeAnswers: false })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border tc-border tc-surface text-xs font-semibold tc-soft hover:border-[#0b2545]"
          >
            <Printer className="w-3.5 h-3.5" /> Paper PDF
          </button>
          {isPre && (
            <button
              type="button"
              onClick={() => printTestPaper({ title: `${test.name} (With Answer Key)`, kind: test.kind, items: test.items, includeAnswers: true })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border tc-border tc-surface text-xs font-semibold tc-soft hover:border-[#0b2545]"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-600" /> Key PDF
            </button>
          )}
          <span className="px-3 py-1 rounded-full tc-surface border tc-border font-mono text-sm font-bold text-[#0b2545] dark:text-amber-300">
            {mmss(sec)}
          </span>
        </div>
      </div>

      {submitted && isPre && (
        <div className="rounded-2xl p-5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">Net Prelims Score</div>
            <div className="font-serif text-3xl font-bold tc-ink">{score} / {keyed.length * 2}</div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-full bg-emerald-700 text-white">✓ Correct: {correct}</span>
            <span className="px-2.5 py-1 rounded-full bg-red-600 text-white">✗ Wrong: {wrong}</span>
            <span className="px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-700 tc-ink">Skipped: {skipped}</span>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_240px] gap-4 items-start">
        <div className="tc-surface rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b tc-border pb-2.5 text-xs">
            <span className="font-bold text-[#0b2545] dark:text-amber-400">
              Question {idx + 1} of {test.items.length}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 tc-soft font-semibold">
              {isPre ? q.subject : `${q.marks} marks · ${q.topic}`}
            </span>
          </div>

          <p className="whitespace-pre-line font-serif text-sm sm:text-base tc-ink leading-relaxed">{q.question}</p>

          {isPre ? (
            <div className="space-y-2">
              {q.options.map((opt: string, oi: number) => {
                const ek = `${idx}:${oi}`;
                const isElim = !!elim[ek];
                const isSel = resp[idx] === oi;
                const isRight = submitted && q.answer_idx === oi;
                const isWrong = submitted && isSel && q.answer_idx >= 0 && q.answer_idx !== oi;
                return (
                  <div key={oi} className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={submitted}
                      onClick={() => setResp(r => ({ ...r, [idx]: r[idx] === oi ? undefined : oi }))}
                      className={`flex-1 p-3 rounded-xl border text-left text-xs sm:text-sm flex items-start gap-2.5 transition ${
                        isRight
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-semibold dark:bg-emerald-950/40 dark:text-emerald-200'
                          : isWrong
                          ? 'bg-red-50 border-red-600 text-red-950 dark:bg-red-950/40 dark:text-red-200'
                          : isSel
                          ? 'bg-[#0b2545]/10 border-[#0b2545] tc-ink font-semibold'
                          : 'tc-surface tc-border hover:border-[#0b2545]'
                      } ${isElim && !submitted ? 'opacity-40 line-through' : ''}`}
                    >
                      <span className="w-6 h-6 rounded-md bg-slate-200/80 dark:bg-slate-700 flex items-center justify-center text-xs font-bold shrink-0">
                        {'ABCD'[oi]}
                      </span>
                      <span>{opt}</span>
                    </button>
                    {!submitted && (
                      <button
                        type="button"
                        onClick={() => setElim(e => ({ ...e, [ek]: !e[ek] }))}
                        className={`w-9 rounded-xl border text-sm font-bold ${isElim ? 'border-red-400 text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-300' : 'tc-border tc-surface-alt tc-muted'}`}
                        title="Eliminate option"
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}
              {submitted && (
                <div className="p-3 rounded-xl tc-surface-alt border tc-border text-xs tc-soft">
                  {q.answer_idx >= 0 ? `Key: ${'ABCD'[q.answer_idx]}. ${q.explanation || ''}` : 'No key stored for this item.'}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={8}
                value={resp[idx] || ''}
                onChange={e => setResp(r => ({ ...r, [idx]: e.target.value }))}
                placeholder="Write a crisp Intro → Sub-headed Body → Visual Flow → Way Forward…"
                className="w-full p-3 rounded-xl border tc-border tc-surface tc-ink text-sm"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs tc-muted">
                <span>{(resp[idx] || '').trim() ? (resp[idx] || '').trim().split(/\s+/).length : 0} words</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={handleEvaluateMains}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c96a08] hover:bg-[#9a4a0a] text-white text-xs font-bold disabled:opacity-50 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiBusy ? 'Evaluating…' : 'Evaluate with AI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAns(s => !s)}
                    className="font-bold text-[#0b2545] dark:text-amber-400 hover:underline"
                  >
                    {showAns ? 'Hide Model Answer' : modelSol ? 'Show Model Answer' : 'Answer Blueprint'}
                  </button>
                </div>
              </div>
              {aiErr && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
                  {aiErr}
                </div>
              )}
              {aiEval[idx] && (
                <div className="p-4 rounded-xl border border-[#0b2545]/25 dark:border-blue-800 bg-[#eef2f7]/70 dark:bg-blue-950/25 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#0b2545] dark:text-amber-300">
                    <span className="inline-flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#c96a08]" /> AI Mains Feedback</span>
                    <span className="tc-muted normal-case font-medium">{aiEval[idx].provider}</span>
                  </div>
                  <div
                    className="tc-prose text-xs sm:text-sm leading-relaxed overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: md.parse(aiEval[idx].text) as string }}
                  />
                </div>
              )}
              {showAns && (
                <div className="p-4 rounded-xl border tc-border tc-surface-alt text-xs sm:text-sm space-y-2 leading-relaxed">
                  {modelSol ? (
                    <>
                      <p><strong>Intro:</strong> <span dangerouslySetInnerHTML={{ __html: modelSol.intro }} /></p>
                      <div dangerouslySetInnerHTML={{ __html: modelSol.body }} />
                      <p><strong>Conclusion:</strong> <span dangerouslySetInnerHTML={{ __html: modelSol.conclusion }} /></p>
                      {modelSol.diagram_flow && (
                        <div className="pt-2 border-t tc-border font-semibold text-[#0b2545] dark:text-amber-300">
                          Diagram: {modelSol.diagram_flow.split('>').join(' → ')}
                        </div>
                      )}
                    </>
                  ) : (
                    <p>Structure: Define core term (2 lines) → Address every directive with Indian examples &amp; Articles → Flow diagram → Balanced way forward.</p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-3 border-t tc-border">
            <button type="button" disabled={idx === 0} onClick={() => { setIdx(i => i - 1); setShowAns(false); }} className="px-3 py-1.5 rounded-lg border tc-border text-xs font-semibold disabled:opacity-40">← Prev</button>
            <button type="button" disabled={idx >= test.items.length - 1} onClick={() => { setIdx(i => i + 1); setShowAns(false); }} className="px-3 py-1.5 rounded-lg bg-[#0b2545] text-white text-xs font-semibold disabled:opacity-40">Next →</button>
            <button type="button" onClick={() => setMarked(m => ({ ...m, [idx]: !m[idx] }))} className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold ${marked[idx] ? 'bg-amber-100 border-amber-400 text-amber-900' : 'tc-border tc-soft'}`}>
              <Flag className="w-3.5 h-3.5" /> {marked[idx] ? 'Marked' : 'Mark review'}
            </button>
          </div>
        </div>

        <aside className="tc-surface rounded-2xl p-4 shadow-sm space-y-3 lg:sticky lg:top-[76px]">
          <div className="text-xs font-extrabold uppercase tracking-wider tc-muted">Question Palette</div>
          <div className="grid grid-cols-5 gap-1.5 max-h-80 overflow-y-auto tc-scroll">
            {test.items.map((x, j) => {
              const has = resp[j] !== undefined && resp[j] !== '';
              const ok = submitted && isPre && x.answer_idx >= 0 && resp[j] === x.answer_idx;
              const bad = submitted && isPre && x.answer_idx >= 0 && has && resp[j] !== x.answer_idx;
              return (
                <button
                  key={j}
                  type="button"
                  onClick={() => { setIdx(j); setShowAns(false); }}
                  className={`h-8 rounded-md text-xs font-bold border transition ${
                    ok ? 'bg-emerald-700 text-white border-emerald-700'
                      : bad ? 'bg-red-600 text-white border-red-600'
                      : has ? 'bg-[#0b2545] text-white border-[#0b2545]'
                      : 'tc-surface-alt tc-border tc-soft'
                  } ${marked[j] ? 'ring-2 ring-amber-500' : ''} ${j === idx ? 'outline outline-2 outline-offset-1 outline-[#c96a08]' : ''}`}
                >
                  {j + 1}
                </button>
              );
            })}
          </div>
          {isPre && !submitted && (
            <button type="button" onClick={submit} className="w-full py-2 rounded-xl bg-[#c96a08] hover:bg-[#9a4a0a] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Submit &amp; Score
            </button>
          )}
          <button
            type="button"
            onClick={() => { setResp({}); setMarked({}); setElim({}); setSubmitted(false); setSec(0); setIdx(0); }}
            className="w-full py-1.5 rounded-lg border tc-border text-xs font-semibold tc-muted inline-flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Restart
          </button>
        </aside>
      </div>
    </div>
  );
}
