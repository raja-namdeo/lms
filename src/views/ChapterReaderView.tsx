import React, { useEffect, useState } from 'react';
import { marked } from 'marked';
import {
  ArrowLeft, ArrowRight, Bookmark, Bot, CheckCircle2, ChevronDown, ChevronUp,
  Clock, Edit3, FileDown, FileText, Plus, Printer, Save, Sparkles, StickyNote, Trash2, X
} from 'lucide-react';
import type {
  AIConfig, AtlasMap, Chapter, ChapterMeta, ContentBlock, MainsPYQ, PrelimsPYQ, Profile, UserHighlight, UserNote
} from '../types';
import { api } from '../services/api';
import { summarizeChapter } from '../services/aiService';
import { PedagogicalBlock, TempleArchitectureDiagram } from '../components/PedagogicalBlocks';
import { ChapterVideoModule, getAutoDiagramsForChapter } from '../components/VisualDiagrams';
import { chaptersToMarkdown, downloadTextFile } from '../components/MarkdownExporter';
import { VerifiedBadge } from '../components/VerifiedBadge';

interface Props {
  chapterId: string;
  allChapters: ChapterMeta[];
  atlasMaps?: AtlasMap[];
  profile: Profile;
  userNote?: UserNote;
  highlights?: UserHighlight[];
  isBookmarked: boolean;
  highlight: boolean;
  aiConfig: AIConfig;
  examTitle: string;
  onSelectChapter: (id: string) => void;
  onUpdateNote: (patch: {
    note_text?: string;
    is_completed?: boolean;
    confidence?: 'hard' | 'med' | 'easy';
    is_verified?: boolean;
  }) => Promise<void>;
  onToggleBookmark: (title: string) => Promise<void>;
  onAddHighlight?: (text: string, color: 'yellow' | 'green' | 'blue' | 'rose') => Promise<void>;
  onDeleteHighlight?: (id: string) => Promise<void>;
  onOpenAIChat?: (title: string, context: string) => void;
  onChapterSaved: (ch: Chapter) => void;
  onOpenBookletFor: (chapterId: string) => void;
  onChapterDeleted?: () => void;
}

