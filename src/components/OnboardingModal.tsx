import React, { useState } from 'react';
import { GraduationCap, Sparkles } from 'lucide-react';
import type { Exam, Profile } from '../types';
import { api } from '../services/api';

interface Props {
  profile: Profile;
  exams: Exam[];
  onDone: (updated: Profile) => void;
}

export function OnboardingModal({ profile, exams, onDone }: Props) {
  const [name, setName] = useState(profile.name || '');
  const [examId, setExamId] = useState(profile.exam_id || exams[0]?.id || 'upsc-cse');
  const [targetDate, setTargetDate] = useState(profile.target_date || '2027-05-23');
  const [dailyGoal, setDailyGoal] = useState(profile.daily_goal_min || 120);
  const [optional, setOptional] = useState(profile.prefs?.optional_subject || 'Sociology');
  const [referralCode, setReferralCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErr('Please enter your name.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const res = await api.completeOnboarding({
        name: name.trim(),
        exam_id: examId,
        target_date: targetDate,
        daily_goal_min: dailyGoal,
        optional_subject: optional,
        referral_code: referralCode.trim() || undefined
      });
      onDone(res.profile);
    } catch (ex: any) {
      setErr(ex.message || 'Could not save preferences.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md tc-surface rounded-2xl border tc-border shadow-2xl overflow-hidden"
      >
        <div className="p-5 bg-[#0b2545] text-white">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3 h-3" /> Welcome to Toppercompass
          </div>
          <h2 className="font-serif text-xl font-bold">Personalise your preparation</h2>
          <p className="text-xs text-white/75 mt-1">
            {profile.email ? `Signed in as ${profile.email} · ` : ''}Prepare · Practice · Perform.
          </p>
        </div>

        <div className="p-5 space-y-3.5">
          <label className="block">
            <span className="text-[11px] font-bold uppercase tc-muted">Your Display Name</span>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="mt-1 w-full px-3 py-2 text-sm rounded-xl border tc-border tc-surface-alt tc-ink"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase tc-muted">Primary Target Exam</span>
            <select
              value={examId}
              onChange={e => {
                setExamId(e.target.value);
                const ex = exams.find(x => x.id === e.target.value);
                if (ex?.target_date) setTargetDate(ex.target_date);
              }}
              className="mt-1 w-full px-3 py-2 text-sm rounded-xl border tc-border tc-surface-alt tc-ink"
            >
              {exams.map(ex => (
                <option key={ex.id} value={ex.id}>{ex.title}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tc-muted">Target Exam Date</span>
              <input
                type="date"
                value={targetDate}
                onChange={e => setTargetDate(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tc-muted">Daily Goal (mins)</span>
              <input
                type="number"
                min={15}
                max={720}
                step={15}
                value={dailyGoal}
                onChange={e => setDailyGoal(Number(e.target.value))}
                className="mt-1 w-full px-2.5 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
              />
            </label>
          </div>

          {examId === 'upsc-cse' && (
            <label className="block">
              <span className="text-[11px] font-bold uppercase tc-muted">Optional Subject</span>
              <input
                value={optional}
                onChange={e => setOptional(e.target.value)}
                placeholder="Sociology, PSIR, Geography…"
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink"
              />
            </label>
          )}

          <label className="block">
            <span className="text-[11px] font-bold uppercase tc-muted">Referral Code (Optional — Bonus Trial Days)</span>
            <input
              value={referralCode}
              onChange={e => setReferralCode(e.target.value.toUpperCase())}
              placeholder="e.g. TC-WELCOME"
              className="mt-1 w-full px-3 py-2 text-xs font-mono rounded-xl border tc-border tc-surface-alt tc-ink"
            />
          </label>

          {err && <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">{err}</div>}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[42px] rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-sm font-bold flex items-center justify-center gap-2 transition"
          >
            <GraduationCap className="w-4 h-4" />
            {busy ? 'Saving…' : 'Start My Preparation'}
          </button>
        </div>
      </form>
    </div>
  );
}
