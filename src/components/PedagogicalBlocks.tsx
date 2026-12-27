import React, { useMemo, useState } from 'react';
import { marked } from 'marked';
import {
  BookOpen, CheckCircle2, Clock, Compass, ExternalLink, FileQuestion,
  ImageOff, Lightbulb, ListChecks, MapPin, PenTool, PlayCircle, Sparkles, Table as TableIcon
} from 'lucide-react';
import type { ContentBlock } from '../types';
import { autoHyperlinkHtml, extractYouTubeId } from '../utils/autoHyperlink';

const parseJsonSafe = <T,>(raw: string, fallback: T): T => {
  if (typeof raw !== 'string') return (raw as unknown as T) ?? fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
};

const highlightFacts = (html: string) =>
  html
    .split(/(<svg[\s\S]*?<\/svg>)/)
    .map((chunk, i) =>
      i % 2
        ? chunk
        : chunk.replace(/>([^<]+)</g, (_m, text) =>
            '>' +
            text.replace(
              /\b(Article \d+[A-Z]?|Art\. ?\d+[A-Z]?|\d+(?:st|nd|rd|th) Amendment|(?:18|19|20)\d\d|\d+(?:\.\d+)?%)\b/g,
              '<mark>$1</mark>'
            ) +
            '<'
          )
    )
    .join('');

