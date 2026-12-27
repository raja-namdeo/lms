import React, { useState } from 'react';
import { ExternalLink, PlayCircle } from 'lucide-react';

interface CuratedVideo {
  id: string;
  ytId: string;
  title: string;
  source: string;
  paper: 'GS 1' | 'GS 2' | 'GS 3' | 'General';
  duration: string;
  summary: string;
  takeaways: string[];
}

// Verified standard, public & official non-coaching educational videos ONLY
const CURATED_VIDEOS: CuratedVideo[] = [
  {
    id: 'v-samvidhaan-1',
    ytId: 'Xh0_83k9Ew8',
    title: 'Samvidhaan Ep. 1 — From Cabinet Mission to Objectives Resolution',
    source: 'Sansad TV (Govt. of India)',
    paper: 'GS 2',
    duration: '52 min',
    summary: 'Historical dramatization of the Constituent Assembly’s formation (1946), Nehru’s Objectives Resolution, and early debates on sovereignty and federalism.',
    takeaways: ['Cabinet Mission Plan (1946) composition', 'Objectives Resolution → Preamble backbone', 'Constituent Assembly committee structure']
  },
  {
    id: 'v-samvidhaan-2',
    ytId: '68v1r5sW9qM',
    title: 'Samvidhaan Ep. 2 — Independence: A Divided Legacy',
    source: 'Sansad TV (Govt. of India)',
    paper: 'GS 2',
    duration: '51 min',
    summary: 'Covers Partition’s impact on the Constituent Assembly, redrawing of representation, and the commitment to secular, inclusive citizenship.',
    takeaways: ['Indian Independence Act 1947', 'Reconstitution of Constituent Assembly', 'Foundations of secular citizenship']
  },
  {
    id: 'v-samvidhaan-3',
    ytId: 'Q74v4Xf0xBc',
    title: 'Samvidhaan Ep. 3 — Fundamental Rights & Duties Debate',
    source: 'Sansad TV (Govt. of India)',
    paper: 'GS 2',
    duration: '50 min',
    summary: 'Detailed look at how the Assembly balanced individual liberties (Part III), reasonable restrictions, and Directive Principles (Part IV).',
    takeaways: ['Justiciable FRs vs Non-justiciable DPSPs', 'Debates on Article 21 & due process', 'Role of Dr. B. R. Ambedkar & Drafting Committee']
  },
  {
    id: 'v-samvidhaan-5',
    ytId: 'E6c0k5b8Y1I',
    title: 'Samvidhaan Ep. 5 — Rights of Minorities, Women & Backward Classes',
    source: 'Sansad TV (Govt. of India)',
    paper: 'GS 2',
    duration: '50 min',
    summary: 'Explores Constituent Assembly deliberations on social justice, safeguards for minorities (Art. 29–30), reservation provisions, and gender equality.',
    takeaways: ['Affirmative action & Article 15/16', 'Minority educational rights (Art. 30)', 'Universal adult franchise debates']
  },
  {
    id: 'v-ivc',
    ytId: 'n7ndRwqJYDM',
    title: 'Indus Valley Civilization — Urban Planning, Trade & Decline',
    source: 'CrashCourse World History (Public Ed.)',
    paper: 'GS 1',
    duration: '9 min',
    summary: 'Crisp visual overview of Harappa and Mohenjo-daro grid drainage, standardization of weights, Mesopotamian trade links, and decline hypotheses.',
    takeaways: ['Grid layout, Great Bath & citadel design', 'Undeciphered script & Pashupati seal', 'Climate/river shift vs invasion theories']
  }
];

export function VideosView() {
  const [filter, setFilter] = useState<'All' | 'GS 1' | 'GS 2'>('All');
  const [activeId, setActiveId] = useState(CURATED_VIDEOS[0].id);

  const visible = CURATED_VIDEOS.filter(v => filter === 'All' || v.paper === filter);
  const current = CURATED_VIDEOS.find(v => v.id === activeId) || visible[0] || CURATED_VIDEOS[0];

  return (
    <div className="space-y-5 pb-12">
      <div className="tc-surface rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-xl sm:text-2xl font-bold tc-ink flex items-center gap-2">
              <PlayCircle className="w-6 h-6 text-[#c96a08]" />
              Video Lectures
            </h1>
            <p className="text-xs tc-muted mt-0.5">
              Official public broadcasts &amp; standard educational films — no coaching ads or filler.
            </p>
          </div>
          <div className="flex gap-1.5">
            {(['All', 'GS 1', 'GS 2'] as const).map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setFilter(p)}
                className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                  filter === p ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]' : 'tc-surface-alt tc-border tc-soft hover:border-[#0A0A0A]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Active Player */}
        <div className="rounded-2xl overflow-hidden border tc-border tc-surface-alt">
          <div className="relative w-full bg-black" style={{ paddingTop: '56.25%' }}>
            <iframe
              key={current.ytId}
              src={`https://www.youtube-nocookie.com/embed/${current.ytId}?rel=0`}
              title={current.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-0"
            />
          </div>
          <div className="p-4 sm:p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded bg-[#0A0A0A] text-white">{current.paper}</span>
                <span className="text-[#c96a08]">{current.source}</span>
                <span className="tc-muted">· {current.duration}</span>
              </div>
              <a
                href={`https://www.youtube.com/watch?v=${current.ytId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold tc-ink hover:underline"
              >
                Open on YouTube <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <h2 className="font-serif text-lg font-bold tc-ink">{current.title}</h2>
            <p className="text-xs sm:text-sm tc-soft leading-relaxed">{current.summary}</p>
            <div className="pt-2 border-t tc-border">
              <div className="text-[10px] font-extrabold uppercase tracking-wider tc-muted mb-1.5">Key Takeaways</div>
              <ul className="grid sm:grid-cols-3 gap-2 text-xs tc-ink">
                {current.takeaways.map(t => (
                  <li key={t} className="px-2.5 py-1.5 rounded-lg tc-surface border tc-border">• {t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Playlist Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visible.map(v => {
            const active = v.id === current.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveId(v.id)}
                className={`p-3.5 rounded-xl border text-left transition space-y-1.5 ${
                  active ? 'border-[#0A0A0A] dark:border-amber-400 tc-surface ring-1 ring-[#0A0A0A]/20' : 'tc-surface-alt tc-border hover:border-[#0A0A0A]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="px-1.5 py-0.5 rounded bg-[#0A0A0A]/10 dark:bg-white/10 tc-ink">{v.paper}</span>
                  <span className="tc-muted">{v.duration}</span>
                </div>
                <div className="font-serif font-bold text-xs sm:text-sm tc-ink leading-snug">{v.title}</div>
                <div className="text-[10.5px] text-[#c96a08] font-medium">{v.source}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
