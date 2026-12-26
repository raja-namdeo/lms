import React, { useState } from 'react';
import { ArrowRight, Award, BookOpen, CheckCircle2, ShieldCheck } from 'lucide-react';
import { BrandEmblem } from './BrandEmblem';

interface Props {
  enableDefaultLogin: boolean;
  googleEnabled: boolean;
  onDefaultLogin: (role: 'learner' | 'admin') => Promise<void>;
  onGoogleLogin: (email: string, name: string) => Promise<void>;
}

export function LandingPage({ enableDefaultLogin, googleEnabled, onDefaultLogin, onGoogleLogin }: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleDefault = async (role: 'learner' | 'admin') => {
    setBusy(true);
    setErr('');
    try { await onDefaultLogin(role); }
    catch (e: any) { setErr(e.message || 'Login failed'); }
    finally { setBusy(false); }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setErr('');
    try {
      await onGoogleLogin('scholar@toppercompass.local', 'Scholar');
    } catch (e: any) {
      setErr(e.message || 'Google OAuth not configured yet.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:grid lg:grid-cols-[1.2fr_0.8fr] bg-[#FAFAFA] dark:bg-[#0c1320] overflow-x-hidden">
      {/* Left Hero Panel with Blue Overlay Visual */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0b2545] via-[#10325c] to-[#071930] text-white p-6 sm:p-10 lg:p-14 xl:p-16 flex flex-col justify-between">
        {/* Subtle Decorative Blue-Screen Overlay Art */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -right-24 -bottom-24 w-[420px] h-[420px] sm:w-[520px] sm:h-[520px] opacity-[0.09] text-white"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="300" cy="300" r="240" strokeWidth="2" />
          <circle cx="300" cy="300" r="180" strokeWidth="1.5" strokeDasharray="8 8" />
          <circle cx="300" cy="300" r="110" strokeWidth="2" />
          <path d="M300 40 L300 560 M40 300 L560 300" strokeWidth="1.5" />
          <polygon points="300,110 330,270 490,300 330,330 300,490 270,330 110,300 270,270" fill="currentColor" fillOpacity="0.25" stroke="none" />
        </svg>

        <div className="relative z-10 max-w-2xl">
          <div className="h-1 w-24 rounded-full bg-gradient-to-r from-[#d97706] via-white to-[#138808] mb-6 sm:mb-8" />
          <div className="flex items-center gap-3 mb-7 sm:mb-10">
            <BrandEmblem size={42} />
            <div>
              <span className="font-serif text-xl font-bold tracking-tight block leading-none">Toppercompass</span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-amber-300 font-semibold">Structured Exam LMS</span>
            </div>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl xl:text-5xl font-bold leading-[1.14] tracking-tight">
            Built for the top 0.1% — zero clutter, pure ranker focus.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
            Structured UPSC CSE, MPPSC &amp; RRB notes aligned to NCERTs and standard texts, paired with 1,200+ Prelims PYQs, 888 Mains questions, AI Mains Evaluator with maps &amp; tables, Booklet PDF export, and reading thresholds.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-7 max-w-xl">
            {[
              { icon: BookOpen, title: 'Textbook-Grade Notes', sub: 'Hybrid chronological + thematic order' },
              { icon: ShieldCheck, title: 'Human-Verified Content', sub: 'Admin-checked articles & PYQs' },
              { icon: Award, title: 'Reading Threshold Engine', sub: 'Scroll & time unlock PYQ quizzes' },
              { icon: CheckCircle2, title: 'Booklet PDF & .md Export', sub: 'Cover page, TOC & clean A4 print' }
            ].map(f => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="p-3.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 hover:bg-white/15 transition">
                  <Icon className="w-4 h-4 text-amber-300 mb-1.5" />
                  <div className="text-xs font-bold">{f.title}</div>
                  <div className="text-[11px] text-white/75 mt-0.5">{f.sub}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-8 sm:mt-10 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-white/65">
          <span>Portable SQLite LMS · 7-day persistent sessions</span>
          <span>Desktop · Laptop · iPad · Mobile</span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-[#f6f7f9] dark:bg-[#0c1320]">
        <div className="w-full max-w-sm bg-white dark:bg-[#121b2c] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-8 shadow-lg space-y-5">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#0b2545] dark:text-white">Sign in to continue</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your session stays active for <strong>7 days</strong> on this device.
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="w-full min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-white flex items-center justify-center gap-2.5 transition"
          >
            <span className="w-5 h-5 rounded-full bg-[#0b2545] text-white text-[11px] font-bold flex items-center justify-center">G</span>
            <span>{googleEnabled ? 'Continue with Google' : 'Continue with Google (configure .env)'}</span>
          </button>

          {enableDefaultLogin && (
            <>
              <div className="flex items-center gap-3 text-[11px] text-slate-400 uppercase font-semibold">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                <span>Default Login</span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDefault('learner')}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-sm font-bold flex items-center justify-between transition"
                >
                  <span>Enter as Learner</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDefault('admin')}
                  className="w-full min-h-[42px] px-4 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold flex items-center justify-between transition"
                >
                  <span>Enter as Admin (Manage &amp; Verify)</span>
                  <ShieldCheck className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-400 text-center">
                Set <code className="font-mono">ENABLE_DEFAULT_LOGIN=false</code> in <code className="font-mono">.env</code> to disable quick login.
              </p>
            </>
          )}

          {err && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {err}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