export function MarkdownProse({ text, expandDetails = false }: { text: string; highlight?: boolean; expandDetails?: boolean }) {
  const html = useMemo(() => {
    let out = marked.parse(String(text || '')) as string;
    out = out
      .replace(/<table>/g, '<div class="table-responsive"><table>')
      .replace(/<\/table>/g, '</table></div>')
      .replace(/<p><strong>(In short|संक्षेप में):<\/strong>([\s\S]*?)<\/p>/i, '<blockquote><p><strong>$1:</strong>$2</p></blockquote>');
    if (expandDetails) {
      out = out.replace(/<details\b(?![^>]*\bopen\b)/gi, '<details open="true"');
    }
    return autoHyperlinkHtml(out);
  }, [text, expandDetails]);
  return <div className="tc-prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function YouTubeVideoBlock({ block }: { block: ContentBlock }) {
  const rawUrl = block.meta?.url || block.meta?.videoId || block.body || '';
  const vid = extractYouTubeId(rawUrl);
  const watchUrl = vid ? `https://www.youtube.com/watch?v=${vid}` : /^https?:\/\//.test(rawUrl) ? rawUrl : '';

  return (
    <figure className="tc-ped-card tc-ped-span tc-avoid-break my-6 rounded-xl border tc-border tc-surface overflow-hidden shadow-sm">
      <div className="px-4 py-2.5 border-b tc-border tc-surface-alt flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-red-700 dark:text-red-400">
          <PlayCircle className="w-4 h-4" />
          <span>{block.title || 'Course Video Lecture'}</span>
        </span>
        {watchUrl && (
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tc-no-print inline-flex items-center gap-1 text-[11px] font-semibold text-[#0b2545] dark:text-amber-300 hover:underline"
          >
            Watch on YouTube <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
      {vid ? (
        <div className="tc-no-print relative w-full bg-black" style={{ paddingTop: '56.25%' }}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${vid}?rel=0`}
            title={block.title || 'YouTube lecture'}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
          />
        </div>
      ) : (
        <div className="p-6 text-center tc-surface-alt text-xs tc-muted">
          Add a valid YouTube URL or 11-character Video ID in chapter edit mode to embed this lecture.
        </div>
      )}
      {block.body && block.body !== rawUrl && (
        <figcaption className="px-4 py-2.5 border-t tc-border tc-surface-alt text-xs tc-soft leading-relaxed">
          {block.body}
        </figcaption>
      )}
      {vid && (
        <div className="tc-print-only px-4 py-2 border-t tc-border text-[8pt] text-slate-600">
          Video Lecture: https://www.youtube.com/watch?v={vid}
        </div>
      )}
    </figure>
  );
}

/* ============================================================
   WIKIMEDIA COMMONS IMAGE PLATE (With graceful offline fallback)
   ============================================================ */
export function WikimediaPlate({ block }: { block: ContentBlock }) {
  const [failed, setFailed] = useState(false);
  const src = block.meta?.src || '';
  const credit = block.meta?.credit || 'Wikimedia Commons';
  const sourceUrl = block.meta?.sourceUrl || '';
  const plate = block.meta?.plate || 'Plate';

  return (
    <figure className="tc-ped-card tc-avoid-break my-6 overflow-hidden rounded-xl border tc-border tc-surface shadow-sm">
      {!failed && src ? (
        <div className="bg-[#f4f2ec] dark:bg-[#0f172a] flex items-center justify-center overflow-hidden">
          <img
            src={src}
            alt={block.title || 'Historical reference plate'}
            loading="lazy"
            onError={() => setFailed(true)}
            className="w-full max-h-[420px] object-contain"
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 py-10 px-6 bg-gradient-to-br from-[#0b2545]/5 to-[#d97706]/10 text-center">
          <ImageOff className="w-8 h-8 text-[#0b2545]/50 dark:text-slate-400" />
          <div className="font-serif font-semibold text-sm tc-ink">{block.title}</div>
          <p className="text-xs tc-muted max-w-md">
            Offline / preview mode — connect to internet to load the full Wikimedia Commons plate directly, or open source link below.
          </p>
        </div>
      )}
      <figcaption className="px-4 py-3 border-t tc-border tc-surface-alt">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0b2545] dark:text-amber-400">
            <Sparkles className="w-3 h-3" /> {plate}: {block.title}
          </span>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="tc-no-print inline-flex items-center gap-1 text-[11px] font-medium text-[#0b2545] dark:text-blue-300 hover:underline"
            >
              Wikimedia Commons <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        <p className="text-xs tc-soft leading-relaxed">{block.body}</p>
        <div className="text-[11px] tc-muted mt-1">{credit}</div>
      </figcaption>
    </figure>
  );
}

/* ============================================================
   INTERACTIVE SVG MAP (Prints crisp high-DPI vector in PDF!)
   ============================================================ */
const ANCIENT_SITES = [
  { name: 'Mehrgarh', x: 112, y: 158, era: 'Neolithic', note: 'c. 7000 BCE · Earliest wheat, barley & cotton farming village' },
  { name: 'Burzahom', x: 205, y: 72, era: 'Neolithic', note: 'Pit dwellings & dog burials with human masters (Kashmir)' },
  { name: 'Harappa', x: 175, y: 132, era: 'IVC', note: 'Ravi river · 6 granaries, red sandstone torso, R-37 burials' },
  { name: 'Mohenjo-daro', x: 132, y: 196, era: 'IVC', note: 'Indus · Great Bath, Dancing Girl, Priest-King, Pashupati seal' },
  { name: 'Kalibangan', x: 185, y: 158, era: 'IVC', note: 'Ghaggar · Earliest ploughed field & 7 fire altars' },
  { name: 'Rakhigarhi', x: 215, y: 152, era: 'IVC', note: 'Largest Harappan site in India (Haryana)' },
  { name: 'Dholavira', x: 128, y: 232, era: 'IVC', note: 'UNESCO 2021 · 3-tier city & rainwater reservoirs (Kachchh)' },
  { name: 'Lothal', x: 162, y: 252, era: 'IVC', note: 'Brick tidal dockyard, bead factory & rice husk (Gujarat)' },
  { name: 'Bhimbetka', x: 235, y: 245, era: 'Prehistoric', note: 'UNESCO 2003 · Peak Mesolithic rock shelter paintings (MP)' },
  { name: 'Chirand', x: 342, y: 198, era: 'Neolithic', note: 'Bihar · Abundant bone tools & early rice' },
  { name: 'Sanchi', x: 238, y: 233, era: 'Mauryan', note: 'Great Stupa built by Ashoka; 4 sculpted toranas' },
  { name: 'Sarnath', x: 308, y: 196, era: 'Mauryan', note: 'First Sermon of Buddha & Lion Capital (National Emblem)' },
  { name: 'Daimabad', x: 198, y: 292, era: 'Chalcolithic', note: 'Jorwe culture · Famous bronze chariot, rhino & elephant' },
  { name: 'Koldihwa', x: 292, y: 208, era: 'Neolithic', note: 'Vindhyas / Belan valley · Early rice cultivation' },
  { name: 'Ajanta & Ellora', x: 205, y: 278, era: 'Classical', note: 'UNESCO · Padmapani murals (Ajanta) & Kailasanatha (Ellora)' },
  { name: 'Daojali Hading', x: 432, y: 185, era: 'Neolithic', note: 'Assam · Jadeite stone tools & cord-impressed pottery' },
  { name: 'Pallavaram', x: 266, y: 392, era: 'Prehistoric', note: '1863 · First Palaeolithic hand-axe discovered in India' },
  { name: 'Arikamedu', x: 264, y: 408, era: 'Trade', note: 'Puducherry · Indo-Roman port, Rouletted Ware & amphorae' }
];

const ERA_COLORS: Record<string, string> = {
  Prehistoric: '#c96a08',
  Neolithic: '#15803d',
  Chalcolithic: '#9333ea',
  IVC: '#0b2545',
  Mauryan: '#b91c1c',
  Classical: '#0369a1',
  Trade: '#a16207'
};

export function InteractiveIndiaMap({ block }: { block: ContentBlock }) {
  const [selected, setSelected] = useState(ANCIENT_SITES[8]); // Bhimbetka default
  const [eraFilter, setEraFilter] = useState<string>('All');
  const eras = ['All', 'Prehistoric', 'Neolithic', 'Chalcolithic', 'IVC', 'Mauryan', 'Classical'];

  const visible = ANCIENT_SITES.filter(s => eraFilter === 'All' || s.era === eraFilter);

  return (
    <div className="tc-ped-card tc-ped-span tc-avoid-break my-6 rounded-xl border tc-border tc-surface overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b tc-border tc-surface-alt">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#c96a08]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#0b2545] dark:text-amber-400">
            {block.title || 'Interactive Archaeological Map of India'}
          </span>
        </div>
        <div className="tc-no-print flex flex-wrap gap-1">
          {eras.map(e => (
            <button
              key={e}
              type="button"
              onClick={() => setEraFilter(e)}
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border transition ${
                eraFilter === e
                  ? 'bg-[#0b2545] text-white border-[#0b2545]'
                  : 'tc-surface tc-muted tc-border hover:border-[#0b2545]'
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-[1.25fr_0.9fr] gap-0">
        <div className="p-3 bg-[#edf5fa] dark:bg-[#102033] flex items-center justify-center">
          <svg
            viewBox="0 0 500 470"
            className="w-full max-w-[440px] h-auto"
            role="img"
            aria-label="Schematic map of ancient Indian archaeological sites"
          >
            {/* Subtle grid */}
            <defs>
              <pattern id="tc-map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#c7dce8" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="500" height="470" fill="url(#tc-map-grid)" rx="8" />
            {/* Stylized Indian subcontinent silhouette */}
            <path
              d="M175 42 L228 48 L248 82 L268 118 L312 142 L378 168 L412 162 L448 156 L460 176 L444 205 L420 202 L392 222 L382 248 L362 248 L345 268 L318 312 L292 346 L278 395 L258 438 L242 442 L226 420 L205 365 L182 315 L155 282 L120 264 L106 238 L128 228 L108 195 L98 156 L128 112 L152 68 Z"
              fill="#f3ecd4"
              stroke="#8c7b56"
              strokeWidth="1.6"
            />
            {/* Major river schematics */}
            <path d="M180 90 Q150 140 128 205" fill="none" stroke="#4f8fc0" strokeWidth="1.6" strokeDasharray="3 2" opacity="0.8" />
            <path d="M235 125 Q290 170 368 208" fill="none" stroke="#4f8fc0" strokeWidth="1.8" opacity="0.85" />
            <text x="115" y="128" fontSize="9" fill="#2c5f87" fontStyle="italic">Indus</text>
            <text x="315" y="176" fontSize="9" fill="#2c5f87" fontStyle="italic">Ganga</text>
            <text x="200" y="458" fontSize="8.5" fill="#475569" textAnchor="middle">Schematic study outline · Not a political map</text>

            {/* Plotted sites */}
            {visible.map(s => {
              const active = selected?.name === s.name;
              const color = ERA_COLORS[s.era] || '#0b2545';
              return (
                <g
                  key={s.name}
                  className="cursor-pointer"
                  onClick={() => setSelected(s)}
                >
                  {active && <circle cx={s.x} cy={s.y} r="11" fill={color} opacity="0.2" />}
                  <circle
                    cx={s.x}
                    cy={s.y}
                    r={active ? 6 : 4.2}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={s.x + 7}
                    y={s.y + 3}
                    fontSize={active ? '10.5' : '8.8'}
                    fontWeight={active ? '700' : '600'}
                    fill="#102030"
                    stroke="#f3ecd4"
                    strokeWidth="2.4"
                    paintOrder="stroke"
                  >
                    {s.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="p-4 border-t md:border-t-0 md:border-l tc-border flex flex-col justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider tc-muted mb-1">Selected Site</div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ background: ERA_COLORS[selected?.era || 'IVC'] }}
              />
              <h4 className="font-serif font-bold text-lg tc-ink">{selected?.name}</h4>
              <span className="ml-auto px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#0b2545]/10 text-[#0b2545] dark:bg-blue-900/40 dark:text-blue-200">
                {selected?.era}
              </span>
            </div>
            <p className="text-sm tc-soft leading-relaxed">{selected?.note}</p>
            <p className="text-xs tc-muted mt-3">{block.body}</p>
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider tc-muted mb-2">Legend</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] tc-soft">
              {Object.entries(ERA_COLORS).slice(0, 6).map(([k, col]) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <i className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: col }} /> {k}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   TEMPLE ARCHITECTURE VECTOR DIAGRAM (Nagara vs Dravida)
   ============================================================ */
export function TempleArchitectureDiagram() {
  return (
    <figure className="tc-ped-card tc-avoid-break my-6 rounded-xl border tc-border tc-surface overflow-hidden shadow-sm">
      <div className="px-4 py-2.5 border-b tc-border tc-surface-alt text-xs font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-amber-400">
        Visual Diagram: Nagara (North) vs Dravida (South) Temple Architecture
      </div>
      <div className="p-4 bg-[#f4f2ec] dark:bg-[#1d212b] overflow-x-auto">
        <svg viewBox="0 0 760 270" className="w-full h-auto" role="img" aria-label="Nagara vs Dravida temple architecture diagram">
          {/* NAGARA */}
          <text x="180" y="24" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0b2545">NAGARA STYLE (North India)</text>
          {/* Jagati platform */}
          <rect x="30" y="218" width="300" height="22" fill="#e5dcc5" stroke="#5c4d32" strokeWidth="1.2" />
          <text x="180" y="233" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#3a2f1d">Jagati (Raised Stone Platform · No Boundary Wall)</text>
          {/* Mandapa */}
          <rect x="65" y="165" width="95" height="53" fill="#f3ebd3" stroke="#5c4d32" strokeWidth="1.2" />
          <polygon points="58,165 112.5,126 167,165" fill="#d9c396" stroke="#5c4d32" strokeWidth="1.2" />
          <text x="112" y="196" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#3a2f1d">Mandapa</text>
          {/* Garbhagriha */}
          <rect x="160" y="155" width="110" height="63" fill="#efe2bf" stroke="#5c4d32" strokeWidth="1.2" />
          <rect x="195" y="176" width="40" height="42" fill="#0b2545" fillOpacity="0.16" stroke="#0b2545" strokeWidth="1" />
          <text x="215" y="198" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0b2545">Garbha-</text>
          <text x="215" y="209" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0b2545">griha</text>
          {/* Curvilinear Shikhara */}
          <path d="M160 155 Q172 82 200 62 L230 62 Q258 82 270 155 Z" fill="#d97706" fillOpacity="0.28" stroke="#9a4a0a" strokeWidth="1.4" />
          {/* Amalaka + Kalasha */}
          <ellipse cx="215" cy="57" rx="18" ry="6" fill="#d97706" stroke="#9a4a0a" strokeWidth="1.1" />
          <path d="M215 39 L221 51 L209 51 Z" fill="#b45309" />
          <line x1="234" y1="57" x2="292" y2="57" stroke="#475569" strokeWidth="0.9" />
          <text x="296" y="60" fontSize="9" fontWeight="600" fill="#1e293b">Amalaka &amp; Kalasha</text>
          <line x1="252" y1="104" x2="292" y2="104" stroke="#475569" strokeWidth="0.9" />
          <text x="296" y="107" fontSize="9" fontWeight="600" fill="#1e293b">Curvilinear Shikhara</text>

          {/* Divider */}
          <line x1="385" y1="18" x2="385" y2="246" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

          {/* DRAVIDA */}
          <text x="572" y="24" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0b2545">DRAVIDA STYLE (South India)</text>
          {/* Compound wall */}
          <rect x="405" y="196" width="335" height="44" fill="none" stroke="#5c4d32" strokeWidth="1.6" />
          <text x="572" y="253" textAnchor="middle" fontSize="9" fill="#475569">Enclosed Prakara (Compound Wall) · Mandatory Water Tank</text>
          {/* Gopuram */}
          <polygon points="415,240 426,120 456,120 467,240" fill="#0b2545" fillOpacity="0.22" stroke="#0b2545" strokeWidth="1.3" />
          <text x="441" y="182" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0b2545" transform="rotate(-90 441 182)">GOPURAM</text>
          {/* Tank */}
          <rect x="478" y="220" width="54" height="16" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" />
          <text x="505" y="231" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#0369a1">Tank</text>
          {/* Mandapa */}
          <rect x="540" y="186" width="60" height="54" fill="#f3ebd3" stroke="#5c4d32" strokeWidth="1.1" />
          <text x="570" y="216" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#3a2f1d">Mandapa</text>
          {/* Garbhagriha + Stepped Vimana */}
          <rect x="600" y="176" width="95" height="64" fill="#efe2bf" stroke="#5c4d32" strokeWidth="1.2" />
          <text x="647" y="212" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0b2545">Garbhagriha</text>
          {/* Stepped tiers */}
          <rect x="606" y="152" width="83" height="24" fill="#d97706" fillOpacity="0.25" stroke="#9a4a0a" strokeWidth="1.1" />
          <rect x="615" y="128" width="65" height="24" fill="#d97706" fillOpacity="0.25" stroke="#9a4a0a" strokeWidth="1.1" />
          <rect x="625" y="106" width="45" height="22" fill="#d97706" fillOpacity="0.25" stroke="#9a4a0a" strokeWidth="1.1" />
          <ellipse cx="647.5" cy="96" rx="16" ry="10" fill="#0b2545" fillOpacity="0.28" stroke="#0b2545" strokeWidth="1.1" />
          <text x="647.5" y="79" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#1e293b">Shikhara (Dome)</text>
          <text x="702" y="142" fontSize="8.5" fontWeight="600" fill="#9a4a0a">Stepped</text>
          <text x="702" y="152" fontSize="8.5" fontWeight="600" fill="#9a4a0a">Vimana</text>
        </svg>
      </div>
      <figcaption className="px-4 py-2 border-t tc-border tc-surface-alt text-[11px] tc-muted text-center">
        Schematic diagram for Mains GS 1 answer writing — Nagara (curvilinear shikhara, amalaka) vs Dravida (stepped vimana, towering gopuram, prakara).
      </figcaption>
    </figure>
  );
}

/* ============================================================
   PEDAGOGICAL BLOCK DISPATCHER
   ============================================================ */
export function PedagogicalBlock({
  block,
  highlight,
  expandDetails = false,
  onEvaluateMains
}: {
  block: ContentBlock;
  highlight?: boolean;
  expandDetails?: boolean;
  onEvaluateMains?: (question: string) => void;
}) {
  switch (block.block_type) {
    case 'takeaways': {
      const items = parseJsonSafe<string[]>(block.body, []);
      return (
        <div className="tc-ped-card tc-avoid-break my-5 rounded-xl border-l-4 border-[#d97706] bg-[#fff8ec] dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#9a4a0a] dark:text-amber-400 mb-2.5">
            <Lightbulb className="w-4 h-4" />
            <span>{block.title || 'Key Takeaways & Quick Revision'}</span>
          </div>
          <ul className="space-y-2 text-sm text-[#3b290f] dark:text-amber-100/90 leading-relaxed pl-4 list-disc">
            {items.map((it, idx) => <li key={idx}>{it}</li>)}
          </ul>
        </div>
      );
    }

    case 'comparison': {
      const data = parseJsonSafe<{ headers: string[]; rows: string[][] }>(block.body, { headers: [], rows: [] });
      return (
        <div className="tc-ped-card tc-ped-span tc-avoid-break my-6">
          {block.title && (
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-blue-300 mb-2">
              <TableIcon className="w-4 h-4 text-[#c96a08]" />
              <span>{block.title}</span>
            </div>
          )}
          <div className="overflow-x-auto rounded-xl border tc-border shadow-sm">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#0b2545] text-white">
                  {data.headers.map((h, idx) => (
                    <th key={idx} className="px-3.5 py-2.5 text-left font-semibold text-xs uppercase tracking-wide border border-[#1a3f6b]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, ri) => (
                  <tr key={ri} className={ri % 2 ? 'tc-surface-alt' : 'tc-surface'}>
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`px-3.5 py-2.5 border tc-border align-top leading-relaxed ${
                          ci === 0 ? 'font-semibold tc-ink' : 'tc-soft'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    case 'timeline': {
      const events = parseJsonSafe<Array<{ year: string; title: string; detail: string }>>(block.body, []);
      return (
        <div className="tc-ped-card tc-avoid-break my-6 rounded-xl border tc-border tc-surface p-4 sm:p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-blue-300 mb-4">
            <Clock className="w-4 h-4 text-[#c96a08]" />
            <span>{block.title || 'Chronology Timeline'}</span>
          </div>
          <ol className="relative border-l-2 border-[#0b2545]/25 dark:border-blue-400/30 ml-3 space-y-4">
            {events.map((ev, idx) => (
              <li key={idx} className="pl-5 relative">
                <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-[#c96a08] border-2 border-white dark:border-[#121b2c]" />
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="inline-block px-2 py-0.5 rounded bg-[#0b2545] text-white text-[11px] font-bold tracking-wide">
                    {ev.year}
                  </span>
                  <span className="font-serif font-bold text-sm tc-ink">{ev.title}</span>
                </div>
                <p className="text-xs sm:text-sm tc-soft mt-1 leading-relaxed">{ev.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      );
    }

    case 'prelims': {
      const items = parseJsonSafe<string[]>(block.body, []);
      return (
        <div className="tc-ped-card tc-avoid-break my-5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 mb-2.5">
            <ListChecks className="w-4 h-4" />
            <span>{block.title || 'Prelims PYQ Pointers'}</span>
          </div>
          <ul className="space-y-2 text-sm text-emerald-950 dark:text-emerald-100/90 leading-relaxed">
            {items.map((it, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{it}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    }

    case 'mains': {
      const items = parseJsonSafe<string[]>(block.body, []);
      return (
        <div className="tc-ped-card tc-avoid-break my-5 rounded-xl border border-[#0b2545]/25 dark:border-blue-700/60 bg-[#eef2f7] dark:bg-blue-950/25 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-blue-300 mb-2.5">
            <PenTool className="w-4 h-4 text-[#c96a08]" />
            <span>{block.title || 'Mains Practice Questions'}</span>
          </div>
          <div className="space-y-3">
            {items.map((q, idx) => (
              <div key={idx} className="p-3 rounded-lg tc-surface border tc-border text-sm font-serif tc-ink leading-relaxed flex flex-col gap-2">
                <div>
                  <span className="inline-block mr-2 px-1.5 py-0.5 rounded bg-[#0b2545] text-white font-sans text-[10px] font-bold">Q{idx + 1}</span>
                  {q}
                </div>
                {onEvaluateMains && (
                  <div className="tc-no-print flex justify-end">
                    <button
                      type="button"
                      onClick={() => onEvaluateMains(q)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#c96a08] hover:bg-[#9a4a0a] text-white font-sans text-[11px] font-bold transition"
                    >
                      <Sparkles className="w-3 h-3" /> Practice &amp; AI Evaluate
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'glossary': {
      const items = parseJsonSafe<Array<{ term: string; def: string }>>(block.body, []);
      return (
        <div className="tc-ped-card tc-avoid-break my-6 rounded-xl border tc-border tc-surface-alt p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-blue-300 mb-3">
            <BookOpen className="w-4 h-4 text-[#c96a08]" />
            <span>{block.title || 'Glossary & Key Terminology'}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {items.map((g, idx) => (
              <div key={idx} className="p-3 rounded-lg tc-surface border tc-border">
                <div className="font-serif font-bold text-sm text-[#0b2545] dark:text-amber-300">{g.term}</div>
                <div className="text-xs tc-soft mt-1 leading-relaxed">{g.def}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'image':
      return <WikimediaPlate block={block} />;

    case 'video':
      return <YouTubeVideoBlock block={block} />;

    case 'map':
      return <InteractiveIndiaMap block={block} />;

    case 'markdown':
    default:
      return (
        <div className="my-4">
          <MarkdownProse text={block.body} highlight={highlight} expandDetails={expandDetails} />
        </div>
      );
  }
}

export function blockIcon(type: ContentBlock['block_type']) {
  switch (type) {
    case 'takeaways': return Lightbulb;
    case 'comparison': return TableIcon;
    case 'timeline': return Clock;
    case 'prelims': return ListChecks;
    case 'mains': return FileQuestion;
    case 'glossary': return BookOpen;
    case 'image': return Compass;
    case 'video': return PlayCircle;
    case 'map': return MapPin;
    default: return Compass;
  }
}
