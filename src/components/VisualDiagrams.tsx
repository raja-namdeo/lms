import React from 'react';
import { ExternalLink, PlayCircle } from 'lucide-react';
import type { AtlasMap, Chapter } from '../types';

const Frame: React.FC<{ title: string; badge?: string; caption: string; children: React.ReactNode }> = ({
  title,
  badge = 'High-Accuracy Map / Diagram',
  caption,
  children
}) => (
  <figure className="tc-ped-card tc-ped-span tc-avoid-break my-6 rounded-xl border tc-border tc-surface overflow-hidden shadow-sm">
    <div className="px-4 py-2.5 border-b tc-border tc-surface-alt flex flex-wrap items-center justify-between gap-2">
      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0b2545] dark:text-amber-400">
        {title}
      </span>
      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#0b2545]/10 text-[#0b2545] dark:bg-blue-900/40 dark:text-blue-200">
        {badge}
      </span>
    </div>
    <div className="p-3 sm:p-4 bg-white overflow-x-auto [&_svg]:w-full [&_svg]:h-auto [&_figure]:m-0 [&_figure]:p-0 [&_figure]:border-0 [&_figcaption]:hidden">
      {children}
    </div>
    <figcaption className="px-4 py-2 border-t tc-border tc-surface-alt text-[11px] tc-muted text-center">
      {caption}
    </figcaption>
  </figure>
);

// Render one of the real 720x720 / 720x416 geographic SVG maps shipped in data-bank/maps.json
export function RealAtlasEmbed({ map, title, caption, extra }: { map: AtlasMap; title: string; caption: string; extra?: React.ReactNode }) {
  return (
    <Frame title={title} badge="Projected Atlas Map" caption={caption}>
      <div dangerouslySetInnerHTML={{ __html: map.svg_html }} />
      {extra}
    </Frame>
  );
}

// Strategic Comparison Overlay Table paired with the REAL Indian Ocean SVG map (map:6)
const StringOfPearlsLegend = () => (
  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-800 border-t border-slate-200 pt-3">
    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200">
      <div className="font-extrabold text-red-800 uppercase tracking-wider text-[10px] mb-1">String of Pearls (China)</div>
      <p className="leading-snug">Gwadar (Pakistan) · Hambantota (Sri Lanka) · Kyaukphyu (Myanmar) · Chittagong (Bangladesh) · Djibouti Base (2017)</p>
    </div>
    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
      <div className="font-extrabold text-[#0b2545] uppercase tracking-wider text-[10px] mb-1">Necklace of Diamonds (India)</div>
      <p className="leading-snug">Chabahar (Iran) · Duqm (Oman) · Agalega (Mauritius) · Sittwe/Kaladan (Myanmar) · Sabang (Indonesia) · Changi (Singapore)</p>
    </div>
  </div>
);

// Guarding Forces Strip paired with real India Mountains/Borders map (map:2)
const BorderForcesStrip = () => (
  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10.5px] text-slate-800 border-t border-slate-200 pt-3">
    {[
      ['Bangladesh · 4,096 km', 'BSF (Longest Border)'],
      ['China (LAC) · 3,488 km', 'ITBP + Indian Army'],
      ['Pakistan · 3,323 km', 'BSF (IB + LoC w/ Army)'],
      ['Nepal/Bhutan · 2,450 km', 'SSB (Open Border)'],
      ['Myanmar · 1,643 km', 'Assam Rifles (FMR)'],
      ['Coastline · 7,516.6 km', 'Navy · Coast Guard · Marine'],
      ['LWE Red Corridor', 'CRPF / CoBRA + Dev.'],
      ['Smart Security', 'CIBMS · NATGRID · MAC']
    ].map(([k, v]) => (
      <div key={k} className="p-2 rounded-lg bg-slate-50 border border-slate-200">
        <div className="font-bold text-[#0b2545] leading-tight">{k}</div>
        <div className="text-slate-600 mt-0.5">{v}</div>
      </div>
    ))}
  </div>
);

