import React, { useState } from 'react';
import {
  BarChart3, Bookmark, BookOpen, Bot, CheckSquare, ClipboardList, Compass, CreditCard, Mail,
  FileDown, Globe2, Home, Plus, Settings, ShieldCheck, SlidersHorizontal,
  UserCircle2, X
} from 'lucide-react';
import type { ActiveRoute, Exam, Profile, ProfilePrefs } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  route: ActiveRoute;
  onNavigate: (r: ActiveRoute) => void;
  exams: Exam[];
  activeExamId: string;
  onSelectExam: (examId: string) => void;
  profiles: Profile[];
  activeProfile: Profile;
  onSwitchProfile: (id: string, switchCode?: string) => void | Promise<void>;
  onImpersonate: (profileId: string) => Promise<string>;
  onCreateProfile: (name: string, role: 'learner' | 'contributor') => void;
  onToggleRole: () => void;
  previewRole: 'admin' | 'learner' | null;
  canSwitchAll: boolean;
  canCreateContributor: boolean;
  onLogout?: () => void;
  onOpenPricing?: () => void;
  prefs: ProfilePrefs;
  onUpdatePrefs: (patch: Partial<ProfilePrefs>) => void;
  bookmarkCount: number;
  testCount: number;
}

export function ProfileDrawer({
  open,
  onClose,
  route,
  onNavigate,
  exams,
  activeExamId,
  onSelectExam,
  profiles,
  activeProfile,
  onSwitchProfile,
  onImpersonate,
  onCreateProfile,
  onToggleRole,
  previewRole,
  canSwitchAll,
  canCreateContributor,
  onLogout,
  onOpenPricing,
  prefs,
  onUpdatePrefs,
  bookmarkCount,
  testCount
}: Props) {
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'learner' | 'contributor'>('learner');
  const [adding, setAdding] = useState(false);
  const [impersonationCode, setImpersonationCode] = useState<string | null>(null);

  if (!open) return null;

  const isAdmin = activeProfile.role === 'admin' && previewRole !== 'learner';
  const isContributor = activeProfile.role === 'contributor' && previewRole !== 'learner';
  const visibleProfiles = canSwitchAll
    ? profiles
    : profiles.filter(p => p.id === activeProfile.id);

  const handleProfileClick = async (p: Profile) => {
    if (p.role !== 'learner' && p.id !== activeProfile.id) {
      try {
        const code = await onImpersonate(p.id);
        setImpersonationCode(code);
        await onSwitchProfile(p.id, code);
      } catch (e: any) {
        setImpersonationCode(`Could not generate access code: ${e?.message || e}`);
      }
    } else {
      setImpersonationCode(null);
      await onSwitchProfile(p.id);
    }
  };
  const nav = (r: ActiveRoute) => {
    onNavigate(r);
    onClose();
  };

  const tools: Array<{ id: ActiveRoute; label: string; desc: string; icon: any; badge?: string; adminOnly?: boolean; section: 'core' | 'bookmark' | 'plan' | 'admin' }> = [
    { id: 'home', label: 'Dashboard', desc: 'Countdown, streak & continue reading', icon: Home, section: 'core' },
    { id: 'tests', label: 'Mock Tests & PYQs', desc: '1,202 Prelims + 888 Mains + custom drills', icon: ClipboardList, badge: `${testCount}`, section: 'core' },
    { id: 'bookmarks', label: 'Bookmarks & Notes', desc: 'Pinned chapters & personal highlights', icon: Bookmark, badge: `${bookmarkCount}`, section: 'bookmark' },
    { id: 'booklet', label: 'Booklet PDF / MD Export', desc: 'Cover page, TOC & typeset A4 print', icon: FileDown, section: 'bookmark' },
    { id: 'maps', label: 'Atlas & Interactive Maps', desc: 'Projected geography & IR maps', icon: Globe2, section: 'bookmark' },
    { id: 'analytics', label: 'Study Analytics', desc: 'Hours, accuracy & progress', icon: BarChart3, section: 'plan' },
    { id: 'syllabus', label: 'Syllabus Tracker', desc: 'Line-by-line mastery checklist', icon: CheckSquare, section: 'plan' },
    { id: 'books', label: 'Standard Books Tracker', desc: 'R1 / R2 / R3 / Final Revision', icon: BookOpen, section: 'plan' },
    { id: 'plan', label: 'Study Plan & Targets', desc: 'Phase roadmap & editable goals', icon: Compass, section: 'plan' },
    { id: 'ai', label: 'AI Assistant Settings', desc: 'OpenRouter key & AI config', icon: Bot, adminOnly: true, section: 'admin' },
    { id: 'admin', label: 'Curriculum Manager', desc: 'Add/reorder chapters, bulk import/export', icon: ShieldCheck, adminOnly: true, section: 'admin' },
    { id: 'settings', label: 'App & Reading Settings', desc: 'Appearance, daily goal & DB backup', icon: Settings, section: 'admin' }
  ];

  const SECTIONS: Array<{ key: 'core' | 'bookmark' | 'plan' | 'admin'; label: string }> = [
    { key: 'core', label: 'Core' },
    { key: 'bookmark', label: 'Bookmarks & Notes' },
    { key: 'plan', label: 'Study Plan & Analytics' },
    { key: 'admin', label: 'Admin & Settings' }
  ];

  const sectionedTools = SECTIONS.map(s => ({
    ...s,
    tools: tools.filter(t => t.section === s.key && (!t.adminOnly || isAdmin))
  })).filter(s => s.tools.length > 0);

  return (
    <div className="fixed inset-0 z-50 tc-no-print" aria-modal="true" role="dialog" aria-label="Profile and study tools menu">
      {/* Subtle backdrop */}
      <div className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]" onClick={onClose} />

      {/* Right Slide-Over Drawer */}
      <aside className="absolute right-0 top-0 bottom-0 w-[340px] max-w-[92vw] tc-surface border-l tc-border shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-4 border-b tc-border bg-[#0b2545] text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-lg text-white border border-white/25 shrink-0"
                style={{ backgroundColor: activeProfile.avatar_color || '#c96a08' }}
              >
                {activeProfile.name[0]?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">{activeProfile.name}</div>
                {activeProfile.email && (
                  <div className="flex items-center gap-1 mt-0.5 text-[11px] text-white/70 truncate" title={activeProfile.email}>
                    <Mail className="w-3 h-3 shrink-0" />
                    <span className="truncate">{activeProfile.email}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isAdmin ? 'bg-amber-400 text-[#0b2545]' : 'bg-white/15 text-white'
                  }`}>
                    {isAdmin
                      ? 'Admin Mode'
                      : isContributor
                        ? 'Contributor'
                        : previewRole === 'learner'
                          ? 'Learner Preview'
                          : 'Learner Mode'}
                  </span>
                  <span className="text-[11px] text-white/75">{activeProfile.xp} XP</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile menu"
              className="p-1.5 rounded-lg hover:bg-white/15 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Role Preview (Admin-only; does not change the saved role) */}
          <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between gap-2">
            <span className="text-[11px] text-white/80">
              {isAdmin ? 'Admin Controls' : previewRole === 'learner' ? 'Learner Preview' : 'Student Account'}
            </span>
            <div className="flex items-center gap-1.5">
              {activeProfile.role === 'admin' && (
                <button
                  type="button"
                  onClick={onToggleRole}
                  className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition"
                >
                  {previewRole === 'learner' ? 'Back to Admin' : 'Preview Learner'}
                </button>
              )}
              {activeProfile.role === 'contributor' && (
                <span className="px-2.5 py-1 rounded-md bg-white/10 text-white/70 text-[11px] font-semibold">Contributor</span>
              )}
              {activeProfile.role === 'learner' && (
                <span className="px-2.5 py-1 rounded-md bg-white/10 text-white/70 text-[11px] font-semibold">Learner</span>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={() => { onLogout(); onClose(); }}
                  className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-red-500/80 text-white text-[11px] font-semibold transition"
                  title="Sign out"
                >
                  Sign out
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto tc-scroll p-3 space-y-4">
          {/* Active Exam Dropdown with Completion % & Hover Details */}
          <div className="p-3 rounded-xl tc-surface-alt border tc-border space-y-1.5">
            <label htmlFor="tc-exam-dropdown" className="block text-[10px] font-extrabold uppercase tracking-wider tc-muted">
              Active Exam Track
            </label>
            <select
              id="tc-exam-dropdown"
              value={activeExamId}
              onChange={e => onSelectExam(e.target.value)}
              title={`Target: ${exams.find(e => e.id === activeExamId)?.target_date || 'TBD'}`}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border tc-border tc-surface text-xs font-bold tc-ink focus:outline-none focus:ring-2 focus:ring-[#0b2545]/25"
            >
              {exams.map(ex => (
                <option key={ex.id} value={ex.id} title={`Exam date: ${ex.target_date}`}>
                  {ex.title} · Target {ex.target_date}
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between text-[11px] tc-muted pt-0.5">
              <span>{exams.find(e => e.id === activeExamId)?.subtitle?.split('—')[0]?.trim() || 'Active track'}</span>
              <span className="font-semibold text-[#c96a08]">
                {exams.find(e => e.id === activeExamId)?.target_date || ''}
              </span>
            </div>
          </div>

          {/* Secondary Tools */}
          {onOpenPricing && (
            <button
              type="button"
              onClick={() => { onOpenPricing(); onClose(); }}
              className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#c96a08] to-[#d97706] text-white text-xs font-bold flex items-center justify-between shadow-sm hover:opacity-95 transition"
            >
              <span className="inline-flex items-center gap-2"><CreditCard className="w-4 h-4" /> Exam Pass &amp; Upgrade</span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px]">₹299+</span>
            </button>
          )}
            <div>
              {sectionedTools.map(sec => (
                <div key={sec.key} className="space-y-1">
                  <div className="px-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider tc-muted">
                    {sec.label}
                  </div>
                  <div className="space-y-0.5">
                    {sec.tools.map(t => {
                      const Icon = t.icon;
                      const active = route === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => nav(t.id)}
                          className={`w-full min-h-[44px] px-2.5 py-2 rounded-xl flex items-center gap-3 text-left transition ${
                            active
                              ? 'bg-[#0b2545] text-white shadow-sm'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 tc-ink'
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-[#0b2545] dark:text-amber-400'}`} />
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold leading-tight truncate">{t.label}</div>
                            <div className={`text-[11px] truncate ${active ? 'text-white/75' : 'tc-muted'}`}>{t.desc}</div>
                          </div>
                          {t.badge && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                              active ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-700 tc-soft'
                            }`}>
                              {t.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

          {/* Quick Reading Controls */}
          <div className="p-3 rounded-xl tc-surface-alt border tc-border space-y-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider tc-muted">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Reading Comfort
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
              {(['ivory', 'sepia', 'dark'] as const).map(th => (
                <button
                  key={th}
                  type="button"
                  onClick={() => onUpdatePrefs({ theme: th })}
                  className={`py-1 rounded-md text-xs font-semibold capitalize transition ${
                    (prefs.theme || 'sepia') === th ? 'tc-surface tc-ink shadow-sm' : 'tc-muted'
                  }`}
                >
                  {th}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex flex-1 rounded-lg border tc-border overflow-hidden tc-surface">
                <button type="button" className="flex-1 py-1.5 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => onUpdatePrefs({ fontSize: Math.max(13, (prefs.fontSize || 16) - 1) })}>A−</button>
                <span className="px-2 py-1.5 text-xs font-semibold border-x tc-border tc-muted">{prefs.fontSize || 16}</span>
                <button type="button" className="flex-1 py-1.5 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => onUpdatePrefs({ fontSize: Math.min(21, (prefs.fontSize || 16) + 1) })}>A+</button>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ font: prefs.font === 'sans' ? 'serif' : 'sans' })}
                className="px-3 py-1.5 rounded-lg border tc-border tc-surface text-xs font-semibold"
              >
                {prefs.font === 'sans' ? 'Sans' : 'Serif'}
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ highlight: !prefs.highlight })}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                  prefs.highlight ? 'bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' : 'tc-surface tc-border tc-muted'
                }`}
              >
                Mark
              </button>
            </div>
          </div>

          {/* Passwordless Local Profile Switcher */}
          <div className="p-3 rounded-xl tc-surface-alt border tc-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider tc-muted">
                <UserCircle2 className="w-3.5 h-3.5" /> Local Profiles (No Password)
              </span>
              <button
                type="button"
                onClick={() => setAdding(a => !a)}
                className="text-[11px] font-semibold text-[#0b2545] dark:text-amber-400 inline-flex items-center gap-0.5"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            </div>

            <div className="space-y-1">
              {visibleProfiles.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleProfileClick(p)}
                  className={`w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-left text-xs border transition ${
                    p.id === activeProfile.id
                      ? 'border-[#0b2545] bg-[#0b2545]/5 dark:bg-blue-900/30 font-bold'
                      : 'tc-border tc-surface hover:border-slate-400'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-md text-white font-bold flex items-center justify-center text-[10px]"
                    style={{ backgroundColor: p.avatar_color }}
                  >
                    {p.name[0]?.toUpperCase()}
                  </span>
                  <span className="flex-1 truncate tc-ink">{p.name}</span>
                  <span className="text-[10px] uppercase font-bold tc-muted">{p.role}</span>
                </button>
              ))}
            </div>
            {!canSwitchAll && (
              <p className="text-[10px] tc-muted leading-snug">
                You can only access your own account. Administrators can generate a one-time access code to review other accounts.
              </p>
            )}
            {impersonationCode && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-1.5 text-[10px] text-amber-900 dark:text-amber-200">
                <span className="font-bold">Access code:</span> {impersonationCode} (one-time, 15 min)
              </div>
            )}

            {adding && (
              <form
                className="pt-2 border-t tc-border space-y-2"
                onSubmit={e => {
                  e.preventDefault();
                  if (!newName.trim()) return;
                  onCreateProfile(newName.trim(), newRole);
                  setNewName('');
                  setAdding(false);
                }}
              >
                <input
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="Profile name…"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border tc-border tc-surface tc-ink"
                />
                <div className="flex gap-1.5">
                  <select
                    value={newRole}
                    onChange={e => setNewRole(e.target.value as 'learner' | 'contributor')}
                    className="px-2 py-1.5 text-xs rounded-lg border tc-border tc-surface tc-ink"
                  >
                    <option value="learner">Learner</option>
                    {canCreateContributor && <option value="contributor">Contributor</option>}
                  </select>
                  <button type="submit" className="flex-1 px-2.5 py-1.5 text-xs font-bold rounded-lg bg-[#0b2545] text-white">
                    Create &amp; Switch
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
