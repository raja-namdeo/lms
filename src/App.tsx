import React, { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell, Bot, CreditCard, Download, Lock, Maximize2, Minimize2, PanelLeft, Search, Shield, Timer, X
} from 'lucide-react';
import type {
  ActiveRoute, AIConfig, Chapter, ChapterMeta, Profile, ProfilePrefs, ProfileState, UserNote
} from './types';
import { api, type BootstrapPayload, type ExamPayload } from './services/api';
import { VerifiedIcon } from './components/VerifiedIcon';
import { BrandEmblem } from './components/BrandEmblem';
import { SyllabusSidebar } from './components/SyllabusSidebar';
import { ProfileDrawer } from './components/ProfileDrawer';
import { AIChatDrawer } from './components/AIChatDrawer';
import { LandingPage } from './components/LandingPage';
import { OnboardingModal } from './components/OnboardingModal';
import { PricingModal } from './components/PricingModal';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { PomodoroWidget } from './components/PomodoroWidget';
import { NotFoundView } from './components/NotFoundView';
import { HomeView } from './views/HomeView';
import { ChapterReaderView } from './views/ChapterReaderView';
import { BookletExportView } from './views/BookletExportView';
import { TestsView } from './views/TestsView';
import { StudyPlanView } from './components/StudyPlanView';
import {
  AdminCurriculumView, AISettingsView, AnalyticsView, BookmarksView,
  BooksView, MapsAtlasView, SettingsView, SyllabusView
} from './views/ToolsViews';

function FeatureLocked({ title, text }: { title: string; text: string }) {
  return (
    <div className="tc-surface rounded-2xl p-8 text-center space-y-3 border tc-border shadow-sm my-6">
      <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
        <Lock className="w-6 h-6" />
      </div>
      <h2 className="font-serif text-xl font-bold tc-ink">{title}</h2>
      <p className="text-xs sm:text-sm tc-muted max-w-md mx-auto">{text}</p>
    </div>
  );
}

const VALID_ROUTES = new Set<string>([
  'home', 'tests', 'analytics', 'bookmarks', 'syllabus', 'books', 'maps', 'booklet', 'plan', 'ai', 'admin', 'settings'
]);

function parseUrlRoute(): { route: ActiveRoute | 'notfound'; chapterId: string } {
  if (typeof window === 'undefined') return { route: 'home', chapterId: '' };
  const p = window.location.pathname.replace(/\/+$/, '') || '/';
  if (p === '/') return { route: 'home', chapterId: '' };
  const chMatch = p.match(/^\/chapter\/([^/]+)$/);
  if (chMatch) return { route: 'chapter', chapterId: decodeURIComponent(chMatch[1]) };
  const seg = p.slice(1);
  if (VALID_ROUTES.has(seg)) return { route: seg as ActiveRoute, chapterId: '' };
  return { route: 'notfound', chapterId: '' };
}

