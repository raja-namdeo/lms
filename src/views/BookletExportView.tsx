import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckSquare, FileDown, Printer, Sparkles, Square } from 'lucide-react';
import type { Chapter, ChapterMeta, Exam } from '../types';
import { api } from '../services/api';
import { BrandEmblem } from '../components/BrandEmblem';
import { PedagogicalBlock } from '../components/PedagogicalBlocks';
import { chaptersToMarkdown, downloadTextFile } from '../components/MarkdownExporter';

interface Props {
  exam: Exam;
  chapters: ChapterMeta[];
  preselectedChapterId?: string;
}

export function BookletExportView({ exam, chapters, preselectedChapterId }: Props) {
  const subjects = useMemo(() => [...new Set(chapters.map(c => c.subject))], [chapters]);
  const [mode, setMode] = useState<'single' | 'multi' | 'subject'>(preselectedChapterId ? 'single' : 'subject');
  const [subject, setSubject] = useState(subjects[0] || '');
  const [selectedIds, setSelectedIds] = useState<string[]>(preselectedChapterId ? [preselectedChapterId] : []);
  const [bookletTitle, setBookletTitle] = useState('');
  const [loaded, setLoaded] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (preselectedChapterId) {
      setMode('single');
      setSelectedIds([preselectedChapterId]);
    }
  }, [preselectedChapterId]);

  useEffect(() => {
    if (!subjects.includes(subject)) setSubject(subjects[0] || '');
  }, [subjects, subject]);

  const effectiveTitle = bookletTitle.trim() || (
    mode === 'single'
      ? (loaded[0]?.title || 'Chapter Study Booklet')
      : mode === 'subject'
      ? `${subject} — Complete Study Booklet`
      : `${exam.title} — Custom Study Compilation`
  );

  const loadPreview = async () => {
    setLoading(true);
    try {
      const payload =
        mode === 'subject'
          ? { examId: exam.id, subject }
          : { chapterIds: selectedIds.slice(0, 60) };
      const res = await api.fetchBookletChapters(payload);
      setLoaded(res.chapters);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'subject' && subject) loadPreview();
    if (mode === 'single' && selectedIds.length) loadPreview();
  }, [mode, subject]);

  const toggleId = (id: string) =>
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const handlePrintPdf = async () => {
    if (!loaded.length) await loadPreview();
    setTimeout(() => window.print(), 250);
  };

  const handleExportMd = async () => {
    let target = loaded;
    if (!target.length) {
      const res = await api.fetchBookletChapters(
        mode === 'subject' ? { examId: exam.id, subject } : { chapterIds: selectedIds }
      );
      target = res.chapters;
      setLoaded(target);
    }
    const md = chaptersToMarkdown(target, effectiveTitle, exam.title);
    const safeName = effectiveTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50);
    downloadTextFile(`${safeName}.md`, md);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Control Panel (hidden during print!) */}
      <section className="tc-no-print tc-surface rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl font-bold tc-ink flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#c96a08]" />
              Booklet PDF &amp; Markdown Export Engine
            </h1>
            <p className="text-sm tc-muted mt-1">
              Generates a typeset A4 publication with a custom <strong>Toppercompass</strong> cover page, auto-numbered Table of Contents, running headers, page counters, and crisp vector SVG diagrams — zero heavy server dependencies.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b2545] text-white text-xs font-bold hover:bg-[#133256] shadow-sm"
            >
              <Printer className="w-4 h-4" /> Print / Save Booklet PDF
            </button>
            <button
              type="button"
              onClick={handleExportMd}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border tc-border tc-surface text-xs font-bold tc-ink hover:border-[#0b2545]"
            >
              <FileDown className="w-4 h-4 text-[#c96a08]" /> Export Markdown (.md)
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid sm:grid-cols-3 gap-2">
          {([
            ['single', 'Single Chapter', 'Clean standalone revision handout'],
            ['subject', 'Full Subject Booklet', 'All chapters in syllabus order'],
            ['multi', 'Custom Multi-Select', 'Hand-pick specific chapters']
          ] as const).map(([k, title, sub]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={`p-3 rounded-xl border text-left transition ${
                mode === k ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border hover:border-[#0b2545]'
              }`}
            >
              <div className="text-xs font-bold">{title}</div>
              <div className={`text-[11px] mt-0.5 ${mode === k ? 'text-white/75' : 'tc-muted'}`}>{sub}</div>
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wider tc-muted">Custom Booklet Title (Cover Page)</span>
            <input
              value={bookletTitle}
              onChange={e => setBookletTitle(e.target.value)}
              placeholder={effectiveTitle}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border tc-border tc-surface tc-ink"
            />
          </label>

          {mode === 'subject' && (
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider tc-muted">Select Subject</span>
              <select
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border tc-border tc-surface tc-ink"
              >
                {subjects.map(s => (
                  <option key={s} value={s}>
                    {s} ({chapters.filter(c => c.subject === s).length} chapters)
                  </option>
                ))}
              </select>
            </label>
          )}

          {mode === 'single' && (
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider tc-muted">Select Chapter</span>
              <select
                value={selectedIds[0] || ''}
                onChange={e => {
                  const id = e.target.value;
                  setSelectedIds(id ? [id] : []);
                  if (id) api.fetchBookletChapters({ chapterIds: [id] }).then(r => setLoaded(r.chapters));
                }}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border tc-border tc-surface tc-ink"
              >
                {chapters.map(c => (
                  <option key={c.id} value={c.id}>{c.subject} — {c.title}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        {mode === 'multi' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tc-muted">Select chapters ({selectedIds.length} selected)</span>
              <button
                type="button"
                onClick={loadPreview}
                className="px-3 py-1 rounded-lg bg-[#c96a08] text-white text-xs font-bold"
              >
                Build Preview ({selectedIds.length})
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto tc-scroll border tc-border rounded-xl p-2 grid sm:grid-cols-2 gap-1 tc-surface-alt">
              {chapters.map(c => {
                const on = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleId(c.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg text-left text-xs transition ${
                      on ? 'bg-[#0b2545]/10 text-[#0b2545] dark:bg-blue-900/40 dark:text-blue-200 font-semibold' : 'hover:bg-slate-200/50 dark:hover:bg-slate-700/50 tc-soft'
                    }`}
                  >
                    {on ? <CheckSquare className="w-4 h-4 shrink-0 text-[#0b2545]" /> : <Square className="w-4 h-4 shrink-0 tc-muted" />}
                    <span className="truncate">{c.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="text-xs tc-muted flex items-center gap-2 pt-2 border-t tc-border">
          <Sparkles className="w-3.5 h-3.5 text-[#c96a08]" />
          <span>Tip: In the browser print dialog, select <strong>Save as PDF</strong>, Paper Size <strong>A4</strong>, and enable <strong>Background graphics</strong> for the full navy cover page &amp; callouts.</span>
        </div>
      </section>

      {/* Live Booklet Preview & Actual Print Output */}
      {loading ? (
        <div className="py-12 text-center text-sm tc-muted">Compiling typeset booklet from SQLite…</div>
      ) : loaded.length === 0 ? (
        <div className="tc-no-print tc-surface rounded-2xl p-8 text-center text-sm tc-muted">
          Pick chapters above and click <strong>Build Preview</strong>.
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. COVER PAGE */}
          <div className="tc-booklet-cover rounded-2xl overflow-hidden shadow-xl bg-gradient-to-br from-[#0b2545] via-[#10325c] to-[#071930] text-white p-12 sm:p-16 flex flex-col justify-between min-h-[500px] border border-[#1a3f6b]">
            <div className="space-y-8">
              <div className="flex items-center justify-between border-b border-white/20 pb-5">
                <div className="flex items-center gap-3.5">
                  <BrandEmblem size={44} />
                  <div className="leading-tight">
                    <div className="text-lg font-extrabold tracking-[0.14em] uppercase">Toppercompass</div>
                    <div className="text-[10px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
                      Official Study Edition
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/25 text-[10px] font-bold uppercase tracking-widest">
                  {exam.title}
                </span>
              </div>

              <div className="h-1 w-24 rounded-full bg-gradient-to-r from-[#d97706] via-white to-[#138808]" />

              <div className="space-y-4 max-w-2xl">
                <div className="text-xs uppercase tracking-[0.18em] text-amber-300 font-bold">
                  Structured Textbook Booklet
                </div>
                <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-[1.14] tracking-tight">
                  {effectiveTitle}
                </h1>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
                  Compiled in official syllabus order with Key Takeaways, Comparison Tables, Chronology Timelines, Maps &amp; Visual Diagrams, Prelims Pointers, Mains Practice, and Standard References.
                </p>
              </div>
            </div>

            <div className="pt-6 mt-12 border-t border-white/20 grid grid-cols-3 gap-4 text-xs text-white/80">
              <div>
                <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px] mb-0.5">Compiled On</div>
                <div>{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px] mb-0.5">Chapters</div>
                <div>{loaded.length} chapter{loaded.length === 1 ? '' : 's'}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px] mb-0.5">Publisher</div>
                <div>Toppercompass LMS</div>
              </div>
            </div>
          </div>

          {/* 2. AUTO-GENERATED TABLE OF CONTENTS (TEXTBOOK INDEX) */}
          <div className="tc-booklet-toc tc-surface rounded-2xl p-6 sm:p-10 shadow-sm w-full max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#0b2545] pb-4 mb-6">
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#c96a08]">Contents</div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0b2545] dark:text-white mt-0.5">
                  Table of Contents
                </h2>
              </div>
              <BrandEmblem size={32} />
            </div>
            <table className="w-full table-fixed text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#0b2545]/25 text-[10px] uppercase tracking-wider text-[#64748b]">
                  <th className="py-2 pr-2 text-left w-10">Ch.</th>
                  <th className="py-2 text-left">Chapter Title &amp; Unit</th>
                  <th className="py-2 pl-2 text-right w-28">Section</th>
                </tr>
              </thead>
              <tbody className="divide-y tc-border">
                {loaded.map((ch, idx) => (
                  <tr key={ch.id}>
                    <td className="py-2.5 pr-2 font-mono text-xs font-bold text-[#c96a08] align-top">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 align-top break-words">
                      <div className="font-serif font-semibold tc-ink leading-snug break-words">{ch.title}</div>
                      <div className="text-[11px] tc-muted mt-0.5 break-words">
                        {ch.subject}{ch.unit ? ` · ${ch.unit}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 pl-2 text-right text-[11px] tc-muted font-semibold align-top break-words">
                      {ch.era_tag || ch.paper_title}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 3. RENDERED TYPESET CHAPTERS (Handwriting font in preview & PDF) */}
          {loaded.map((ch, idx) => (
            <article
              key={ch.id}
              className="tc-booklet-chapter tc-surface rounded-2xl p-6 sm:p-10 shadow-sm w-full max-w-full overflow-hidden"
              style={{ fontFamily: "'Kalam', 'Segoe Print', cursive" }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#0b2545] pb-3 mb-6">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#c96a08] break-words">
                    Chapter {idx + 1} · {ch.paper_title} · {ch.subject}
                  </div>
                  <h2
                    className="tc-booklet-chapter-title font-bold text-2xl sm:text-3xl tc-ink mt-1 break-words"
                    data-running-title={`${idx + 1}. ${ch.title}`}
                  >
                    {ch.title}
                  </h2>
                </div>
                {ch.era_tag && (
                  <span className="px-2.5 py-1 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase break-words max-w-full">
                    {ch.era_tag}
                  </span>
                )}
              </div>
              {ch.subtitle && <p className="text-sm tc-muted italic mb-6 break-words">{ch.subtitle}</p>}
              {ch.blocks.map(b => (
                <PedagogicalBlock key={b.id} block={b} highlight={false} />
              ))}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