export const GlobalWindsDiagram = () => (
  <Frame
    title="Climatology Diagram: Global Pressure Belts, Planetary Winds & Tri-Cellular Model"
    badge="Climatology Vector"
    caption="Coriolis deflection (Ferrel's Law): Right in Northern Hemisphere, Left in Southern Hemisphere."
  >
    <svg viewBox="0 0 760 320" className="w-full h-auto" role="img" aria-label="Global pressure belts and planetary winds diagram">
      <rect width="760" height="320" fill="#f8fafc" rx="8" />
      {[
        { y: 18, h: 30, bg: '#dbeafe', label: '90°N · Polar High (HP)', wind: 'Polar Easterlies ↙' },
        { y: 48, h: 42, bg: '#fee2e2', label: '60°N · Sub-Polar Low (LP)', wind: 'Prevailing Westerlies ↗' },
        { y: 90, h: 42, bg: '#fef3c7', label: '30°N · Subtropical High (Horse Lat.)', wind: 'NE Trade Winds ↙' },
        { y: 132, h: 48, bg: '#fecaca', label: '0° · Equatorial Low (ITCZ / Doldrums)', wind: 'Convergence · Convection Rain' },
        { y: 180, h: 42, bg: '#fef3c7', label: '30°S · Subtropical High (Horse Lat.)', wind: 'SE Trade Winds ↖' },
        { y: 222, h: 42, bg: '#fee2e2', label: '60°S · Sub-Polar Low (LP)', wind: 'Roaring 40s / Westerlies ↘' },
        { y: 264, h: 34, bg: '#dbeafe', label: '90°S · Polar High (HP)', wind: 'Polar Easterlies ↖' }
      ].map(b => (
        <g key={b.label}>
          <rect x="195" y={b.y} width="375" height={b.h} fill={b.bg} stroke="#cbd5e1" strokeWidth="0.9" />
          <text x="184" y={b.y + b.h / 2 + 4} textAnchor="end" fontSize="9.2" fontWeight="700" fill="#0b2545">{b.label}</text>
          <text x="382" y={b.y + b.h / 2 + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">{b.wind}</text>
        </g>
      ))}
      <path d="M582 156 Q620 135 582 111" fill="none" stroke="#c96a08" strokeWidth="2.2" />
      <text x="615" y="136" fontSize="9" fontWeight="800" fill="#9a4a0a">Hadley Cell</text>
      <path d="M582 111 Q620 89 582 69" fill="none" stroke="#0b2545" strokeWidth="2.2" />
      <text x="615" y="92" fontSize="9" fontWeight="800" fill="#0b2545">Ferrel Cell</text>
      <path d="M582 69 Q615 49 582 32" fill="none" stroke="#0284c7" strokeWidth="2.2" />
      <text x="615" y="52" fontSize="9" fontWeight="800" fill="#0369a1">Polar Cell</text>
      <path d="M582 156 Q620 179 582 201" fill="none" stroke="#c96a08" strokeWidth="2.2" />
      <text x="615" y="182" fontSize="9" fontWeight="800" fill="#9a4a0a">Hadley Cell</text>
      <path d="M582 201 Q620 223 582 243" fill="none" stroke="#0b2545" strokeWidth="2.2" />
      <text x="615" y="226" fontSize="9" fontWeight="800" fill="#0b2545">Ferrel Cell</text>
      <text x="615" y="276" fontSize="8.2" fill="#475569">Jet streams form at</text>
      <text x="615" y="288" fontSize="8.2" fill="#475569">tropopause breaks (30°/60°)</text>
    </svg>
  </Frame>
);

export const CycloneCrossSection = () => (
  <Frame
    title="Diagram: Vertical Structure of a Tropical Cyclone (Eye, Eyewall & Outflow)"
    badge="Climatology Vector"
    caption="Warm ocean (SST > 26.5°C) fuels latent heat convection; Coriolis spin produces anti-clockwise inflow in the Northern Hemisphere."
  >
    <svg viewBox="0 0 760 245" className="w-full h-auto" role="img" aria-label="Tropical cyclone cross section">
      <rect width="760" height="185" fill="#eff6ff" rx="8" />
      <rect x="0" y="185" width="760" height="60" fill="#0284c7" />
      <text x="380" y="220" textAnchor="middle" fontSize="12" fontWeight="800" fill="#ffffff">WARM OCEAN SURFACE (SST &gt; 26.5°C · Depth ≥ 50m)</text>
      <path d="M120 182 Q180 65 315 55 L345 55 L345 182 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
      <path d="M640 182 Q580 65 445 55 L415 55 L415 182 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
      <rect x="345" y="65" width="70" height="120" fill="#fef3c7" fillOpacity="0.65" />
      <text x="380" y="124" textAnchor="middle" fontSize="11" fontWeight="800" fill="#9a4a0a">EYE</text>
      <text x="380" y="138" textAnchor="middle" fontSize="8" fill="#7c2d12">Calm · Warm Core</text>
      <text x="295" y="108" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0b2545">EYEWALL</text>
      <text x="295" y="121" textAnchor="middle" fontSize="7.8" fill="#1e293b">Max winds &amp; rain</text>
      <text x="465" y="108" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0b2545">EYEWALL</text>
      <text x="465" y="121" textAnchor="middle" fontSize="7.8" fill="#1e293b">Cumulonimbus</text>
      <path d="M330 42 L180 42" stroke="#dc2626" strokeWidth="2.5" />
      <path d="M430 42 L580 42" stroke="#dc2626" strokeWidth="2.5" />
      <text x="380" y="28" textAnchor="middle" fontSize="9" fontWeight="800" fill="#991b1b">← UPPER-LEVEL ANTICYCLONIC OUTFLOW →</text>
      <path d="M120 175 L310 175" stroke="#0b2545" strokeWidth="2" />
      <path d="M640 175 L450 175" stroke="#0b2545" strokeWidth="2" />
      <text x="210" y="167" fontSize="8" fontWeight="700" fill="#0b2545">Moist Surface Inflow →</text>
      <text x="530" y="167" fontSize="8" fontWeight="700" fill="#0b2545">← Moist Surface Inflow</text>
    </svg>
  </Frame>
);

export const EarthInteriorDiagram = () => (
  <Frame
    title="Geomorphology Diagram: Interior of the Earth & Seismic Discontinuities"
    badge="Geology Vector"
    caption="Conrad (crust), Moho (crust/mantle), Repetti (mantle), Gutenberg (mantle/outer core), Lehmann (outer/inner core)."
  >
    <svg viewBox="0 0 760 235" className="w-full h-auto" role="img" aria-label="Interior of the earth layers">
      <rect width="760" height="235" fill="#f8fafc" rx="8" />
      <path d="M40 28 L340 28 L190 212 Z" fill="#fef3c7" stroke="#0b2545" strokeWidth="1.2" />
      <path d="M40 28 L340 28 L328 43 L52 43 Z" fill="#78350f" />
      <path d="M52 43 L328 43 L290 90 L90 90 Z" fill="#ea580c" />
      <path d="M90 90 L290 90 L252 136 L128 136 Z" fill="#f59e0b" />
      <path d="M128 136 L252 136 L220 176 L160 176 Z" fill="#facc15" />
      <path d="M160 176 L220 176 L190 212 Z" fill="#fef08a" stroke="#9a4a0a" strokeWidth="1" />
      {[
        { y: 38, text: 'Crust (0–70 km) · SiAl / SiMa · ~2.7–3.0 g/cm³' },
        { y: 70, text: 'Upper Mantle (Asthenosphere) · Moho Discontinuity' },
        { y: 116, text: 'Lower Mantle (~2,900 km) · Repetti Discontinuity' },
        { y: 160, text: 'Outer Core (2,900–5,150 km) · LIQUID (S-wave shadow!) · Gutenberg' },
        { y: 198, text: 'Inner Core (5,150–6,371 km) · SOLID NiFe · Lehmann Disc.' }
      ].map(l => (
        <g key={l.y}>
          <line x1="305" y1={l.y} x2="365" y2={l.y} stroke="#475569" strokeWidth="1" strokeDasharray="3 2" />
          <text x="374" y={l.y + 4} fontSize="10.2" fontWeight="700" fill="#0b2545">{l.text}</text>
        </g>
      ))}
    </svg>
  </Frame>
);

export const EnsoDiagram = () => (
  <Frame
    title="Climatology Diagram: El Niño vs La Niña (Pacific Walker Circulation)"
    badge="Climatology Vector"
    caption="El Niño weakens Trade Winds → suppresses Indian monsoon. La Niña strengthens Trades → boosts Indian monsoon."
  >
    <svg viewBox="0 0 760 205" className="w-full h-auto" role="img" aria-label="El Nino vs La Nina diagram">
      <rect width="760" height="205" fill="#f8fafc" rx="8" />
      <rect x="20" y="18" width="345" height="168" rx="8" fill="#fff1f2" stroke="#fca5a5" />
      <text x="192" y="40" textAnchor="middle" fontSize="12" fontWeight="800" fill="#991b1b">EL NIÑO (Warm East Pacific)</text>
      <rect x="40" y="124" width="305" height="44" rx="4" fill="#38bdf8" />
      <rect x="215" y="124" width="130" height="22" fill="#ef4444" opacity="0.85" />
      <text x="65" y="151" fontSize="8.5" fontWeight="700" fill="#0c4a6e">Australia (Drought)</text>
      <text x="275" y="151" fontSize="8.5" fontWeight="700" fill="#fff">Peru (Floods)</text>
      <text x="192" y="84" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#7f1d1d">Weak Trade Winds → Warm Pool East</text>
      <text x="192" y="102" textAnchor="middle" fontSize="8.5" fill="#991b1b">Impact: Deficit Indian Monsoon (−)</text>
      <rect x="395" y="18" width="345" height="168" rx="8" fill="#ecfdf5" stroke="#6ee7b7" />
      <text x="567" y="40" textAnchor="middle" fontSize="12" fontWeight="800" fill="#065f46">LA NIÑA (Strong Cold Tongue)</text>
      <rect x="415" y="124" width="305" height="44" rx="4" fill="#0284c7" />
      <rect x="415" y="124" width="130" height="22" fill="#f97316" opacity="0.85" />
      <text x="440" y="151" fontSize="8.5" fontWeight="700" fill="#fff">Australia (Rain)</text>
      <text x="635" y="151" fontSize="8.5" fontWeight="700" fill="#e0f2fe">Peru (Upwelling)</text>
      <text x="567" y="84" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#065f46">← Strong Trade Winds Push Warm Water West</text>
      <text x="567" y="102" textAnchor="middle" fontSize="8.5" fill="#047857">Impact: Stronger Indian Monsoon (+)</text>
    </svg>
  </Frame>
);

export const CyberSecurityFlowDiagram = () => (
  <Frame
    title="Internal Security Architecture: Cyber Defence & CII Protection in India"
    badge="Security Architecture"
    caption="Layered defence protecting Critical Information Infrastructure (Power, Banking, Telecom, Defence, Transport)."
  >
    <svg viewBox="0 0 760 185" className="w-full h-auto" role="img" aria-label="Cyber security architecture">
      <rect width="760" height="185" fill="#f8fafc" rx="8" />
      {[
        { x: 20, title: 'Policy & Law', sub: 'National Cyber Policy\nIT Act 2000 · DPDP 2023', fill: '#0b2545', ink: '#fff' },
        { x: 205, title: 'Detection & CERT', sub: 'CERT-In · I4C (MHA)\nCyber Swachhta Kendra', fill: '#1e40af', ink: '#fff' },
        { x: 390, title: 'CII Hardening', sub: 'NCIIPC (NTRO)\nPower · Fin · Defence', fill: '#c96a08', ink: '#fff' },
        { x: 575, title: 'Deterrence', sub: 'Defence Cyber Agency\nGlobal Cyber Norms', fill: '#166534', ink: '#fff' }
      ].map((b, i) => (
        <g key={b.title}>
          <rect x={b.x} y="42" width="165" height="96" rx="10" fill={b.fill} />
          <text x={b.x + 82.5} y="74" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={b.ink}>{b.title}</text>
          {b.sub.split('\n').map((ln, li) => (
            <text key={li} x={b.x + 82.5} y={98 + li * 16} textAnchor="middle" fontSize="9" fill={b.ink} opacity="0.92">{ln}</text>
          ))}
          {i < 3 && <text x={b.x + 175} y="95" textAnchor="middle" fontSize="18" fontWeight="900" fill="#0b2545">→</text>}
        </g>
      ))}
      <text x="380" y="165" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">
        Threat Vectors: Ransomware · Phishing / RATs (Op SideCopy) · Supply-Chain Backdoors · AI Deepfakes
      </text>
    </svg>
  </Frame>
);

// Guaranteed Subject Visual Concept Plate (ensures 1 visual/diagram on EVERY article page!)
function SubjectVisualPlate({ chapter }: { chapter: Chapter }) {
  const s = String(chapter.subject || '').toLowerCase();
  const palette: [string, string, string, string[]] =
    /polity|constitution/.test(s)
      ? ['#0b2545', '#1d4ed8', 'Constitutional Pillar Map', ['Text / Article', 'SC Interpretation', 'Federal Balance', 'Way Forward']]
      : /econom|agricultur/.test(s)
      ? ['#065f46', '#059669', 'Macro-Policy Impact Flow', ['Policy Lever', 'Sector Link', 'Data Anchor', 'Growth + Inclusion']]
      : /ethic/.test(s)
      ? ['#5b21b6', '#7c3aed', 'Ethical Reasoning Framework', ['Stakeholders', 'Values in Conflict', 'Moral Thinker', 'Balanced Action']]
      : /sociolog/.test(s)
      ? ['#9a3412', '#d97706', 'Sociological Answer Triad', ['Thinker / Theory', 'Indian Reality', 'Counter-View', 'Contemporary Link']]
      : /security|disaster/.test(s)
      ? ['#7f1d1d', '#b91c1c', 'Threat → Response Matrix', ['Vulnerability', 'Actor / Vector', 'Institutional Shield', 'Resilience Plan']]
      : /environment|ecolog/.test(s)
      ? ['#14532d', '#16a34a', 'Ecology & Climate Loop', ['Driver', 'Ecosystem Impact', 'India Initiative', 'Global Treaty']]
      : /science|tech/.test(s)
      ? ['#075985', '#0284c7', 'Innovation & Governance Stack', ['Core Principle', 'Application', 'Risk / Ethics', 'India Mission']]
      : /international|ir/.test(s)
      ? ['#1e3a8a', '#2563eb', 'Strategic IR Lens', ['Bilateral History', 'Geo-Economics', 'Security Axis', 'Neighbourhood First']]
      : /history|culture/.test(s)
      ? ['#78350f', '#b45309', 'Historical Analysis Strip', ['Context & Causes', 'Key Turning Point', 'Socio-Eco Impact', 'Legacy Today']]
      : ['#0b2545', '#c96a08', 'Structured Study Blueprint', ['Core Definition', 'Key Dimensions', 'Evidence / Example', 'Conclusion']];

  const [c1, c2, label, steps] = palette;
  const shortTitle = chapter.title.length > 52 ? chapter.title.slice(0, 49) + '…' : chapter.title;

  return (
    <Frame title={`Visual Framework: ${shortTitle}`} badge={chapter.paper_title} caption={`${chapter.subject}${chapter.unit ? ` · ${chapter.unit}` : ''} — visual revision anchor for Mains & Prelims recall.`}>
      <svg viewBox="0 0 760 148" className="w-full h-auto" role="img" aria-label={`Visual framework for ${chapter.title}`}>
        <defs>
          <linearGradient id={`g-${chapter.id.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={c1} />
            <stop offset="100%" stopColor={c2} />
          </linearGradient>
        </defs>
        <rect width="760" height="148" rx="10" fill="#f8fafc" stroke="#e2e8f0" />
        <rect x="0" y="0" width="760" height="32" rx="10" fill={`url(#g-${chapter.id.replace(/[^a-z0-9]/gi, '').slice(0, 12)})`} />
        <rect x="0" y="20" width="760" height="12" fill={`url(#g-${chapter.id.replace(/[^a-z0-9]/gi, '').slice(0, 12)})`} />
        <text x="20" y="21" fontSize="10.5" fontWeight="800" fill="#fff" letterSpacing="1">{label.toUpperCase()}</text>
        <text x="740" y="21" textAnchor="end" fontSize="10" fontWeight="600" fill="#fde68a">{chapter.subject.toUpperCase()}</text>
        {steps.map((st, i) => {
          const x = 22 + i * 184;
          return (
            <g key={st}>
              <rect x={x} y="54" width="164" height="66" rx="10" fill="#fff" stroke={c1} strokeWidth="1.4" />
              <circle cx={x + 22} cy={76} r="11" fill={c2} />
              <text x={x + 22} y={80} textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">{i + 1}</text>
              <text x={x + 40} y={80} fontSize="10.5" fontWeight="800" fill="#0f172a">{st}</text>
              <text x={x + 14} y={104} fontSize="8.5" fill="#64748b">Anchor this to {chapter.paper_title}</text>
              {i < steps.length - 1 && (
                <text x={x + 174} y="92" textAnchor="middle" fontSize="16" fontWeight="900" fill={c2}>→</text>
              )}
            </g>
          );
        })}
      </svg>
    </Frame>
  );
}

// Smart YouTube Course Lecture Module (real embedded video for verified IDs + targeted lecture launcher)
export function ChapterVideoModule({ chapter, isAdmin }: { chapter: Chapter; isAdmin?: boolean }) {
  // Skip if chapter already contains an explicit user/admin video block
  if (chapter.blocks.some(b => b.block_type === 'video')) return null;
  const hay = `${chapter.title} ${chapter.subject}`.toLowerCase();
  const isIVC = /indus valley|harappa/.test(hay);
  const query = encodeURIComponent(`${chapter.title} ${chapter.subject} NCERT UPSC lecture`);
  const ytSearch = `https://www.youtube.com/results?search_query=${query}`;

  return (
    <div className="tc-no-print tc-ped-card my-6 rounded-xl border tc-border tc-surface overflow-hidden shadow-sm">
      <div className="px-4 py-2.5 border-b tc-border tc-surface-alt flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-red-700 dark:text-red-400">
          <PlayCircle className="w-4 h-4" />
          <span>{isIVC ? 'Embedded Course Video: Indus Valley Civilization' : `Video Lectures: ${chapter.title.slice(0, 40)}`}</span>
        </span>
        <a
          href={ytSearch}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b2545] dark:text-amber-300 hover:underline"
        >
          Browse YouTube Lectures <ExternalLink className="w-3 h-3" />
        </a>
      </div>
      {isIVC ? (
        <div className="relative w-full bg-black" style={{ paddingTop: '56.25%' }}>
          <iframe
            src="https://www.youtube-nocookie.com/embed/n7ndRwqJYDM?rel=0"
            title="Indus Valley Civilization — CrashCourse World History #2"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
          />
        </div>
      ) : (
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-bold tc-ink">Watch curated video explanations for this chapter</div>
            <p className="text-[11px] tc-muted leading-relaxed">
              Explore NCERT &amp; Sansad TV discussions on <strong>{chapter.title}</strong>.
              {isAdmin && ' (Admin: click Edit Chapter → + video to embed a specific YouTube URL directly here.)'}
            </p>
          </div>
          <a
            href={ytSearch}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm"
          >
            <PlayCircle className="w-4 h-4" /> Open Lectures
          </a>
        </div>
      )}
    </div>
  );
}

export function getAutoDiagramsForChapter(chapter: Chapter, atlasMaps: AtlasMap[] = []): React.ReactNode[] {
  const hay = `${chapter.title} ${chapter.subject} ${chapter.unit}`.toLowerCase();
  const findMap = (id: string) => atlasMaps.find(m => m.id === id);
  const out: React.ReactNode[] = [];

  // 1. REAL Accurate Projected Atlas Maps from data-bank/maps.json
  if (/string of pearls|necklace of diamonds|maritime|indian ocean|chokepoint|malacca|hormuz|suez|blue economy|coastal/.test(hay)) {
    const m = findMap('map:6');
    if (m) {
      out.push(
        <RealAtlasEmbed
          key="atlas-6"
          map={m}
          title="Indian Ocean Region: Sea Routes, Chokepoints & Strategic Ports"
          caption="Projected atlas map of the Indian Ocean Region — key for GS 3 Internal Security & GS 2 International Relations."
          extra={/pearl|diamond|maritime/i.test(hay) ? <StringOfPearlsLegend /> : undefined}
        />
      );
    }
  }
  if (/border|illegal migration|myanmar|lwe|naxal|insurgenc|armed forces|state police|organised crime/.test(hay) && /internal security/.test(hay)) {
    const m = findMap('map:2');
    if (m) {
      out.push(
        <RealAtlasEmbed
          key="atlas-2-sec"
          map={m}
          title="India: Terrain, Mountain Borders & Strategic Security Zones"
          caption="Projected physiographic border map paired with India's guarding forces ('One Border, One Force')."
          extra={<BorderForcesStrip />}
        />
      );
    }
  }
  if (/cyber|cii|deepfake|social media|natgrid/.test(hay) && /internal security/.test(hay)) {
    out.push(<CyberSecurityFlowDiagram key="d-cyber" />);
  }
  if (/river|drainage|dam|groundwater|water/.test(hay) && /geography|disaster|environment/.test(hay)) {
    const m = findMap('map:1');
    if (m) out.push(<RealAtlasEmbed key="atlas-1" map={m} title="India: Major Himalayan & Peninsular River Systems" caption="Projected atlas map of major Indian river basins, gorges, estuaries & deltas." />);
  }
  if (/physiography|himalaya|plateau|mountain|pass|earthquake|isostasy|forces shaping/.test(hay) && /geography/.test(hay)) {
    const m = findMap('map:2');
    if (m) out.push(<RealAtlasEmbed key="atlas-2" map={m} title="India: Mountains, Plateaus & Northern Plains" caption="Projected physical map of India showing major ranges, passes and relief belts." />);
  }
  if (/mineral|coal|iron|steel|petro|fertilizer|jute|nuclear|industrial|industry/.test(hay) && /geography|economy/.test(hay)) {
    const m = findMap('map:3');
    if (m) out.push(<RealAtlasEmbed key="atlas-3" map={m} title="India: Key Mineral & Industrial Locations" caption="Projected map of major coalfields, steel belts & industrial clusters." />);
  }
  if (/biodiversity|national park|wildlife|sanctuary|biosphere|forest|protected|tiger|wetland|ecology|conservation/.test(hay)) {
    const m = findMap('map:4');
    if (m) out.push(<RealAtlasEmbed key="atlas-4" map={m} title="India: Major National Parks & Protected Areas" caption="Projected conservation map for Environment & Ecology Prelims map-based questions." />);
  }
  if (/monsoon/.test(hay)) {
    const m = findMap('map:5');
    if (m) out.push(<RealAtlasEmbed key="atlas-5" map={m} title="India & the Monsoon Seas (Arabian Sea & Bay of Bengal Branches)" caption="Projected climatology map showing SW monsoon branches and surrounding sea basins." />);
  }
  if (/jet stream|air mass|wind|classical theory|pressure|atmosphere/.test(hay)) {
    out.push(<GlobalWindsDiagram key="d-winds" />);
  }
  if (/el ni|la ni|enso/.test(hay)) {
    out.push(<EnsoDiagram key="d-enso" />);
  }
  if (/cyclone/.test(hay)) {
    out.push(<CycloneCrossSection key="d-cyclone" />);
  }
  if (/interior of the earth|plate tectonic|volcan|earthquake/.test(hay)) {
    out.push(<EarthInteriorDiagram key="d-earth" />);
  }
  if (/prehistoric|indus|harappa|mohenjo|mahajanapada|maurya|ashoka|neolithic|vedic|buddhis|jainis/.test(hay)) {
    const m = findMap('map:7');
    if (m) out.push(<RealAtlasEmbed key="atlas-7" map={m} title="Early Indian History: Key Archaeological & Heritage Sites" caption="Projected historical atlas map of Prehistoric, IVC, Vedic & Mauryan sites." />);
  }
  if (/temple|dravida|nagara|architecture|rashtrakuta|indo-islamic|painting|sultanate|mughal/.test(hay) && /art and culture/.test(hay)) {
    const m = findMap('map:8');
    if (m) out.push(<RealAtlasEmbed key="atlas-8" map={m} title="Indian Art & Architecture: Major Heritage Sites" caption="Projected heritage atlas map for GS 1 Art & Culture Prelims & Mains." />);
  }

  // 2. Guarantee EVERY article page has 2 rich visual elements (Map/Diagram + Subject Framework + Revision Matrix)!
  const hasBuiltInVisual =
    chapter.blocks.filter(b => b.block_type === 'image' || b.block_type === 'map' || /<svg\b/i.test(b.body || '')).length;
  const needed = Math.max(0, 2 - (out.length + hasBuiltInVisual));
  if (needed >= 1) {
    out.push(<SubjectVisualPlate key={`plate-${chapter.id}`} chapter={chapter} />);
  }
  if (needed >= 2) {
    out.push(<AnswerPyramidDiagram key={`pyr-${chapter.id}`} chapter={chapter} />);
  }

  return out;
}

// Second crisp visual plate: Mains Answer Structure & Prelims Recall Pyramid
function AnswerPyramidDiagram({ chapter }: { chapter: Chapter }) {
  const shortPaper = chapter.paper_title || 'GS';
  return (
    <Frame
      title={`Exam Strategy Visual: ${chapter.title.slice(0, 42)}`}
      badge="2nd Visual Anchor"
      caption={`High-scoring ${shortPaper} answer architecture — pair with factual Articles, data & one concise diagram.`}
    >
      <svg viewBox="0 0 760 156" className="w-full h-auto" role="img" aria-label={`Exam pyramid for ${chapter.title}`}>
        <rect width="760" height="156" rx="10" fill="#fafafa" stroke="#e2e8f0" />
        {/* Pyramid left */}
        <polygon points="150,18 250,136 50,136" fill="#f1f5f9" stroke="#0A0A0A" strokeWidth="1.5" />
        <polygon points="150,18 190,65 110,65" fill="#0A0A0A" />
        <text x="150" y="54" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#fff">INTRO</text>
        <polygon points="110,65 190,65 220,101 80,101" fill="#d97706" fillOpacity="0.88" />
        <text x="150" y="87" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">CORE BODY</text>
        <text x="150" y="123" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0A0A0A">CONCLUSION</text>
        {/* Right checklists */}
        <g transform="translate(290, 22)">
          <rect width="445" height="32" rx="7" fill="#0A0A0A" fillOpacity="0.06" stroke="#cbd5e1" />
          <text x="14" y="20" fontSize="10.5" fontWeight="700" fill="#0A0A0A">1. Intro (2 lines): Define term, Article, Committee or recent stat</text>
          <rect y="40" width="445" height="32" rx="7" fill="#d97706" fillOpacity="0.1" stroke="#fcd34d" />
          <text x="14" y="60" fontSize="10.5" fontWeight="700" fill="#7c2d12">2. Body: 3–4 subheadings · Pros / Challenges · Indian example</text>
          <rect y="80" width="445" height="32" rx="7" fill="#166534" fillOpacity="0.1" stroke="#86efac" />
          <text x="14" y="100" fontSize="10.5" fontWeight="700" fill="#14532d">3. Way Forward: Balanced, constitutional, SDG / reform linked</text>
        </g>
      </svg>
    </Frame>
  );
}
