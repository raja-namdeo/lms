import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, CheckSquare, Columns2, Eye, FileDown, Printer, Sparkles, Square, Type, ZoomIn, ZoomOut
} from 'lucide-react';
import type { AtlasMap, Chapter, ChapterMeta, Exam } from '../types';
import { api } from '../services/api';
import { BrandEmblem } from '../components/BrandEmblem';
import { PedagogicalBlock } from '../components/PedagogicalBlocks';
import { getAutoDiagramsForChapter } from '../components/VisualDiagrams';
import { chaptersToMarkdown, downloadTextFile } from '../components/MarkdownExporter';
import { printBookletElement } from '../components/BookletPrintEngine';

interface Props {
  exam: Exam;
  chapters: ChapterMeta[];
  atlasMaps?: AtlasMap[];
  preselectedChapterId?: string;
}

export function BookletExportView({ exam, chapters, atlasMaps = [], preselectedChapterId }: Props) {
  const subjects = useMemo(() => [...new Set(chapters.map(c => c.subject))], [chapters]);
  const [mode, setMode] = useState<'single' | 'multi' | 'subject'>(preselectedChapterId ? 'single' : 'subject');
  const [subject, setSubject] = useState(subjects[0] || '');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    preselectedChapterId ? [preselectedChapterId] : chapters[0] ? [chapters[0].id] : []
  );
  const [bookletTitle, setBookletTitle] = useState('');
  const [loaded, setLoaded] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(false);

  // Live PDF Previewer Controls (match printed PDF 1:1)
  const [cols, setCols] = useState<1 | 2>(2);
  const [fontStyle, setFontStyle] = useState<'hand' | 'serif'>('hand');
  const [density, setDensity] = useState<'dense' | 'comfortable'>('dense');
  const [paperTone, setPaperTone] = useState<'cream' | 'white'>('cream');
  const [zoom, setZoom] = useState<number>(0.9);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Auto-expand all collapsible <details> inside the live preview so preview matches printed PDF 1:1
  useEffect(() => {
    stageRef.current?.querySelectorAll('details').forEach(d => d.setAttribute('open', 'true'));
  }, [loaded, cols, fontStyle, density]);

  useEffect(() => {
    if (preselectedChapterId) {
      setMode('single');
      setSelectedIds([preselectedChapterId]);
    }
  }, [preselectedChapterId]);

  useEffect(() => {
    if (!subjects.includes(subject)) setSubject(subjects[0] || '');
  }, [subjects, subject]);

  useEffect(() => {
    if (mode === 'single' && !selectedIds.length && chapters[0]) {
      setSelectedIds([chapters[0].id]);
    }
  }, [mode, selectedIds.length, chapters]);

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
    if (mode === 'single' && selectedIds[0]) loadPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, subject, selectedIds[0]]);

  const toggleId = (id: string) =>
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const handlePrintPdf = async () => {
    if (!loaded.length) {
      await loadPreview();
      await new Promise(r => setTimeout(r, 200));
    }
    if (stageRef.current) {
      await printBookletElement(stageRef.current, {
        title: effectiveTitle,
        cols,
        fontStyle,
        density,
        paperHex
      });
    } else {
      window.print();
    }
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

  const paperHex = paperTone === 'cream' ? '#fdfbf6' : '#ffffff';
  const showToc = loaded.length >= 3; // Include dense Contents page only for bigger booklets (3+ chapters)
  const totalPagesEstimate = loaded.length + 2 + (showToc ? 1 : 0);
  const compiledDate = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div
      className="space-y-5 pb-16"
      style={{ '--tc-pdf-paper': paperHex } as React.CSSProperties}
    >
      {/* Control Panel (hidden during print) */}
      <section className="tc-no-print tc-surface rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-xl sm:text-2xl font-bold tc-ink flex items-center gap-2">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-[#c96a08] shrink-0" />
              <span>Booklet PDF Previewer &amp; Export</span>
            </h1>
            <p className="text-xs sm:text-sm tc-muted mt-1 leading-relaxed">
              Live 1:1 A4 book preview — <strong>Front Cover</strong> → <strong>Dense Chapter Pages</strong> (no Page 2 / TOC, chapter details in footer) → <strong>Full-Blue End Cover</strong> with Toppercompass logo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b2545] text-white text-xs font-bold hover:bg-[#133256] shadow-sm transition"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleExportMd}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border tc-border tc-surface text-xs font-bold tc-ink hover:border-[#0b2545] transition"
            >
              <FileDown className="w-4 h-4 text-[#c96a08]" /> Export .md
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {([
            ['single', 'Single Chapter', 'Standalone revision sheet'],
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

        {/* Title & Source Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wider tc-muted">Booklet Title (Front Cover)</span>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold tc-muted">Select chapters ({selectedIds.length} selected)</span>
              <button
                type="button"
                onClick={loadPreview}
                className="px-3 py-1 rounded-lg bg-[#c96a08] text-white text-xs font-bold"
              >
                Update Preview ({selectedIds.length})
              </button>
            </div>
            <div className="max-h-52 overflow-y-auto tc-scroll border tc-border rounded-xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-1 tc-surface-alt">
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

        {/* Interactive Style & Zoom Toolbar for the Live A4 Preview */}
        <div className="pt-3 border-t tc-border flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider tc-muted mr-1">
              <Eye className="w-3.5 h-3.5 text-[#c96a08]" /> Preview:
            </span>
            <button
              type="button"
              onClick={() => setCols(c => (c === 2 ? 1 : 2))}
              className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 transition ${
                cols === 2 ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border tc-ink'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" /> {cols === 2 ? '2 Columns' : '1 Column'}
            </button>
            <button
              type="button"
              onClick={() => setFontStyle(f => (f === 'hand' ? 'serif' : 'hand'))}
              className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 transition ${
                fontStyle === 'hand' ? 'bg-[#0b2545] text-white border-[#0b2545]' : 'tc-surface-alt tc-border tc-ink'
              }`}
            >
              <Type className="w-3.5 h-3.5" /> {fontStyle === 'hand' ? 'Handwriting' : 'Book Serif'}
            </button>
            <button
              type="button"
              onClick={() => setDensity(d => (d === 'dense' ? 'comfortable' : 'dense'))}
              className={`px-2.5 py-1.5 rounded-lg border font-semibold transition ${
                density === 'dense' ? 'bg-[#c96a08] text-white border-[#c96a08]' : 'tc-surface-alt tc-border tc-ink'
              }`}
            >
              {density === 'dense' ? 'Dense Read' : 'Relaxed'}
            </button>
            <button
              type="button"
              onClick={() => setPaperTone(p => (p === 'cream' ? 'white' : 'cream'))}
              className="px-2.5 py-1.5 rounded-lg border tc-border tc-surface-alt tc-ink font-semibold inline-flex items-center gap-1.5"
            >
              <span
                className="w-3 h-3 rounded-full border border-slate-400"
                style={{ backgroundColor: paperHex }}
              />
              {paperTone === 'cream' ? 'Warm Cream' : 'White'}
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom(z => Math.max(0.6, +(z - 0.1).toFixed(1)))}
              className="p-1.5 rounded-lg border tc-border tc-surface-alt hover:border-[#0b2545]"
              aria-label="Zoom out preview"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="w-11 text-center font-mono text-[11px] font-bold tc-ink">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom(z => Math.min(1.2, +(z + 0.1).toFixed(1)))}
              className="p-1.5 rounded-lg border tc-border tc-surface-alt hover:border-[#0b2545]"
              aria-label="Zoom in preview"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="text-[11px] tc-muted flex items-start gap-2 pt-2 border-t tc-border">
          <Sparkles className="w-3.5 h-3.5 text-[#c96a08] shrink-0 mt-0.5" />
          <span>
            Print dialog tip: choose <strong>Save as PDF</strong>, Paper <strong>A4</strong>, Margins <strong>None</strong> (or Default), and turn ON <strong>Background graphics</strong> so the full-blue covers and warm cream page background print edge-to-edge.
          </span>
        </div>
      </section>

      {/* REAL ON-SITE A4 PDF PREVIEWER DESK (1:1 with downloaded PDF) */}
      {loading ? (
        <div className="py-16 text-center text-sm tc-muted">Compiling A4 book preview from SQLite…</div>
      ) : loaded.length === 0 ? (
        <div className="tc-no-print tc-surface rounded-2xl p-8 text-center text-sm tc-muted">
          Select chapters above and click <strong>Update Preview</strong>.
        </div>
      ) : (
        <div className="tc-pdf-desk">
          <div
            className="tc-pdf-zoom-layer"
            style={{ zoom } as React.CSSProperties}
          >
            <div ref={stageRef} className="tc-pdf-stage">
              {/* SHEET 1: FULL-BLUE FRONT COVER (With Toppercompass Logo) */}
              <div className="tc-pdf-sheet-wrap">
                <div className="tc-pdf-page-label">Page 1 of {totalPagesEstimate}+ · Front Cover (Full A4)</div>
                <div className="tc-booklet-cover bg-gradient-to-br from-[#0b2545] via-[#10325c] to-[#071930] text-white p-10 sm:p-16 flex flex-col justify-between">
                  <div className="space-y-8">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 pb-5">
                      <div className="flex items-center gap-3.5">
                        <BrandEmblem size={46} />
                        <div className="leading-tight">
                          <div className="text-lg font-extrabold tracking-[0.14em] uppercase">Toppercompass</div>
                          <div className="text-[10px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
                            Prepare · Practice · Perform.
                          </div>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-white/10 border border-white/25 text-[10px] font-bold uppercase tracking-widest">
                        {exam.title}
                      </span>
                    </div>

                    <div className="h-1 w-24 rounded-full bg-gradient-to-r from-[#d97706] via-white to-[#138808]" />

                    <div className="space-y-4 max-w-2xl pt-8">
                      <div className="text-xs uppercase tracking-[0.18em] text-amber-300 font-bold">
                        Compact Two-Column Study Book
                      </div>
                      <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-[1.14] tracking-tight break-words">
                        {effectiveTitle}
                      </h1>
                      <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
                        High-density handbook edition with Key Takeaways, Comparison Tables, Chronology Timelines, Maps &amp; Visual Diagrams, Prelims Pointers, and Mains Practice.
                      </p>
                    </div>
                  </div>

                  <div className="pt-6 mt-12 border-t border-white/20 grid grid-cols-3 gap-4 text-xs text-white/80">
                    <div>
                      <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px] mb-0.5">Compiled On</div>
                      <div>{compiledDate}</div>
                    </div>
                    <div className="text-center">
                      <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px] mb-0.5">Chapters</div>
                      <div>{loaded.length} chapter{loaded.length === 1 ? '' : 's'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px] mb-0.5">Edition</div>
                      <div>Toppercompass</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SMART CONTENTS PAGE: Shown automatically ONLY for bigger booklets (3+ chapters) */}
              {showToc && (
                <div className="tc-pdf-sheet-wrap">
                  <div className="tc-pdf-page-label">Page 2 of {totalPagesEstimate}+ · Contents ({loaded.length} Chapters)</div>
                  <article
                    className="tc-booklet-chapter"
                    data-cols={cols}
                    data-font={fontStyle}
                    data-density={density}
                  >
                    <div className="tc-booklet-chapter-frame">
                      <div className="mb-3 pb-2 border-b-2 border-[#0b2545]">
                        <div className="text-[8.5pt] font-extrabold uppercase tracking-[0.18em] text-[#c96a08]">
                          Table of Contents
                        </div>
                        <h2
                          className="tc-booklet-chapter-title font-bold text-xl sm:text-2xl text-[#0b2545] leading-tight mt-0.5"
                          data-running-title={`Contents · ${effectiveTitle}`}
                        >
                          {effectiveTitle}
                        </h2>
                        <div className="h-[2px] w-14 bg-[#d97706] mt-1.5 rounded-full" />
                      </div>
                      <div className="tc-booklet-chapter-body">
                        {loaded.map((ch, idx) => (
                          <div
                            key={ch.id}
                            className="break-inside-avoid flex items-start justify-between gap-2 py-1 border-b border-dashed border-slate-300 text-[8.5pt] leading-snug"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-[#c96a08] mr-1.5">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="font-bold text-[#0b2545] break-words">{ch.title}</span>
                              {ch.unit && (
                                <span className="block text-[7pt] text-[#526075] pl-5 break-words">{ch.unit}</span>
                              )}
                            </div>
                            <span className="text-[7pt] font-semibold text-[#526075] shrink-0">
                              p.{idx + 3}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="tc-booklet-footer">
                        <span className="truncate">Contents · {loaded.length} Chapters</span>
                        <span className="font-bold text-[#0b2545] shrink-0">Page 2 of {totalPagesEstimate}</span>
                      </div>
                    </div>
                  </article>
                </div>
              )}

              {/* CONTENT SHEETS: Dense Two-Column Book Chapters */}
              {loaded.map((ch, idx) => {
                const pageNo = idx + 2 + (showToc ? 1 : 0);
                const footerText = `Ch. ${idx + 1}: ${ch.title} · ${ch.subject}`;
                return (
                  <div key={ch.id} className="tc-pdf-sheet-wrap">
                    <div className="tc-pdf-page-label">
                      Page {pageNo} · Chapter {idx + 1} ({cols === 2 ? '2-Column Dense' : '1-Column'})
                    </div>
                    <article
                      className="tc-booklet-chapter"
                      data-cols={cols}
                      data-font={fontStyle}
                      data-density={density}
                    >
                      <div className="tc-booklet-chapter-frame">
                        {/* Decorative Book Chapter Header */}
                        <div className="mb-3 pb-2 border-b-2 border-[#0b2545]">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-[8.5pt] font-extrabold uppercase tracking-[0.16em] text-[#c96a08] break-words">
                                Chapter {idx + 1} · {ch.paper_title} · {ch.subject}
                              </div>
                              <h2
                                className="tc-booklet-chapter-title font-bold text-xl sm:text-2xl text-[#0b2545] leading-tight mt-0.5 break-words"
                                data-running-title={footerText}
                              >
                                {ch.title}
                              </h2>
                            </div>
                            {ch.era_tag && (
                              <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[8pt] font-bold uppercase break-words max-w-full">
                                {ch.era_tag}
                              </span>
                            )}
                          </div>
                          <div className="h-[2px] w-14 bg-[#d97706] mt-1.5 rounded-full" />
                          {ch.subtitle && (
                            <p className="text-[8.5pt] text-[#526075] italic mt-1.5 break-words leading-snug">
                              {ch.subtitle}
                            </p>
                          )}
                        </div>

                        {/* Dense Two-Column Chapter Body (Micro notes & Active recall auto-expanded) */}
                        <div className="tc-booklet-chapter-body">
                          {ch.blocks.map(b => (
                            <PedagogicalBlock key={b.id} block={b} highlight={false} expandDetails={true} />
                          ))}
                          {getAutoDiagramsForChapter(ch, atlasMaps)}
                        </div>

                        {/* Visible In-Sheet Book Footer (No Toppercompass here!) */}
                        <div className="tc-booklet-footer">
                          <span className="truncate">{footerText}</span>
                          <span className="font-bold text-[#0b2545] shrink-0">
                            Page {pageNo} of {totalPagesEstimate}
                          </span>
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}

              {/* LAST SHEET: FULL-BLUE END / BACK COVER (With Toppercompass Logo) */}
              <div className="tc-pdf-sheet-wrap">
                <div className="tc-pdf-page-label">Final Page · End Cover (Full A4)</div>
                <div className="tc-booklet-endcover bg-gradient-to-br from-[#071930] via-[#10325c] to-[#0b2545] text-white p-10 sm:p-16 flex flex-col items-center justify-center text-center">
                  <BrandEmblem size={72} />
                  <div className="h-1 w-24 rounded-full bg-gradient-to-r from-[#d97706] via-white to-[#138808] my-6" />
                  <div className="text-2xl sm:text-4xl font-extrabold tracking-[0.16em] uppercase">Toppercompass</div>
                  <div className="text-xs uppercase tracking-[0.22em] text-amber-300 font-semibold mt-2">
                    Prepare · Practice · Perform.
                  </div>
                  <p className="text-sm text-white/80 max-w-md mt-6 leading-relaxed">
                    Structured {exam.title} Handbook · {loaded.length} chapter{loaded.length === 1 ? '' : 's'} compiled on {compiledDate}.
                  </p>
                  <div className="mt-10 pt-5 border-t border-white/20 text-[11px] text-white/65 tracking-[0.18em] uppercase">
                    Keep Revising · Stay Consistent · Crack the Exam
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
