import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot, Maximize2, Minimize2, PanelLeft, Search, Shield, X
} from 'lucide-react';
import type {
  ActiveRoute, AIConfig, Chapter, ChapterMeta, Profile, ProfilePrefs, ProfileState, UserNote
} from './types';
import { api, type BootstrapPayload, type ExamPayload } from './services/api';
import { BrandEmblem } from './components/BrandEmblem';
import { SyllabusSidebar } from './components/SyllabusSidebar';
import { ProfileDrawer } from './components/ProfileDrawer';
import { AIChatDrawer } from './components/AIChatDrawer';
import { LandingPage } from './components/LandingPage';
import { NotFoundView } from './components/NotFoundView';
import { HomeView } from './views/HomeView';
import { ChapterReaderView } from './views/ChapterReaderView';
import { BookletExportView } from './views/BookletExportView';
import { TestsView } from './views/TestsView';
import {
  AdminCurriculumView, AISettingsView, AnalyticsView, BookmarksView,
  BooksView, MapsAtlasView, PlanView, SettingsView, SyllabusView
} from './views/ToolsViews';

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
  const [focusMode, setFocusMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchHits, setSearchHits] = useState<ChapterMeta[]>([]);
  const [err, setErr] = useState('');
  const [sessionSec, setSessionSec] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatCtx, setChatCtx] = useState<{ title: string; context: string }>({ title: '', context: '' });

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

  // Apply reading theme, font & font size cleanly to document root
  const prefs: ProfilePrefs = boot?.activeProfile?.prefs || { theme: 'ivory', font: 'serif', fontSize: 16, width: 'normal', highlight: true };
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.tcTheme = prefs.theme || 'ivory';
    r.classList.toggle('dark', prefs.theme === 'dark');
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

  const handleSelectExam = async (examId: string) => {
    setActiveExamId(examId);
    const ex = await api.getExam(examId);
    setExamData(ex);
    setActiveChapterId('');
    setRoute('home');
    if (boot?.activeProfile) {
      await api.updateProfile(boot.activeProfile.id, { exam_id: examId });
    }
  };

  const handleSelectChapter = (id: string) => {
    setActiveChapterId(id);
    setRoute('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    api.getChapter(id)
      .then(res => {
        const ctx = res.chapter.blocks.map(b => `${b.title}\n${b.body}`).join('\n\n').slice(0, 4500);
        setChatCtx({ title: res.chapter.title, context: ctx });
      })
      .catch(() => {});
  };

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

  const handleSwitchProfile = async (profileId: string) => {
    const res = await api.switchProfile(profileId);
    setBoot(b => b ? { ...b, activeProfile: res.activeProfile, state: res.state } : b);
    if (res.activeProfile.exam_id !== activeExamId) {
      await handleSelectExam(res.activeProfile.exam_id);
    }
  };

  const handleCreateProfile = async (name: string, role: 'learner' | 'admin') => {
    const res = await api.createProfile({ name, role, exam_id: activeExamId });
    setBoot(b => b ? { ...b, profiles: [...b.profiles, res.profile], activeProfile: res.profile, state: res.state } : b);
  };

  const handleToggleRole = async () => {
    if (!boot?.activeProfile) return;
    const nextRole = boot.activeProfile.role === 'admin' ? 'learner' : 'admin';
    const res = await api.updateProfile(boot.activeProfile.id, { role: nextRole });
    setBoot(b => b ? {
      ...b,
      activeProfile: res.profile,
      profiles: b.profiles.map(p => (p.id === res.profile.id ? res.profile : p))
    } : b);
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

  const handleSaveAIConfig = async (cfg: AIConfig) => {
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
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 tc-muted">
        <BrandEmblem size={48} />
        <div className="font-serif text-lg font-bold tc-ink">Toppercompass</div>
        <div className="text-xs">Opening local SQLite curriculum database…</div>
      </div>
    );
  }

  const activeExam = boot.exams.find(e => e.id === activeExamId) || boot.exams[0];
  const profile = boot.activeProfile;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (boot.auth && !boot.auth.authenticated) {
    return (
      <LandingPage
        enableDefaultLogin={boot.auth.enableDefaultLogin}
        googleEnabled={boot.auth.googleEnabled}
        onDefaultLogin={async role => {
          await api.defaultLogin(role);
          await loadBootstrap();
        }}
        onGoogleLogin={async (email, name) => {
          await api.googleLogin(email, name);
          await loadBootstrap();
        }}
      />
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

          {/* Toppercompass Brand Emblem (compact on narrow phones) */}
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="flex items-center gap-2 text-left shrink-0 group"
          >
            <BrandEmblem size={30} />
            <span className="hidden sm:inline font-serif font-extrabold text-[15px] tracking-tight text-[#0b2545] dark:text-white group-hover:text-[#c96a08] transition">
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

            {/* Context-Aware AI Mentor Icon */}
            <button
              type="button"
              onClick={() => setChatOpen(o => !o)}
              aria-label="AI Study Mentor"
              title="Context-aware AI Mentor"
              className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center transition ${
                chatOpen ? 'bg-[#c96a08] text-white border-[#c96a08]' : 'tc-surface tc-border tc-soft hover:border-[#c96a08]'
              }`}
            >
              <Bot className="w-4 h-4" />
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
                title="Admin Mode active"
                className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/40 border border-amber-300 text-amber-800 dark:text-amber-300 inline-flex items-center justify-center"
              >
                <Shield className="w-3.5 h-3.5" />
              </span>
            )}

            {/* Minimal Circular Profile Avatar Trigger */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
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
              />
            )}

            {route === 'chapter' && activeChapterId && (
              <ChapterReaderView
                chapterId={activeChapterId}
                allChapters={examData.chapters}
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
                onOpenBookletFor={cid => {
                  setBookletPreselect(cid);
                  setRoute('booklet');
                }}
              />
            )}

            {route === 'tests' && (
              <TestsView profile={profile} onSubmitted={loadBootstrap} />
            )}

            {route === 'analytics' && (
              <AnalyticsView chapters={examData.chapters} state={boot.state} profile={profile} />
            )}

            {route === 'bookmarks' && (
              <BookmarksView chapters={examData.chapters} state={boot.state} onSelectChapter={handleSelectChapter} />
            )}

            {route === 'booklet' && (
              <BookletExportView
                exam={activeExam}
                chapters={examData.chapters}
                preselectedChapterId={bookletPreselect}
              />
            )}

            {route === 'syllabus' && (
              <SyllabusView items={examData.syllabus} ticks={boot.state.syllabusTicks} onToggle={handleToggleSyllabus} />
            )}

            {route === 'books' && (
              <BooksView books={examData.books} ticks={boot.state.bookTicks} onToggle={handleToggleBook} />
            )}

            {route === 'maps' && (
              <MapsAtlasView maps={examData.maps} />
            )}

            {route === 'plan' && (
              <PlanView
                planMarkdown={boot.planMarkdown}
                resourcesText={boot.resourcesText}
                onSavePlan={async val => {
                  await api.savePlan(val);
                  setBoot(b => b ? { ...b, planMarkdown: val } : b);
                }}
              />
            )}

            {route === 'ai' && (
              <AISettingsView aiConfig={boot.aiConfig} onSave={handleSaveAIConfig} />
            )}

            {route === 'admin' && (
              <AdminCurriculumView
                exam={activeExam}
                papers={examData.papers}
                chapters={examData.chapters}
                onRefresh={refreshExam}
                onSelectChapter={handleSelectChapter}
              />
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
          if (r === 'booklet') setBookletPreselect(undefined);
          setRoute(r);
        }}
        exams={boot.exams}
        activeExamId={activeExamId}
        onSelectExam={handleSelectExam}
        profiles={boot.profiles}
        activeProfile={profile}
        onSwitchProfile={handleSwitchProfile}
        onCreateProfile={handleCreateProfile}
        onToggleRole={handleToggleRole}
        onLogout={() => api.logout().then(loadBootstrap)}
        prefs={prefs}
        onUpdatePrefs={handleUpdatePrefs}
        bookmarkCount={Object.keys(boot.state.bookmarks).length}
        testCount={boot.state.tests.length}
      />

      {/* CONTEXT-AWARE AI CHATBOT */}
      <AIChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        chapterTitle={route === 'chapter' ? chatCtx.title : ''}
        chapterContext={route === 'chapter' ? chatCtx.context : ''}
      />

      {/* QUICK SEARCH MODAL (Ctrl+K) */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center pt-[10vh] px-4 tc-no-print" onClick={() => setSearchOpen(false)}>
          <div className="w-full max-w-xl tc-surface rounded-2xl shadow-2xl border tc-border overflow-hidden" onClick={e => e.stopPropagation()}>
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
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
              {!searchQ.trim() ? (
                <div className="p-6 text-center text-xs tc-muted">Type any keyword (e.g., “Bhimbetka”, “Preamble”, “Monsoon”, “Kavach”)</div>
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
                    className="w-full px-3 py-2.5 rounded-xl text-left hover:bg-[#0b2545]/10 dark:hover:bg-blue-900/30 transition"
                  >
                    <div className="font-serif font-bold text-sm tc-ink">{ch.title}</div>
                    <div className="text-[11px] tc-muted">{ch.paper_title} · {ch.subject} · {ch.unit}</div>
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
