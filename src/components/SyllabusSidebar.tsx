import React, { useMemo, useState } from 'react';
import {
  CheckCircle2, ChevronDown, ChevronRight, Filter, GraduationCap, Search, Star, X
} from 'lucide-react';
import type { ChapterMeta, Exam, Paper, ProfileState } from '../types';
import { VerifiedIcon } from '../components/VerifiedIcon';

interface Props {
  open: boolean;
  onCloseMobile: () => void;
  exams: Exam[];
  activeExamId: string;
  onSelectExam: (examId: string) => void;
  papers: Paper[];
  chapters: ChapterMeta[];
  activeChapterId: string;
  onSelectChapter: (id: string) => void;
  onGoHome: () => void;
  profileState: ProfileState;
}

export const SyllabusSidebar = React.memo(function SyllabusSidebar({
  open,
  onCloseMobile,
  exams,
  activeExamId,
  onSelectExam,
  papers,
  chapters,
  activeChapterId,
  onSelectChapter,
  onGoHome,
  profileState
}: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'saved'>('all');
  const [expandedPapers, setExpandedPapers] = useState<Record<string, boolean>>({});
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});

  const activeChapter = useMemo(() => chapters.find(c => c.id === activeChapterId), [chapters, activeChapterId]);

  const filtered = useMemo(() => {
    const ql = query.trim().toLowerCase();
    return chapters.filter(c => {
      const done = !!profileState.userNotes[c.id]?.is_completed;
      const saved = !!profileState.bookmarks[c.id];
      if (filter === 'unread' && done) return false;
      if (filter === 'saved' && !saved) return false;
      if (!ql) return true;
      return `${c.title} ${c.subject} ${c.unit} ${c.paper_title}`.toLowerCase().includes(ql);
    });
  }, [chapters, query, filter, profileState.userNotes, profileState.bookmarks]);

  const tree = useMemo(() => {
    const paperMap = new Map<string, { paper: Paper; subjects: Map<string, Map<string, ChapterMeta[]>> }>();
    for (const p of papers) {
      paperMap.set(p.id, { paper: p, subjects: new Map() });
    }
    for (const c of filtered) {
      if (!paperMap.has(c.paper_id)) {
        paperMap.set(c.paper_id, {
          paper: { id: c.paper_id, exam_id: c.exam_id, code: c.paper_title, title: c.paper_title, description: '', order_index: 99 },
          subjects: new Map()
        });
      }
      const pEntry = paperMap.get(c.paper_id)!;
      if (!pEntry.subjects.has(c.subject)) pEntry.subjects.set(c.subject, new Map());
      const uMap = pEntry.subjects.get(c.subject)!;
      const unitKey = c.unit || 'General';
      if (!uMap.has(unitKey)) uMap.set(unitKey, []);
      uMap.get(unitKey)!.push(c);
    }
    return [...paperMap.values()].filter(e => e.subjects.size > 0);
  }, [papers, filtered]);

  const totalDone = chapters.filter(c => profileState.userNotes[c.id]?.is_completed).length;
  const totalPct = chapters.length ? Math.round((totalDone / chapters.length) * 100) : 0;

  const isPaperOpen = (paperId: string) =>
    !!query || filter !== 'all' || (expandedPapers[paperId] ?? (activeChapter?.paper_id === paperId || paperId === papers[0]?.id));
  const isSubjectOpen = (paperId: string, subject: string) =>
    !!query || filter !== 'all' || (expandedSubjects[`${paperId}:${subject}`] ?? (activeChapter?.subject === subject || subject === 'Indian Art and Culture'));

  const allExpanded = papers.length > 0 && papers.every(p => expandedPapers[p.id] === true);
  const toggleExpandAll = () => {
    const next = !allExpanded;
    const pMap: Record<string, boolean> = {};
    const sMap: Record<string, boolean> = {};
    for (const { paper, subjects } of tree) {
      pMap[paper.id] = next;
      for (const subject of subjects.keys()) {
        sMap[`${paper.id}:${subject}`] = next;
      }
    }
    setExpandedPapers(pMap);
    setExpandedSubjects(sMap);
  };

  return (
    <>
      {/* Mobile / iPad overlay backdrop */}
      {open && (
        <div
          className="fixed inset-0 top-0 bg-slate-900/45 backdrop-blur-[1px] z-40 lg:hidden tc-no-print"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="Syllabus navigation"
        className={`tc-chrome tc-no-print fixed lg:sticky lg:self-start top-0 lg:top-[60px] left-0 z-50 lg:z-30 h-[100dvh] lg:h-[calc(100dvh-60px)] w-[300px] max-w-[85vw] shrink-0 tc-surface border-r tc-border flex flex-col shadow-2xl lg:shadow-none transition-transform duration-200 ease-out ${
          open
            ? 'translate-x-0 pointer-events-auto lg:flex'
            : '-translate-x-full pointer-events-none lg:hidden'
        }`}
      >
        {/* Exam Heading & Progress (Exam switcher moved to Right Profile Menu) */}
        <div className="p-3.5 border-b tc-border tc-surface-alt space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-amber-400 truncate">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span className="truncate">{exams.find(e => e.id === activeExamId)?.title || 'Syllabus'}</span>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close syllabus sidebar"
              className="lg:hidden p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-medium mb-1">
              <span className="tc-muted">Course Progress</span>
              <span className="font-bold tc-ink">{totalDone}/{chapters.length} ({totalPct}%)</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0b2545] to-[#d97706] transition-all duration-300"
                style={{ width: `${totalPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="p-3 border-b tc-border space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 tc-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search syllabus chapters…"
              className="w-full min-h-[38px] pl-8 pr-2.5 text-xs rounded-lg border tc-border tc-surface tc-ink focus:outline-none focus:ring-2 focus:ring-[#0b2545]/25 focus:border-[#0b2545]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="w-3 h-3 tc-muted shrink-0" />
            {(['all', 'unread', 'saved'] as const).map(f => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-2 py-1 rounded-full text-[11px] font-semibold border transition capitalize ${
                  filter === f
                    ? 'bg-[#0b2545]/10 text-[#0b2545] border-[#0b2545]/30 dark:bg-blue-900/40 dark:text-blue-200'
                    : 'tc-surface tc-muted tc-border'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={toggleExpandAll}
              className="text-[11px] font-semibold tc-muted hover:tc-ink transition"
              title={allExpanded ? 'Collapse all sections' : 'Expand all sections'}
            >
              {allExpanded ? 'Collapse all' : 'Expand all'}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-300/70 dark:border-amber-700/60 text-[11px] font-bold text-[#c96a08] dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition"
            >
              Overview
            </button>
          </div>
        </div>

        {/* Scrollable Hierarchy: Paper -> Subject -> Unit -> Chapter */}
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain tc-scroll px-2 py-2 space-y-1">
          {tree.length === 0 ? (
            <div className="text-center py-8 px-4 text-xs tc-muted">No chapters match your current filter.</div>
          ) : (
            tree.map(({ paper, subjects }) => {
              const pOpen = isPaperOpen(paper.id);
              const allPaperCh = [...subjects.values()].flatMap(u => [...u.values()].flat());
              const pDone = allPaperCh.filter(c => profileState.userNotes[c.id]?.is_completed).length;

              return (
                <div key={paper.id} className="rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedPapers(m => ({ ...m, [paper.id]: !pOpen }))}
                    className="w-full min-w-0 min-h-[42px] px-2.5 py-2 flex items-center gap-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition"
                  >
                    {pOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#0b2545] dark:text-amber-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 tc-muted shrink-0" />
                    )}
                    <span className="font-bold text-[13px] tc-ink truncate flex-1 min-w-0">{paper.code}</span>
                    <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 tc-muted tabular-nums">
                      {pDone}/{allPaperCh.length}
                    </span>
                  </button>

                  {pOpen && (
                    <div className="pl-2.5 pb-1 space-y-0.5">
                      {[...subjects.entries()].map(([subject, unitMap]) => {
                        const sKey = `${paper.id}:${subject}`;
                        const sOpen = isSubjectOpen(paper.id, subject);
                        const sChapters = [...unitMap.values()].flat();
                        const sDone = sChapters.filter(c => profileState.userNotes[c.id]?.is_completed).length;

                        return (
                          <div key={sKey}>
                            <button
                              type="button"
                              onClick={() => setExpandedSubjects(m => ({ ...m, [sKey]: !sOpen }))}
                              className="w-full min-h-[38px] px-2 py-1.5 flex items-center gap-1.5 rounded-md text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition"
                            >
                              {sOpen ? <ChevronDown className="w-3.5 h-3.5 tc-muted shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 tc-muted shrink-0" />}
                              <span className="text-xs font-semibold tc-soft truncate">{subject}</span>
                              <span className="ml-auto text-[10px] tc-muted tabular-nums">{sDone}/{sChapters.length}</span>
                            </button>

                            {sOpen && (
                              <div className="ml-3 pl-2.5 border-l tc-border space-y-2 py-1">
                                {[...unitMap.entries()].map(([unit, list]) => (
                                  <div key={unit}>
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#c96a08] px-1.5 py-0.5 mb-0.5">
                                      {unit}
                                    </div>
                                    <div className="space-y-0.5">
                                      {list.map(ch => {
                                        const isAct = ch.id === activeChapterId;
                                        const isDone = !!profileState.userNotes[ch.id]?.is_completed;
                                        const isSaved = !!profileState.bookmarks[ch.id];
                                        return (
                                          <button
                                            key={ch.id}
                                            type="button"
                                            onClick={() => {
                                              onSelectChapter(ch.id);
                                              if (window.innerWidth < 1024) onCloseMobile();
                                            }}
                                            className={`w-full min-h-[36px] px-2 py-1.5 rounded-md text-left flex items-start gap-2 text-[12px] leading-snug transition ${
                                              isAct
                                                ? 'bg-[#0b2545] text-white font-semibold shadow-sm'
                                                : 'tc-soft hover:bg-slate-100 dark:hover:bg-slate-800/60'
                                            }`}
                                          >
                                            <span className="mt-0.5 shrink-0">
                                              {isDone ? (
                                                <CheckCircle2 className={`w-3.5 h-3.5 ${isAct ? 'text-emerald-300' : 'text-emerald-600'}`} />
                                              ) : isSaved ? (
                                                <Star className={`w-3.5 h-3.5 ${isAct ? 'text-amber-300' : 'text-amber-500'} fill-current`} />
                                              ) : (
                                                <span className={`block w-1.5 h-1.5 rounded-full mt-1 ml-1 ${isAct ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600'}`} />
                                              )}
                                            </span>
                                            <span className="flex-1 break-words">
                                              {ch.title}
                                              <VerifiedIcon verified={!!ch.is_verified} size="sm" />
                                              {ch.is_foundation ? (
                                                <span className={`ml-1.5 inline-block px-1 py-0 rounded text-[9px] font-bold uppercase align-middle ${
                                                  isAct ? 'bg-amber-400/25 text-amber-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                                }`}>
                                                  {ch.is_stub ? 'Skeleton' : 'Core'}
                                                </span>
                                              ) : null}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </aside>
    </>
  );
});