export function ChapterReaderView({
  chapterId,
  allChapters,
  atlasMaps = [],
  profile,
  userNote,
  highlights = [],
  isBookmarked,
  highlight,
  aiConfig,
  examTitle,
  onSelectChapter,
  onUpdateNote,
  onToggleBookmark,
  onAddHighlight,
  onDeleteHighlight,
  onOpenAIChat,
  onChapterSaved,
  onOpenBookletFor,
  onChapterDeleted
}: Props) {
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [related, setRelated] = useState<{ prelims: PrelimsPYQ[]; mains: MainsPYQ[] }>({ prelims: [], mains: [] });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draftBlocks, setDraftBlocks] = useState<ContentBlock[]>([]);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [marginOpen, setMarginOpen] = useState(false);
  const [marginText, setMarginText] = useState('');
  const [marginSavedAt, setMarginSavedAt] = useState('');
  const [pyqOpen, setPyqOpen] = useState(false);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [aiOut, setAiOut] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [selText, setSelText] = useState('');
  const [evalModalQ, setEvalModalQ] = useState<string>('');
  const [evalOutline, setEvalOutline] = useState('');
  const [evalBusy, setEvalBusy] = useState(false);
  const [evalRes, setEvalRes] = useState<{ text: string; provider: string } | null>(null);
  const [evalErr, setEvalErr] = useState('');
  const isAdmin = profile.role === 'admin';

  const runMainsEvaluator = async () => {
    if (!evalOutline.trim()) {
      setEvalErr('Write a brief answer outline or points first.');
      return;
    }
    setEvalBusy(true);
    setEvalErr('');
    try {
      const r = await api.aiEvaluateMains(evalModalQ, evalOutline.trim(), examTitle);
      setEvalRes({ text: r.evaluation, provider: r.provider });
    } catch (e: any) {
      setEvalErr(e.message || 'Evaluation failed.');
    } finally {
      setEvalBusy(false);
    }
  };

  const handleDeleteCurrentChapter = async () => {
    if (!chapter || !confirm(`Permanently delete chapter "${chapter.title}"?`)) return;
    await api.deleteChapter(chapter.id);
    if (onChapterDeleted) onChapterDeleted();
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setEditing(false);
    setAiOut('');
    setPyqOpen(false);
    setRevealed({});
    api.getChapter(chapterId)
      .then(res => {
        if (!alive) return;
        setChapter(res.chapter);
        setDraftBlocks(res.chapter.blocks);
        setDraftTitle(res.chapter.title);
        setDraftSubtitle(res.chapter.subtitle || '');
        setRelated(res.related);
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [chapterId]);

  useEffect(() => {
    setMarginText(userNote?.note_text || '');
  }, [chapterId, userNote?.note_text]);

  if (loading) {
    return (
      <div className="py-16 text-center tc-muted text-sm">Loading textbook chapter from SQLite…</div>
    );
  }
  if (!chapter) {
    return (
      <div className="tc-surface rounded-2xl p-8 text-center">
        <div className="font-serif font-bold text-lg tc-ink mb-2">Chapter not found</div>
        <p className="text-sm tc-muted">Choose a topic from the left syllabus sidebar.</p>
      </div>
    );
  }

  const idx = allChapters.findIndex(c => c.id === chapter.id);
  const prev = idx > 0 ? allChapters[idx - 1] : null;
  const next = idx >= 0 && idx < allChapters.length - 1 ? allChapters[idx + 1] : null;
  const done = !!userNote?.is_completed;
  const verified = !!userNote?.is_verified;
  const conf = userNote?.confidence || 'med';

  const handleSaveChapter = async () => {
    setSaving(true);
    try {
      await api.updateChapter(chapter.id, { title: draftTitle, subtitle: draftSubtitle });
      const res = await api.saveBlocks(chapter.id, draftBlocks);
      setChapter(res.chapter);
      onChapterSaved(res.chapter);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const addBlock = (type: ContentBlock['block_type']) => {
    const defaults: Record<string, { title: string; body: string; meta?: any }> = {
      markdown: { title: 'Section', body: '### New Section\n\nWrite clear, structured textbook notes here.' },
      takeaways: { title: 'Key Takeaways', body: JSON.stringify(['Point 1', 'Point 2']) },
      prelims: { title: 'Prelims PYQ Pointers', body: JSON.stringify(['High-yield fact or common exam trap']) },
      mains: { title: 'Mains Practice Question', body: JSON.stringify(['Discuss the significance of this topic. (10 marks, 150 words)']) },
      glossary: { title: 'Glossary', body: JSON.stringify([{ term: 'Key Term', def: 'Concise definition.' }]) },
      timeline: { title: 'Chronology', body: JSON.stringify([{ year: 'Year', title: 'Event', detail: 'Impact.' }]) },
      comparison: { title: 'Comparison Table', body: JSON.stringify({ headers: ['Aspect', 'A', 'B'], rows: [['Feature', 'Detail', 'Detail']] }) },
      image: { title: 'Reference Plate', body: 'Caption & historical significance.', meta: { src: '', credit: 'Wikimedia Commons', sourceUrl: '', plate: 'Plate' } },
      video: { title: 'YouTube Course Lecture', body: 'Short description of what this lecture covers.', meta: { url: '', videoId: '' } }
    };
    const d = defaults[type] || defaults.markdown;
    setDraftBlocks(prev => [
      ...prev,
      {
        id: `${chapter.id}:b:new:${Date.now()}`,
        chapter_id: chapter.id,
        block_type: type,
        title: d.title,
        body: d.body,
        meta: d.meta || {},
        order_index: prev.length
      }
    ]);
  };

  const handleSaveMargin = async () => {
    await onUpdateNote({ note_text: marginText });
    setMarginSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  const handleAISummary = async () => {
    setAiBusy(true);
    try {
      const text = await summarizeChapter(chapter, aiConfig);
      setAiOut(text);
    } catch (e: any) {
      setAiOut(`Error: ${e.message}`);
    } finally {
      setAiBusy(false);
    }
  };

  const exportSingleMd = () => {
    const md = chaptersToMarkdown([chapter], chapter.title, examTitle);
    downloadTextFile(`${chapter.slug || 'chapter'}.md`, md);
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Breadcrumb Bar */}
      <div className="tc-no-print flex flex-wrap items-center gap-2 text-xs tc-muted">
        <span className="font-semibold text-[#0b2545] dark:text-amber-400">{examTitle}</span>
        <span>›</span>
        <span>{chapter.paper_title}</span>
        <span>›</span>
        <span>{chapter.subject}</span>
        {chapter.unit && (
          <>
            <span>›</span>
            <span className="text-[#c96a08] font-medium">{chapter.unit}</span>
          </>
        )}
        {chapter.era_tag && (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-[#0b2545]/10 text-[#0b2545] dark:bg-blue-900/40 dark:text-blue-200 font-bold text-[10px] uppercase tracking-wider">
            {chapter.era_tag}
          </span>
        )}
      </div>

      {/* Main Textbook Sheet */}
      <article className="tc-surface rounded-2xl shadow-sm overflow-hidden">
        {/* Government-Editorial Navy Accent Strip */}
        <div className="h-1.5 bg-gradient-to-r from-[#0b2545] via-[#1a3f6b] to-[#d97706]" />

        <div className="p-5 sm:p-8 lg:p-10">
          {/* Chapter Header */}
          <header className="border-b tc-border pb-6 mb-6">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-2.5 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase tracking-wider">
                {chapter.paper_title}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 tc-soft text-[11px] font-semibold">
                {chapter.subject}
              </span>
              {chapter.is_foundation ? (
                <span className="px-2.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                  {chapter.is_stub ? 'Syllabus Skeleton' : 'Core Foundation'}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-[11px] tc-muted ml-auto">
                <Clock className="w-3.5 h-3.5" />
                {Math.floor((userNote?.time_spent_sec || 0) / 60)}m studied
              </span>
            </div>

            {editing ? (
              <div className="space-y-2 mb-3">
                <input
                  value={draftTitle}
                  onChange={e => setDraftTitle(e.target.value)}
                  className="w-full text-2xl font-serif font-bold px-3 py-2 rounded-lg border tc-border tc-surface tc-ink"
                />
                <input
                  value={draftSubtitle}
                  onChange={e => setDraftSubtitle(e.target.value)}
                  placeholder="Optional concise subtitle…"
                  className="w-full text-sm px-3 py-1.5 rounded-lg border tc-border tc-surface tc-soft"
                />
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <h1 className="tc-chapter-title font-serif text-2xl sm:text-3xl lg:text-[2.1rem] font-bold tracking-tight tc-ink leading-tight">
                    {chapter.title}
                  </h1>
                  <div className="shrink-0 mt-1" title={chapter.is_verified ? 'Human-Verified by Admin' : 'Human Verification'}>
                    <VerifiedBadge
                      verified={!!chapter.is_verified}
                      verifiedBy={chapter.verified_by}
                      isAdmin={isAdmin}
                      onToggle={async () => {
                        const next = !chapter.is_verified;
                        const res = await api.toggleVerify(profile.id, 'chapter', chapter.id, next);
                        setChapter(c => c ? { ...c, is_verified: res.is_verified, verified_by: res.verified_by } : c);
                      }}
                    />
                  </div>
                </div>
                {chapter.subtitle && (
                  <p className="mt-2.5 text-sm sm:text-base tc-muted leading-relaxed max-w-3xl">
                    {chapter.subtitle}
                  </p>
                )}
              </>
            )}

            {/* Action Toolbar (Full Learner Autonomy — Edit Inline, Notes, Export!) */}
            <div className="tc-no-print flex flex-wrap items-center gap-2 mt-5">
              <button
                type="button"
                onClick={() => onUpdateNote({ is_completed: !done })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  done
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-[#0b2545] border-[#0b2545] text-white hover:bg-[#133256]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {done ? 'Completed ✓' : 'Mark Complete (+25 XP)'}
              </button>

              <button
                type="button"
                onClick={() => onToggleBookmark(chapter.title)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  isBookmarked
                    ? 'bg-amber-50 border-amber-400 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                    : 'tc-surface tc-border tc-soft hover:border-[#0b2545]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                {isBookmarked ? 'Saved' : 'Save'}
              </button>

              <button
                type="button"
                onClick={() => setEditing(e => !e)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  editing ? 'bg-amber-500 border-amber-500 text-white' : 'tc-surface tc-border tc-soft hover:border-[#0b2545]'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                {editing ? 'Cancel Edit' : 'Edit Chapter'}
              </button>

              <button
                type="button"
                onClick={() => setMarginOpen(o => !o)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border tc-surface tc-border tc-soft hover:border-[#0b2545]"
              >
                <StickyNote className="w-3.5 h-3.5 text-[#c96a08]" />
                Margin Notes
                {marginText.trim() && <span className="w-1.5 h-1.5 rounded-full bg-[#c96a08]" />}
              </button>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => onOpenBookletFor(chapter.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border tc-border tc-surface tc-soft hover:border-[#0b2545]"
                  title="Build PDF Booklet"
                >
                  <Printer className="w-3.5 h-3.5" /> PDF
                </button>
                <button
                  type="button"
                  onClick={exportSingleMd}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border tc-border tc-surface tc-soft hover:border-[#0b2545]"
                  title="Export Markdown (.md)"
                >
                  <FileDown className="w-3.5 h-3.5" /> .md
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleDeleteCurrentChapter}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    title="Delete this chapter (Admin)"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* AI Summarizer Preview / Live Result */}
          {aiOut && (
            <div className="tc-no-print mb-6 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 inline-flex items-center gap-1.5">
                  <Bot className="w-4 h-4" /> DeepSeek AI Summary
                </span>
                <button type="button" onClick={() => setAiOut('')} className="p-1 rounded hover:bg-amber-200/50">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm tc-ink leading-relaxed">{aiOut}</pre>
            </div>
          )}

          {/* Collapsible Personal Margin Notes Panel */}
          {marginOpen && (
            <div className="tc-no-print mb-6 rounded-xl border-2 border-dashed border-[#c96a08]/50 tc-surface-alt p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#9a4a0a] dark:text-amber-400 inline-flex items-center gap-1.5">
                  <StickyNote className="w-4 h-4" /> Personal Margin Notes &amp; Highlights (Saved to SQLite)
                </span>
                {marginSavedAt && <span className="text-[11px] text-emerald-700 font-semibold">Saved {marginSavedAt}</span>}
              </div>
              <textarea
                rows={4}
                value={marginText}
                onChange={e => setMarginText(e.target.value)}
                placeholder="Jot your own mnemonics, Supreme Court cases, committee names, or doubts…"
                className="w-full p-3 rounded-lg border tc-border tc-surface tc-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#c96a08]/30"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="tc-muted font-medium">Confidence:</span>
                  {(['hard', 'med', 'easy'] as const).map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onUpdateNote({ confidence: c })}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                        conf === c ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface tc-muted tc-border'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSaveMargin}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c96a08] text-white text-xs font-bold hover:bg-[#9a4a0a]"
                >
                  <Save className="w-3.5 h-3.5" /> Save Margin Note
                </button>
              </div>
            </div>
          )}

          {/* MAIN CONTENT: VIEW MODE vs INLINE BLOCK EDITOR */}
          {editing ? (
            <div className="space-y-4">
              {draftBlocks.map((b, bi) => (
                <div key={b.id || bi} className="p-4 rounded-xl border tc-border tc-surface-alt space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                      {b.block_type}
                    </span>
                    <input
                      value={b.title}
                      onChange={e => setDraftBlocks(list => list.map((x, i) => i === bi ? { ...x, title: e.target.value } : x))}
                      placeholder="Block heading…"
                      className="flex-1 min-w-[180px] px-2.5 py-1 text-xs font-semibold rounded border tc-border tc-surface tc-ink"
                    />
                    <button
                      type="button"
                      disabled={bi === 0}
                      onClick={() => setDraftBlocks(list => {
                        const copy = [...list];
                        [copy[bi - 1], copy[bi]] = [copy[bi], copy[bi - 1]];
                        return copy;
                      })}
                      className="p-1 rounded border tc-border tc-surface disabled:opacity-30"
                      title="Move up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={bi === draftBlocks.length - 1}
                      onClick={() => setDraftBlocks(list => {
                        const copy = [...list];
                        [copy[bi + 1], copy[bi]] = [copy[bi], copy[bi + 1]];
                        return copy;
                      })}
                      className="p-1 rounded border tc-border tc-surface disabled:opacity-30"
                      title="Move down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftBlocks(list => list.filter((_, i) => i !== bi))}
                      className="p-1 rounded border border-red-300 text-red-600 hover:bg-red-50"
                      title="Delete block"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={b.block_type === 'markdown' ? 12 : 5}
                    value={typeof b.body === 'string' ? b.body : JSON.stringify(b.body, null, 2)}
                    onChange={e => setDraftBlocks(list => list.map((x, i) => i === bi ? { ...x, body: e.target.value } : x))}
                    className="w-full p-3 font-mono text-xs rounded-lg border tc-border tc-surface tc-ink focus:outline-none focus:ring-2 focus:ring-[#0b2545]/25"
                  />
                  {b.block_type === 'image' && (
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        value={b.meta?.src || ''}
                        onChange={e => setDraftBlocks(list => list.map((x, i) => i === bi ? { ...x, meta: { ...x.meta, src: e.target.value } } : x))}
                        placeholder="Wikimedia Commons image URL…"
                        className="px-2.5 py-1.5 text-xs rounded border tc-border tc-surface tc-ink"
                      />
                      <input
                        value={b.meta?.credit || ''}
                        onChange={e => setDraftBlocks(list => list.map((x, i) => i === bi ? { ...x, meta: { ...x.meta, credit: e.target.value } } : x))}
                        placeholder="Attribution / Credit…"
                        className="px-2.5 py-1.5 text-xs rounded border tc-border tc-surface tc-ink"
                      />
                    </div>
                  )}
                  {b.block_type === 'video' && (
                    <input
                      value={b.meta?.url || ''}
                      onChange={e => setDraftBlocks(list => list.map((x, i) => i === bi ? { ...x, meta: { ...x.meta, url: e.target.value } } : x))}
                      placeholder="Paste YouTube URL (e.g. https://www.youtube.com/watch?v=...) or 11-char video ID"
                      className="w-full px-2.5 py-1.5 text-xs rounded border tc-border tc-surface tc-ink"
                    />
                  )}
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-1.5 pt-2">
                <span className="text-xs font-bold tc-muted mr-1">+ Add block:</span>
                {(['markdown', 'takeaways', 'comparison', 'timeline', 'prelims', 'mains', 'glossary', 'image', 'video'] as const).map(tp => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => addBlock(tp)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold border tc-border tc-surface tc-soft hover:border-[#0b2545] capitalize inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> {tp}
                  </button>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t tc-border">
                <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg border tc-border tc-surface text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveChapter}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-bold hover:bg-[#133256]"
                >
                  <Save className="w-3.5 h-3.5" /> {saving ? 'Saving to SQLite…' : 'Save Chapter Changes'}
                </button>
              </div>
            </div>
          ) : (
            <div
              onMouseUp={() => {
                const txt = window.getSelection()?.toString().trim() || '';
                setSelText(txt.length >= 6 && txt.length <= 600 ? txt : '');
              }}
            >
              {/* Floating Selection Highlight Toolbar */}
              {selText && onAddHighlight && (
                <div className="tc-no-print sticky top-[68px] z-30 mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full tc-surface border tc-border shadow-lg text-xs">
                  <span className="tc-muted font-semibold">Highlight:</span>
                  {([
                    ['yellow', '#fde047'],
                    ['green', '#86efac'],
                    ['blue', '#93c5fd'],
                    ['rose', '#fda4af']
                  ] as const).map(([c, hex]) => (
                    <button
                      key={c}
                      type="button"
                      title={`Save ${c} highlight`}
                      onClick={async () => {
                        await onAddHighlight(selText, c);
                        setSelText('');
                        window.getSelection()?.removeAllRanges();
                      }}
                      className="w-5 h-5 rounded-full border border-black/15 hover:scale-110 transition"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <button type="button" onClick={() => setSelText('')} className="p-0.5 tc-muted hover:tc-ink">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {chapter.blocks.map(b => (
                <PedagogicalBlock
                  key={b.id}
                  block={b}
                  highlight={false}
                  onEvaluateMains={q => { setEvalModalQ(q); setEvalOutline(''); setEvalRes(null); setEvalErr(''); }}
                />
              ))}

              {/* Auto-inject accurate projected atlas maps, vector diagrams & guaranteed 1 visual/page */}
              {getAutoDiagramsForChapter(chapter, atlasMaps)}

              {/* Embedded Course Video Lecture Module (real embed where verified + targeted lecture player) */}
              <ChapterVideoModule chapter={chapter} isAdmin={isAdmin} />

              {/* Auto-inject crisp vector Temple Architecture Diagram on relevant Art & Culture chapters */}
              {/temple styles|dravida temple|architecture/i.test(chapter.title) && chapter.subject === 'Indian Art and Culture' && (
                <TempleArchitectureDiagram />
              )}

              {/* Standard References Footer (NCERT + Standard Source) */}
              {!chapter.blocks.some(b => /References &amp; Further Reading|ncert\.nic\.in/i.test(b.body || '')) && (
                <div className="mt-8 pt-4 border-t tc-border text-xs tc-muted space-y-1">
                  <div className="font-extrabold uppercase tracking-wider text-[10px]">Standard References</div>
                  <p>
                    Primary: <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noreferrer" className="text-[#0b2545] dark:text-amber-400 hover:underline font-medium">NCERT Textbooks (Classes VI–XII)</a>
                    {' · '}
                    <span>{chapter.subject === 'Polity and Constitution' ? 'M. Laxmikanth — Indian Polity' : chapter.subject === 'Modern Indian History' ? 'Spectrum — Modern India' : chapter.subject === 'Geography' ? 'G. C. Leong — Physical Geography' : chapter.subject === 'Indian Economy' ? 'Vivek Singh / Economic Survey' : chapter.subject === 'Indian Art and Culture' ? 'Nitin Singhania — Art & Culture' : 'Standard UPSC Reference & Official Reports (PIB / PRS)'}</span>
                  </p>
                </div>
              )}

              {/* Saved Personal Highlights Strip */}
              {highlights.length > 0 && (
                <div className="tc-no-print mt-6 pt-4 border-t tc-border space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider tc-muted">
                    My Saved Highlights ({highlights.length})
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {highlights.map(h => {
                      const bg =
                        h.color === 'green' ? 'bg-emerald-100/80 border-emerald-400 text-emerald-950' :
                        h.color === 'blue' ? 'bg-blue-100/80 border-blue-400 text-blue-950' :
                        h.color === 'rose' ? 'bg-rose-100/80 border-rose-400 text-rose-950' :
                        'bg-yellow-100/90 border-yellow-400 text-yellow-950';
                      return (
                        <div key={h.id} className={`flex items-start justify-between gap-2 px-3 py-2 rounded-lg border-l-4 text-xs leading-relaxed ${bg}`}>
                          <span>“{h.selected_text}”</span>
                          {onDeleteHighlight && (
                            <button type="button" onClick={() => onDeleteHighlight(h.id)} title="Remove highlight" className="opacity-60 hover:opacity-100 shrink-0">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </article>

      {/* Related PYQs Drawer (Matched from SQLite bank) */}
      {(related.prelims.length > 0 || related.mains.length > 0) && (
        <section className="tc-no-print tc-surface rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif font-bold text-base tc-ink inline-flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#c96a08]" />
                Related Past-Year Questions ({related.prelims.length + related.mains.length})
              </h2>
              <p className="text-xs tc-muted">Matched live from your SQLite PYQ archive</p>
            </div>
            <button
              type="button"
              onClick={() => setPyqOpen(o => !o)}
              className="px-3 py-1.5 rounded-lg border tc-border tc-surface-alt text-xs font-semibold tc-ink hover:border-[#0b2545]"
            >
              {pyqOpen ? 'Hide PYQs' : 'Show PYQs'}
            </button>
          </div>
          {pyqOpen && (
            <div className="mt-4 space-y-3">
              {related.prelims.map((q, qi) => (
                <div key={q.id} className="p-3.5 rounded-xl border tc-border tc-surface-alt text-sm">
                  <div className="flex gap-2 mb-1.5">
                    <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold">Prelims {q.year_label}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-semibold tc-soft">{q.subject}</span>
                  </div>
                  <p className="whitespace-pre-line text-xs sm:text-sm tc-ink leading-relaxed mb-2">{q.question}</p>
                  <ol className="list-[lower-alpha] pl-5 text-xs tc-soft space-y-1 mb-2">
                    {q.options.map((opt, oi) => (
                      <li key={oi} className={revealed[qi] && q.answer_idx === oi ? 'font-bold text-emerald-700 dark:text-emerald-400' : ''}>
                        {opt}
                      </li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    onClick={() => setRevealed(r => ({ ...r, [qi]: !r[qi] }))}
                    className="text-[11px] font-bold text-[#c96a08] hover:underline"
                  >
                    {revealed[qi] ? 'Hide Key' : 'Reveal Key'}
                  </button>
                  {revealed[qi] && (
                    <div className="mt-1.5 text-xs tc-muted">
                      {q.answer_idx >= 0 ? `Unofficial key: ${'ABCD'[q.answer_idx]}. ${q.explanation || ''}` : 'No key recorded yet.'}
                    </div>
                  )}
                </div>
              ))}
              {related.mains.map(q => (
                <div key={q.id} className="p-3.5 rounded-xl border tc-border tc-surface-alt text-xs sm:text-sm space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-bold">{q.paper} · {q.year_label}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-semibold tc-soft">{q.marks} marks</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setEvalModalQ(q.question); setEvalOutline(''); setEvalRes(null); setEvalErr(''); }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#c96a08] hover:bg-[#9a4a0a] text-white text-[11px] font-bold transition"
                    >
                      <Sparkles className="w-3 h-3" /> Evaluate with AI
                    </button>
                  </div>
                  <div className="font-serif tc-ink leading-relaxed">{q.question}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* AI Mains Answer Evaluator Modal */}
      {evalModalQ && (
        <div className="tc-no-print fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" onClick={() => setEvalModalQ('')}>
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto tc-scroll tc-surface rounded-2xl border tc-border shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-3.5 bg-[#0b2545] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-300" /> AI Mains Answer Evaluator
              </div>
              <button type="button" onClick={() => setEvalModalQ('')} className="p-1 rounded hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-3.5">
              <div className="p-3 rounded-xl tc-surface-alt border tc-border font-serif text-sm tc-ink leading-relaxed">
                {evalModalQ}
              </div>
              <textarea
                rows={6}
                value={evalOutline}
                onChange={e => setEvalOutline(e.target.value)}
                placeholder="Write your answer or structured outline (Intro → Dimensions + Articles/Data → Way Forward)…"
                className="w-full p-3 rounded-xl border tc-border tc-surface-alt tc-ink text-xs sm:text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] tc-muted">
                  {evalOutline.trim() ? evalOutline.trim().split(/\s+/).length : 0} words
                </span>
                <button
                  type="button"
                  disabled={evalBusy}
                  onClick={runMainsEvaluator}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#c96a08] hover:bg-[#9a4a0a] text-white text-xs font-bold disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" /> {evalBusy ? 'Evaluating…' : 'Evaluate Outline & Score'}
                </button>
              </div>
              {evalErr && <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">{evalErr}</div>}
              {evalRes && (
                <div className="p-4 rounded-xl border border-[#0b2545]/25 dark:border-blue-800 tc-surface-alt space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#0b2545] dark:text-amber-300">
                    <span>Evaluation Result</span>
                    <span className="tc-muted normal-case font-medium">{evalRes.provider}</span>
                  </div>
                  <div
                    className="tc-prose text-xs sm:text-sm leading-relaxed overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: marked.parse(evalRes.text) as string }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Previous / Next Chapter Pagination */}
      <div className="tc-no-print grid sm:grid-cols-2 gap-3">
        {prev ? (
          <button
            type="button"
            onClick={() => onSelectChapter(prev.id)}
            className="p-4 rounded-xl tc-surface border tc-border hover:border-[#0b2545] text-left transition group"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider tc-muted inline-flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Previous Chapter
            </div>
            <div className="font-serif font-bold text-sm tc-ink group-hover:text-[#0b2545] mt-1">{prev.title}</div>
          </button>
        ) : <div />}
        {next ? (
          <button
            type="button"
            onClick={() => onSelectChapter(next.id)}
            className="p-4 rounded-xl tc-surface border tc-border hover:border-[#0b2545] text-right transition group"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider tc-muted inline-flex items-center gap-1 justify-end w-full">
              Next Chapter <ArrowRight className="w-3 h-3" />
            </div>
            <div className="font-serif font-bold text-sm tc-ink group-hover:text-[#0b2545] mt-1">{next.title}</div>
          </button>
        ) : <div />}
      </div>
    </div>
  );
}