export function App() {
  const initialUrl = parseUrlRoute();
  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [examData, setExamData] = useState<ExamPayload | null>(null);
  const [activeExamId, setActiveExamId] = useState('upsc-cse');
  const [route, setRoute] = useState<ActiveRoute | 'notfound'>(initialUrl.route);
  const [activeChapterId, setActiveChapterId] = useState(initialUrl.chapterId);
  const [bookletPreselect, setBookletPreselect] = useState<string | undefined>(undefined);
  const [leftOpen, setLeftOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState<'admin' | 'learner' | null>(() => {
    try { return localStorage.getItem('tc_preview_role') === 'learner' ? 'learner' : null; } catch { return null; }
  });

  // Persist the admin learner-preview across refreshes (Back to Admin clears it).
  useEffect(() => {
    try {
      if (previewRole) localStorage.setItem('tc_preview_role', previewRole);
      else localStorage.removeItem('tc_preview_role');
    } catch {}
  }, [previewRole]);

  // Non-admin accounts must never inherit an admin preview from a previous tab/session.
  useEffect(() => {
    if (boot?.activeProfile && boot.activeProfile.role !== 'admin' && previewRole) setPreviewRole(null);
  }, [boot?.activeProfile?.role, previewRole]);
  const [focusMode, setFocusMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchHits, setSearchHits] = useState<ChapterMeta[]>([]);
  const [err, setErr] = useState('');
  const [sessionSec, setSessionSec] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatCtx, setChatCtx] = useState<{ title: string; context: string }>({ title: '', context: '' });
  const [pricingOpen, setPricingOpen] = useState(false);
  const [pomoOpen, setPomoOpen] = useState(false);
  const [dueReminder, setDueReminder] = useState<{ id: string; text: string; time: string } | null>(null);
  const [firedRemIds, setFiredRemIds] = useState<string[]>([]);

  // IAM Online Users Presence
  const [onlineUsers, setOnlineUsers] = useState<Array<{ profile_id: string; profile_name: string; role: string; last_seen: number; page_path: string }>>([]);

  // 7-Day Free Trial countdown
  const trialDaysLeft = boot?.access?.trialDaysLeft || 0;
  const trialActive = boot?.access?.trialActive || false;
  const [trialBannerShown, setTrialBannerShown] = useState(false);

  // App download banner: show once after 7 days, fixed space
  const [downloadBannerDismissed, setDownloadBannerDismissed] = useState(() => {
    try { return localStorage.getItem('tc_app_download_dismissed') === '1'; } catch { return false; }
  });

  // Global Reminder Pop-Up Checker (runs every 20s)
  useEffect(() => {
    const checkReminders = () => {
      try {
        const raw = localStorage.getItem('tc_study_reminders_v1');
        if (!raw) return;
        const list = JSON.parse(raw) as Array<{ id: string; text: string; time: string; done: boolean }>;
        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const hit = list.find(r => !r.done && r.time === hhmm && !firedRemIds.includes(`${r.id}-${hhmm}`));
        if (hit) {
          setFiredRemIds(prev => [...prev, `${hit.id}-${hhmm}`]);
          setDueReminder(hit);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('Toppercompass Reminder', { body: hit.text });
          }
        }
      } catch {}
    };
    const t = setInterval(checkReminders, 20000);
    return () => clearInterval(t);
  }, [firedRemIds]);

  const highlightSearchText = (text: string, q: string) => {
    const clean = q.trim();
    if (!clean || !text) return text;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === clean.toLowerCase()
        ? <mark key={i} className="bg-amber-200 dark:bg-amber-500/40 text-[#0b2545] dark:text-amber-100 rounded px-0.5 font-semibold">{part}</mark>
        : part
    );
  };

  const enterFocusMode = async () => {
    setFocusMode(true);
    setDrawerOpen(false);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {}
  };

  const exitFocusMode = async () => {
    setFocusMode(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {}
  };

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && focusMode) setFocusMode(false);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, [focusMode]);

  const activeChapterRef = useRef(activeChapterId);
  activeChapterRef.current = activeChapterId;

  const loadBootstrap = useCallback(async () => {
    try {
      const b = await api.bootstrap();
      setBoot(b);
      const exId = b.activeProfile?.exam_id || 'upsc-cse';
      setActiveExamId(exId);
      const ex = await api.getExam(exId);
      setExamData(ex);
    } catch (e: any) {
      setErr(e.message || 'Failed to connect to local SQLite server.');
    }
  }, []);

  useEffect(() => { loadBootstrap(); }, [loadBootstrap]);

  // Apply reading theme, font & font size cleanly to document root (Sepia default!)
  const prefs: ProfilePrefs = boot?.activeProfile?.prefs || { theme: 'sepia', font: 'serif', fontSize: 16, width: 'normal', highlight: true };
  useEffect(() => {
    const r = document.documentElement;
    const activeTheme = prefs.theme || 'sepia';
    r.dataset.tcTheme = activeTheme;
    r.classList.toggle('dark', activeTheme === 'dark');
    r.style.fontSize = `${prefs.fontSize || 16}px`;
    document.body.classList.toggle('tc-font-serif', prefs.font !== 'sans');
  }, [prefs.theme, prefs.font, prefs.fontSize]);

  useEffect(() => {
    document.body.classList.toggle('tc-focus-mode', focusMode);
  }, [focusMode]);

  // Keep URL bar & document.title synced for proper History routing + SEO
  useEffect(() => {
    if (route === 'notfound') {
      document.title = 'Page Not Found — Toppercompass';
      return;
    }
    const targetPath =
      route === 'home' ? '/'
        : route === 'chapter' && activeChapterId ? `/chapter/${encodeURIComponent(activeChapterId)}`
        : `/${route}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    const chTitle = route === 'chapter' ? examData?.chapters.find(c => c.id === activeChapterId)?.title : '';
    const ROUTE_TITLES: Record<string, string> = {
      home: 'Toppercompass — Structured Exam Study LMS',
      tests: 'Mock Tests & PYQ Hub — Toppercompass',
      analytics: 'Study Analytics — Toppercompass',
      bookmarks: 'Bookmarks — Toppercompass',
      syllabus: 'Syllabus Tracker — Toppercompass',
      books: 'Booklist — Toppercompass',
      maps: 'Maps Atlas — Toppercompass',
      videos: 'Video Lectures — Toppercompass',
      booklet: 'Booklet PDF Export — Toppercompass',
      plan: 'Study Plan — Toppercompass',
      ai: 'AI Mentor Settings — Toppercompass',
      admin: 'Admin Console — Toppercompass',
      settings: 'Settings — Toppercompass'
    };
    document.title = chTitle ? `${chTitle} — Toppercompass` : (ROUTE_TITLES[route] || 'Toppercompass');
  }, [route, activeChapterId, examData?.chapters]);

  useEffect(() => {
    const onPop = () => {
      const parsed = parseUrlRoute();
      setRoute(parsed.route);
      if (parsed.chapterId) setActiveChapterId(parsed.chapterId);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+K quick search, Esc closes overlays/focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(o => !o);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Debounced live SQLite search
  useEffect(() => {
    if (!searchOpen || !searchQ.trim()) { setSearchHits([]); return; }
    const t = setTimeout(() => {
      api.search(searchQ.trim(), activeExamId).then(r => setSearchHits(r.results));
    }, 180);
    return () => clearTimeout(t);
  }, [searchQ, searchOpen, activeExamId]);

  // Active study time tracker (syncs to SQLite every 15s)
  useEffect(() => {
    if (!boot?.activeProfile) return;
    let lastInput = Date.now();
    const bump = () => { lastInput = Date.now(); };
    ['pointerdown', 'keydown', 'scroll'].forEach(ev => window.addEventListener(ev, bump, true));
    let pending = 0;
    const pid = boot.activeProfile.id;
    const t = setInterval(() => {
      if (document.hidden || Date.now() - lastInput > 90000) return;
      setSessionSec(s => s + 1);
      pending++;
      if (pending >= 15) {
        const chunk = pending;
        pending = 0;
        api.tickStudyTime(pid, chunk, activeChapterRef.current || undefined).catch(() => {});
      }
    }, 1000);
    return () => {
      clearInterval(t);
      ['pointerdown', 'keydown', 'scroll'].forEach(ev => window.removeEventListener(ev, bump, true));
    };
  }, [boot?.activeProfile?.id]);

  // IAM presence heartbeat + online users poll
  useEffect(() => {
    if (!boot?.activeProfile) return;
    const sessionId = (() => {
      try { return localStorage.getItem('tc_session_id_v1') || ''; } catch { return ''; }
    })() || crypto.randomUUID();
    try { localStorage.setItem('tc_session_id_v1', sessionId); } catch {}

    const pid = boot.activeProfile.id;
    const beat = async () => {
      try {
        await fetch('/api/presence/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId: pid, sessionId, pagePath: window.location.pathname })
        });
        const r = await fetch('/api/presence/online');
        if (r.ok) {
          const j = await r.json();
          setOnlineUsers(j.online || []);
        }
      } catch {}
    };
    beat();
    const t = setInterval(beat, 30000);
    return () => clearInterval(t);
  }, [boot?.activeProfile]);

  const handleSelectExam = useCallback(async (examId: string) => {
    startTransition(() => {
      setActiveExamId(examId);
      setActiveChapterId('');
      setRoute('home');
    });
    const ex = await api.getExam(examId);
    startTransition(() => setExamData(ex));
    if (boot?.activeProfile) {
      await api.updateProfile(boot.activeProfile.id, { exam_id: examId });
    }
  }, [boot?.activeProfile]);

  const handleSelectChapter = useCallback((id: string) => {
    startTransition(() => {
      setActiveChapterId(id);
      setRoute('chapter');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    api.getChapter(id)
      .then(res => {
        const ctx = res.chapter.blocks.map(b => `${b.title}\n${b.body}`).join('\n\n').slice(0, 4500);
        setChatCtx({ title: res.chapter.title, context: ctx });
      })
      .catch(() => {});
  }, []);

  const handleAddHighlight = async (text: string, color: 'yellow' | 'green' | 'blue' | 'rose') => {
    if (!boot?.activeProfile || !activeChapterId) return;
    const res = await api.addHighlight(boot.activeProfile.id, activeChapterId, text, color);
    setBoot(b => {
      if (!b) return b;
      const cur = b.state.highlights?.[activeChapterId] || [];
      return {
        ...b,
        state: {
          ...b.state,
          highlights: { ...(b.state.highlights || {}), [activeChapterId]: [...cur, res.highlight] }
        }
      };
    });
  };

  const handleDeleteHighlight = async (hlId: string) => {
    await api.deleteHighlight(hlId);
    setBoot(b => {
      if (!b || !activeChapterId) return b;
      const cur = (b.state.highlights?.[activeChapterId] || []).filter(h => h.id !== hlId);
      return {
        ...b,
        state: {
          ...b.state,
          highlights: { ...(b.state.highlights || {}), [activeChapterId]: cur }
        }
      };
    });
  };

  const handleUpdatePrefs = async (patch: Partial<ProfilePrefs>) => {
    if (!boot?.activeProfile) return;
    const nextPrefs = { ...prefs, ...patch };
    setBoot(b => b ? { ...b, activeProfile: { ...b.activeProfile, prefs: nextPrefs } } : b);
    await api.updateProfile(boot.activeProfile.id, { prefs: nextPrefs });
  };

  const handleSwitchProfile = async (profileId: string, switchCode?: string) => {
    setPreviewRole(null);
    const res = await api.switchProfile(profileId, switchCode);
    setBoot(b => b ? { ...b, activeProfile: res.activeProfile, state: res.state } : b);
    if (res.activeProfile.exam_id !== activeExamId) {
      await handleSelectExam(res.activeProfile.exam_id);
    }
  };

  const handleImpersonate = async (profileId: string): Promise<string> => {
    const res = await api.impersonate(profileId);
    return res.code;
  };

  const handleCreateProfile = async (name: string, role: 'learner' | 'contributor') => {
    const res = await api.createProfile({ name, role, exam_id: activeExamId });
    setBoot(b => b ? { ...b, profiles: [...b.profiles, res.profile], activeProfile: res.profile, state: res.state } : b);
  };

  const handleToggleRole = () => {
    if (!boot?.activeProfile || boot.activeProfile.role !== 'admin') return;
    // Non-destructive preview: keeps the saved admin role so the admin can always return.
    setPreviewRole(p => (p === 'learner' ? 'admin' : 'learner'));
  };

  const handleUpdateNote = async (patch: {
    note_text?: string;
    is_completed?: boolean;
    confidence?: 'hard' | 'med' | 'easy';
    is_verified?: boolean;
  }) => {
    if (!boot?.activeProfile || !activeChapterId) return;
    const ch = examData?.chapters.find(c => c.id === activeChapterId);
    const res = await api.saveNote({
      profileId: boot.activeProfile.id,
      chapterId: activeChapterId,
      title: ch?.title,
      note_text: patch.note_text,
      is_completed: patch.is_completed,
      confidence: patch.confidence,
      is_verified: patch.is_verified
    });
    setBoot(b => {
      if (!b) return b;
      const wasDone = !!b.state.userNotes[activeChapterId]?.is_completed;
      const nowDone = !!res.note.is_completed;
      return {
        ...b,
        activeProfile: { ...b.activeProfile, xp: b.activeProfile.xp + (!wasDone && nowDone ? 25 : 0) },
        state: { ...b.state, userNotes: { ...b.state.userNotes, [activeChapterId]: res.note } }
      };
    });
  };

  const handleToggleBookmark = async (label: string) => {
    if (!boot?.activeProfile || !activeChapterId) return;
    const res = await api.toggleBookmark(boot.activeProfile.id, activeChapterId, label);
    setBoot(b => {
      if (!b) return b;
      const bm = { ...b.state.bookmarks };
      if (res.saved) bm[activeChapterId] = Date.now();
      else delete bm[activeChapterId];
      return { ...b, state: { ...b.state, bookmarks: bm } };
    });
  };

  const handleToggleSyllabus = async (itemId: string, checked: boolean) => {
    if (!boot?.activeProfile) return;
    setBoot(b => b ? { ...b, state: { ...b.state, syllabusTicks: { ...b.state.syllabusTicks, [itemId]: checked } } } : b);
    await api.toggleSyllabus(boot.activeProfile.id, itemId, checked);
  };

  const handleToggleBook = async (bookId: string, stage: string, checked: boolean) => {
    if (!boot?.activeProfile) return;
    setBoot(b => b ? { ...b, state: { ...b.state, bookTicks: { ...b.state.bookTicks, [`${bookId}:${stage}`]: checked } } } : b);
    await api.toggleBook(boot.activeProfile.id, bookId, stage, checked);
  };

  const handleSaveAIConfig = async (cfg: Partial<AIConfig> & { clearKey?: boolean }) => {
    const saved = await api.saveAIConfig(cfg);
    setBoot(b => b ? { ...b, aiConfig: saved } : b);
  };

  const handleChapterSaved = (ch: Chapter) => {
    setExamData(ex => ex ? {
      ...ex,
      chapters: ex.chapters.map(c => (c.id === ch.id ? { ...c, title: ch.title, subtitle: ch.subtitle, is_stub: 0 } : c))
    } : ex);
  };

  const refreshExam = async () => {
    const ex = await api.getExam(activeExamId);
    setExamData(ex);
  };

  if (err) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="tc-surface rounded-2xl p-8 max-w-md shadow-sm space-y-3">
          <BrandEmblem size={44} className="mx-auto" />
          <h1 className="font-serif text-xl font-bold tc-ink">Could not start Toppercompass</h1>
          <p className="text-sm tc-muted">{err}</p>
          <button type="button" onClick={() => location.reload()} className="px-4 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-bold">Retry</button>
        </div>
      </div>
    );
  }

  if (!boot || !examData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 tc-muted bg-[#0b2545]/5">
        <div className="flex flex-col items-center gap-3">
          <BrandEmblem size={44} className="animate-pulse" />
          <div className="font-serif text-lg font-bold tc-ink">Toppercompass</div>
          <div className="text-xs tc-soft">Loading local SQLite curriculum database…</div>
          <div className="w-full max-w-sm mt-6">
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#0b2545] to-[#c96a08]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeExam = boot.exams.find(e => e.id === activeExamId) || boot.exams[0];
  const profile = boot.activeProfile;
  const effectiveIsAdmin = Boolean(boot.access?.isAdmin) && previewRole !== 'learner';
  const effectiveIsContributor = Boolean(boot.access?.isContributor) && previewRole !== 'learner';
  const features = boot.features || ({} as Record<string, boolean>);
  const featureOn = (key: string) => features[key] !== false;
  const aiChatEnabled = featureOn('ai_chat');
  const firstSeenAt = profile?.first_seen_at || 0;
  const daysSinceFirstSeen = firstSeenAt ? Math.floor((Date.now() - firstSeenAt) / 864e5) : 0;
  const showDownloadBanner = featureOn('banners') && !downloadBannerDismissed && daysSinceFirstSeen >= 7;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (boot.auth && !boot.auth.authenticated) {
    return (
      <>
        <LandingPage
          enableDefaultLogin={boot.auth.enableDefaultLogin}
          googleEnabled={boot.auth.googleEnabled}
          googleClientId={boot.auth.googleClientId}
          onDefaultLogin={async role => {
            await api.defaultLogin(role);
            await loadBootstrap();
          }}
          onGoogleCredential={async credential => {
            await api.googleLogin(credential);
            await loadBootstrap();
          }}
        />
        <PWAInstallPrompt />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* TOP BAR (Modern Indian Government Editorial Styling) */}
      <header className="tc-chrome tc-no-print sticky top-0 z-40 tc-surface border-b tc-border shadow-sm">
        <div className="tc-gov-stripe" />
        <div className="h-[57px] px-3 sm:px-5 flex items-center gap-2.5 sm:gap-3">
          {/* Left Syllabus Toggle (minimal icon + tooltip) */}
          <button
            type="button"
            onClick={() => setLeftOpen(o => !o)}
            aria-label="Toggle syllabus sidebar"
            title="Syllabus"
            className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center transition ${
              leftOpen ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface tc-border tc-soft hover:border-[#0b2545]'
            }`}
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          {/* Toppercompass Brand Emblem (ALWAYS visible on phone navbar!) */}
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="flex items-center gap-1.5 sm:gap-2 text-left shrink-0 group min-w-0"
          >
            <BrandEmblem size={28} />
            <span className="font-serif font-extrabold text-[13.5px] sm:text-[15px] tracking-tight text-[#0b2545] dark:text-white group-hover:text-[#c96a08] transition truncate">
              Toppercompass
            </span>
          </button>

          {/* Global Quick Search */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search syllabus"
            className="ml-auto sm:ml-2 w-9 sm:w-auto sm:flex-1 sm:max-w-[260px] min-h-[36px] px-0 sm:px-3 rounded-lg border tc-border tc-surface-alt tc-muted text-xs inline-flex items-center justify-center sm:justify-start gap-2 hover:border-[#0b2545] transition shrink-0"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate hidden sm:inline">Search syllabus &amp; notes…</span>
            <kbd className="ml-auto hidden md:inline px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-[10px] font-sans">Ctrl K</kbd>
          </button>

          {/* Right Controls: Session Time, Focus Mode, Profile Drawer Trigger */}
          <div className="sm:ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full tc-surface-alt border tc-border text-[11px] font-mono tc-soft">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {mmss(sessionSec)}
            </span>

            {/* Online Users (IAM presence) */}
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full tc-surface-alt border tc-border text-[11px] font-mono tc-soft">
              <span className="w-2 h-2 rounded-full bg-[#0b2545]" />
              {onlineUsers.length} online
            </span>

            {/* Custom Pomodoro Toggle Icon */}
            <button
              type="button"
              onClick={() => setPomoOpen(o => !o)}
              aria-label="Pomodoro Focus Timer"
              title="Custom Pomodoro Timer"
              className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center transition ${
                pomoOpen ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface tc-border tc-soft hover:border-[#0b2545]'
              }`}
            >
              <Timer className="w-4 h-4" />
            </button>

            {/* Prominent Fullscreen Focus Reading Mode Icon + Tooltip */}
            <button
              type="button"
              onClick={enterFocusMode}
              aria-label="Focus Mode (Fullscreen)"
              title="Focus Mode (Fullscreen — hides all menus)"
              className="w-9 h-9 rounded-lg bg-[#fff6e6] dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-[#9a4a0a] dark:text-amber-300 inline-flex items-center justify-center hover:bg-amber-100 transition"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {/* Subtle Admin Shield Indicator (ONLY when logged in as Admin) */}
            {profile.role === 'admin' && (
              <span
                title={effectiveIsAdmin ? 'Admin Mode active' : 'Learner preview (admin session)'}
                className={`w-8 h-8 rounded-full border inline-flex items-center justify-center ${
                  effectiveIsAdmin
                    ? 'bg-amber-100 dark:bg-amber-900/40 border-amber-300 text-amber-800 dark:text-amber-300'
                    : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
              </span>
            )}

            {/* Minimal Circular Profile Avatar Trigger */}
            <button
              type="button"
              onClick={() => startTransition(() => setDrawerOpen(true))}
              title={`${profile.name} (${profile.role}) — Profile, Exam Switcher & Tools`}
              aria-label="Open profile menu"
              className="w-9 h-9 rounded-full text-white text-xs font-extrabold inline-flex items-center justify-center shadow-sm ring-2 ring-transparent hover:ring-[#0b2545]/30 transition"
              style={{ backgroundColor: profile.avatar_color || '#0b2545' }}
            >
              {profile.name[0]?.toUpperCase() || 'U'}
            </button>
          </div>
        </div>
      </header>

      {/* Floating Exit Focus Mode Pill */}
      {focusMode && (
        <button
          type="button"
          onClick={exitFocusMode}
          className="tc-no-print fixed right-5 bottom-5 z-50 px-4 py-2.5 rounded-full bg-[#0b2545] text-white text-xs font-bold shadow-xl inline-flex items-center gap-2 hover:bg-[#133256]"
        >
          <Minimize2 className="w-4 h-4 text-amber-400" />
          Exit Focus
        </button>
      )}

      {/* App Download Banner — shows once after 7 days, fixed space to avoid layout shift */}
      {showDownloadBanner && (
        <div className="tc-no-print mb-3 px-3 sm:px-6">
          <div className="min-h-[96px] tc-surface border tc-border rounded-xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:flex-1">
              <div className="w-10 h-10 rounded-xl bg-[#0b2545]/10 border border-[#0b2545]/20 flex items-center justify-center shrink-0">
                <Download className="w-5 h-5 text-[#c96a08]" />
              </div>
              <div>
                <div className="font-serif font-bold text-sm tc-ink leading-tight">Download Toppercompass App</div>
                <div className="text-[11px] tc-muted">Study offline · Prepare · Practice · Perform · One-tap install</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setDownloadBannerDismissed(true); try { localStorage.setItem('tc_app_download_dismissed', '1'); } catch {} } }
              className="shrink-0 px-4 py-2 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-xs font-bold"
            >
              Install Now
            </button>
          </div>
        </div>
      )}

      {/* DUAL LAYOUT: LEFT STICKY SYLLABUS TREE + MAIN READING CONTENT */}
      <div className="flex flex-1 min-w-0">
        {!focusMode && (
          <SyllabusSidebar
            open={leftOpen}
            onCloseMobile={() => setLeftOpen(false)}
            exams={boot.exams}
            activeExamId={activeExamId}
            onSelectExam={handleSelectExam}
            papers={examData.papers}
            chapters={examData.chapters}
            activeChapterId={route === 'chapter' ? activeChapterId : ''}
            onSelectChapter={handleSelectChapter}
            onGoHome={() => setRoute('home')}
            profileState={boot.state}
          />
        )}

        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className={`mx-auto ${route === 'booklet' ? 'max-w-[1180px]' : prefs.width === 'wide' ? 'max-w-[1160px]' : 'max-w-[920px]'}`}>
            {/* 7-Day Free Trial / Role Access Status Banner (Learners only) */}
            {featureOn('banners') && boot.access && !boot.access.isAdmin && !boot.access.paidExams?.length && (
              <div className="tc-no-print mb-4 px-4 py-2.5 rounded-xl border border-amber-300/80 dark:border-amber-700 bg-amber-50/90 dark:bg-amber-950/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-amber-900 dark:text-amber-200 font-medium">
                  {trialActive ? (
                    <>
                      <strong>7-Day Free Trial:</strong> {trialDaysLeft} day{trialDaysLeft === 1 ? '' : 's'} left{' '}
                      <span className="font-mono text-amber-800 dark:text-amber-300 ml-1">({Math.max(0, Math.floor((boot.access.trialEndsAt - Date.now()) / 36e5))}h {Math.max(0, Math.floor(((boot.access.trialEndsAt - Date.now()) % 36e5) / 6e4))}m remaining)</span>
                      of full access to courses, PYQs &amp; AI evaluator.
                    </>
                  ) : (
                    <><strong>Trial Ended:</strong> You are on limited preview access. Upgrade to unlock all courses, mocks &amp; PDF downloads.</>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setPricingOpen(true)}
                  className="px-3 py-1 rounded-lg bg-[#0b2545] hover:bg-[#133256] text-white text-[11px] font-bold shrink-0"
                >
                  Upgrade Pass (₹299+)
                </button>
              </div>
            )}
            {route === 'home' && (
              <HomeView
                exam={activeExam}
                exams={boot.exams}
                papers={examData.papers}
                chapters={examData.chapters}
                profile={profile}
                state={boot.state}
                counts={boot.counts}
                onSelectExam={handleSelectExam}
                onSelectChapter={handleSelectChapter}
                onNavigate={setRoute}
                onOpenPricing={() => setPricingOpen(true)}
                onOpenPomodoro={() => setPomoOpen(true)}
              />
            )}

            {route === 'chapter' && activeChapterId && (() => {
              const chIdx = examData.chapters.findIndex(c => c.id === activeChapterId);
              const isLockedByTrial =
                Boolean(boot.access && !boot.access.isAdmin && !boot.access.trialActive && !(boot.access.paidExams || []).includes(activeExamId)) &&
                chIdx >= 2;
              if (isLockedByTrial) {
                return (
                  <div className="tc-surface rounded-2xl p-8 text-center space-y-4 border tc-border shadow-sm my-6">
                    <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 dark:bg-amber-900/40 text-[#c96a08] flex items-center justify-center">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h2 className="font-serif text-xl font-bold tc-ink">Upgrade to unlock this chapter</h2>
                    <p className="text-xs sm:text-sm tc-muted max-w-md mx-auto leading-relaxed">
                      Your 7-day free trial has ended. You can still read the first <strong>3 sample chapters</strong> free — unlock the full {activeExam.title} course, 15-year PYQs, AI Mains evaluator &amp; A4 Booklet PDFs with an Exam Pass.
                    </p>
                    <button
                      type="button"
                      onClick={() => setPricingOpen(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-xs sm:text-sm font-bold shadow"
                    >
                      <CreditCard className="w-4 h-4 text-amber-300" /> View Exam Passes (₹299+)
                    </button>
                  </div>
                );
              }
              return (
                <ChapterReaderView
                  chapterId={activeChapterId}
                  allChapters={examData.chapters}
                  atlasMaps={examData.maps}
                  profile={profile}
                  userNote={boot.state.userNotes[activeChapterId]}
                  highlights={boot.state.highlights?.[activeChapterId] || []}
                  isBookmarked={!!boot.state.bookmarks[activeChapterId]}
                  highlight={false}
                  aiConfig={boot.aiConfig}
                  examTitle={activeExam.title}
                  onSelectChapter={handleSelectChapter}
                  onUpdateNote={handleUpdateNote}
                  onToggleBookmark={handleToggleBookmark}
                  onAddHighlight={handleAddHighlight}
                  onDeleteHighlight={handleDeleteHighlight}
                  onOpenAIChat={(t, c) => { setChatCtx({ title: t, context: c }); setChatOpen(true); }}
                  onChapterSaved={handleChapterSaved}
                  onChapterDeleted={async () => {
                    await refreshExam();
                    setActiveChapterId('');
                    setRoute('admin');
                  }}
                  onOpenBookletFor={cid => {
                    setBookletPreselect(cid);
                    setRoute('booklet');
                  }}
                />
              );
            })()}

            {route === 'tests' && (
              <TestsView profile={profile} onSubmitted={loadBootstrap} />
            )}

            {route === 'analytics' && (featureOn('other') && featureOn('analytics') ? (
              <AnalyticsView
                chapters={examData.chapters}
                state={boot.state}
                profile={profile}
                onSaveGoal={async goalPlan => {
                  await handleUpdatePrefs({ goal_plan: goalPlan });
                  await api.updateProfile(profile.id, { target_date: goalPlan.exam_date, daily_goal_min: goalPlan.daily_minutes });
                  await loadBootstrap();
                }}
              />
            ) : (
              <FeatureLocked
                title="Extras are disabled"
                text="The administrator has turned off the analytics and study-extras tools for your account."
              />
            ))}

            {route === 'bookmarks' && (
              <BookmarksView chapters={examData.chapters} state={boot.state} onSelectChapter={handleSelectChapter} />
            )}

            {route === 'booklet' && (featureOn('pdf_print') ? (
              boot.access && !boot.access.isAdmin && !boot.access.trialActive && !(boot.access.paidExams || []).includes(activeExamId) ? (
                <div className="tc-surface rounded-2xl p-8 text-center space-y-4 border tc-border shadow-sm my-6">
                  <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 dark:bg-amber-900/40 text-[#c96a08] flex items-center justify-center">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h2 className="font-serif text-xl font-bold tc-ink">Booklet PDF Export requires an active pass</h2>
                  <p className="text-xs sm:text-sm tc-muted max-w-md mx-auto">
                    Your 7-day free trial has ended. Upgrade to generate full A4 two-column PDF booklets for {activeExam.title}.
                  </p>
                  <button type="button" onClick={() => setPricingOpen(true)} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b2545] text-white text-xs sm:text-sm font-bold">
                    <CreditCard className="w-4 h-4 text-amber-300" /> Upgrade Now
                  </button>
                </div>
              ) : (
                <BookletExportView
                  exam={activeExam}
                  chapters={examData.chapters}
                  atlasMaps={examData.maps}
                  preselectedChapterId={bookletPreselect}
                  pdfMarkdownEnabled={featureOn('pdf_markdown')}
                />
              )
            ) : (
              <FeatureLocked
                title="PDF printing is disabled"
                text="The administrator has turned off PDF booklet printing for your account. Ask an administrator to re-enable PDF Booklet Print when needed."
              />
            ))}

            {route === 'syllabus' && (
              <SyllabusView items={examData.syllabus} ticks={boot.state.syllabusTicks} onToggle={handleToggleSyllabus} />
            )}

            {route === 'books' && (featureOn('other') && featureOn('books') ? (
              <BooksView books={examData.books} ticks={boot.state.bookTicks} onToggle={handleToggleBook} />
            ) : (
              <FeatureLocked
                title="Books tracker is disabled"
                text="The administrator has turned off the standard books tracker for your account."
              />
            ))}

            {route === 'maps' && (featureOn('other') && featureOn('maps') ? (
              <MapsAtlasView maps={examData.maps} />
            ) : (
              <FeatureLocked
                title="Atlas & maps are disabled"
                text="The administrator has turned off interactive maps for your account."
              />
            ))}

            {route === 'plan' && (featureOn('other') && featureOn('study_plan') ? (
              <StudyPlanView
                exam={activeExam}
                exams={boot.exams}
                profile={profile}
                onNavigate={(r: string) => setRoute(r as any)}
                onSavePlan={async val => {
                  await api.savePlan(val);
                  setBoot(b => b ? { ...b, planMarkdown: val } : b);
                }}
              />
            ) : (
              <FeatureLocked
                title="Study plan extras are disabled"
                text="The administrator has turned off the AI/extra study plan tools for your account."
              />
            ))}

            {route === 'ai' && (
              <AISettingsView aiConfig={boot.aiConfig} onSave={handleSaveAIConfig} />
            )}

            {route === 'admin' && (effectiveIsAdmin || effectiveIsContributor) && (
              <AdminCurriculumView
                exam={activeExam}
                papers={examData.papers}
                chapters={examData.chapters}
                profile={profile}
                isAdmin={effectiveIsAdmin}
                onRefresh={refreshExam}
                onSelectChapter={handleSelectChapter}
              />
            )}
            {route === 'admin' && !effectiveIsAdmin && !effectiveIsContributor && (
              <div className="tc-surface rounded-2xl p-8 text-center space-y-2 border tc-border my-6">
                <Lock className="w-7 h-7 mx-auto text-[#c96a08]" />
                <div className="font-serif font-bold text-lg tc-ink">Admin Access Only</div>
                <p className="text-xs tc-muted">
                  {previewRole === 'learner'
                    ? 'You are in learner preview. Switch back to Admin from the profile menu.'
                    : 'Only administrators can open this panel. Ask the administrator for access.'}
                </p>
              </div>
            )}

            {route === 'settings' && (
              <SettingsView
                profile={profile}
                onUpdateProfile={async patch => {
                  const res = await api.updateProfile(profile.id, patch);
                  setBoot(b => b ? {
                    ...b,
                    activeProfile: res.profile,
                    profiles: b.profiles.map(p => (p.id === res.profile.id ? res.profile : p))
                  } : b);
                }}
              />
            )}

            {route === 'notfound' && (
              <NotFoundView
                path={window.location.pathname}
                onGoHome={() => setRoute('home')}
                onOpenSearch={() => setSearchOpen(true)}
              />
            )}
          </div>
        </main>
      </div>

      {/* RIGHT PROFILE DRAWER (Secondary Tools, Exam Switcher, Switcher, Role, AI, Settings) */}
      <ProfileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        route={route === 'notfound' ? 'home' : route}
        onNavigate={r => {
          startTransition(() => {
            if (r === 'booklet') setBookletPreselect(undefined);
            setRoute(r);
          });
        }}
        exams={boot.exams}
        activeExamId={activeExamId}
        onSelectExam={handleSelectExam}
        profiles={boot.profiles}
        activeProfile={profile}
        previewRole={previewRole}
        onSwitchProfile={handleSwitchProfile}
        onImpersonate={handleImpersonate}
        onCreateProfile={handleCreateProfile}
        onToggleRole={handleToggleRole}
        canSwitchAll={profile.role === 'admin'}
        canCreateContributor={effectiveIsAdmin}
        onLogout={() => { setPreviewRole(null); api.logout().then(loadBootstrap); }}
        onOpenPricing={() => setPricingOpen(true)}
        prefs={prefs}
        onUpdatePrefs={handleUpdatePrefs}
        bookmarkCount={Object.keys(boot.state.bookmarks).length}
        testCount={boot.state.tests.length}
      />

      {/* FLOATING AI BOT FAB IN BOTTOM-RIGHT CORNER */}
      {!focusMode && !chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          aria-label="Open AI Study Mentor"
          title="Ask Toppercompass AI Mentor"
          className="tc-no-print fixed bottom-4 right-4 z-[45] w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#0b2545] to-[#133b6a] text-white shadow-xl ring-2 ring-[#d97706]/80 flex items-center justify-center hover:scale-105 transition"
        >
          <Bot className="w-6 h-6 text-amber-300" />
        </button>
      )}

      {/* CONTEXT-AWARE AI CHATBOT (With Full-Screen & Concept Maps) */}
      <AIChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        chapterTitle={route === 'chapter' ? chatCtx.title : ''}
        chapterContext={route === 'chapter' ? chatCtx.context : ''}
        aiEnabled={aiChatEnabled}
      />

      {/* CUSTOM POMODORO TIMER + SKIPPABLE BREAK REMINDERS */}
      <PomodoroWidget open={pomoOpen} onClose={() => setPomoOpen(false)} />

      {/* STUDY REMINDER POP-UP TOAST */}
      {dueReminder && (
        <div className="tc-no-print fixed top-20 left-1/2 -translate-x-1/2 z-[75] w-[340px] max-w-[calc(100vw-2rem)] tc-surface border-2 border-[#0b2545] rounded-2xl shadow-2xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#c96a08]">
              <Bell className="w-4 h-4" /> Study Reminder · {dueReminder.time}
            </span>
            <button type="button" onClick={() => setDueReminder(null)} className="p-0.5 tc-muted hover:tc-ink">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm font-semibold tc-ink">{dueReminder.text}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                try {
                  const list = JSON.parse(localStorage.getItem('tc_study_reminders_v1') || '[]');
                  localStorage.setItem('tc_study_reminders_v1', JSON.stringify(list.map((r: any) => r.id === dueReminder.id ? { ...r, done: true } : r)));
                } catch {}
                setDueReminder(null);
              }}
              className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
            >
              Mark Done
            </button>
            <button type="button" onClick={() => setDueReminder(null)} className="px-3 py-1.5 rounded-lg border tc-border text-xs font-bold tc-muted">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* FIRST-TIME GOOGLE ONBOARDING MODAL */}
      {profile.onboarded === 0 && (
        <OnboardingModal
          profile={profile}
          exams={boot.exams}
          onDone={async updated => {
            setBoot(b => b ? { ...b, activeProfile: updated } : b);
            if (updated.exam_id !== activeExamId) await handleSelectExam(updated.exam_id);
          }}
        />
      )}

      {/* RAZORPAY PRICING / UPGRADE MODAL */}
      <PricingModal open={pricingOpen} onClose={() => setPricingOpen(false)} profile={profile} />

      {/* PWA INSTALL POPUP (Each new session on Desktop, iPad, Phone) */}
      <PWAInstallPrompt />

      {/* QUICK SEARCH MODAL (Ctrl+K) WITH HIGHLIGHTED SNIPPETS */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center pt-[8vh] px-3 sm:px-4 tc-no-print" onClick={() => setSearchOpen(false)}>
          <div className="w-full max-w-2xl tc-surface rounded-2xl shadow-2xl border tc-border overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 px-4 py-3 border-b tc-border">
              <Search className="w-4 h-4 tc-muted" />
              <input
                autoFocus
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder={`Search all ${activeExam.title} chapters & notes…`}
                className="flex-1 bg-transparent outline-none text-sm tc-ink"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="p-1 rounded hover:bg-slate-200/60 dark:hover:bg-slate-700">
                <X className="w-4 h-4 tc-muted" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto tc-scroll p-2 space-y-1">
              {!searchQ.trim() ? (
                <div className="p-6 text-center text-xs tc-muted">Type any keyword (e.g., “Bhimbetka”, “Preamble”, “Monsoon”, “String of Pearls”)</div>
              ) : searchHits.length === 0 ? (
                <div className="p-6 text-center text-xs tc-muted">No matching chapters found.</div>
              ) : (
                searchHits.map(ch => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      handleSelectChapter(ch.id);
                      setSearchOpen(false);
                      setSearchQ('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-[#0b2545]/8 dark:hover:bg-blue-900/30 border border-transparent hover:border-[#0b2545]/15 transition space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                      <div className="font-serif font-bold text-sm tc-ink truncate">{highlightSearchText(ch.title, searchQ)}</div>
                      <VerifiedIcon verified={!!ch.is_verified} size="sm" />
                    </div>
                    </div>
                    <div className="text-[11px] text-[#c96a08] font-medium">
                      {ch.paper_title} · {ch.subject}{ch.unit ? ` · ${ch.unit}` : ''}
                    </div>
                    {ch.snippet && (
                      <div className="text-[11.5px] tc-soft leading-relaxed line-clamp-2">
                        {highlightSearchText(ch.snippet, searchQ)}
                      </div>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
