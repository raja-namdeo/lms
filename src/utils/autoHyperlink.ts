// Auto-hyperlink engine for UPSC terms, Constitutional Articles, Judgments & official portals.
// Safely transforms text nodes inside rendered HTML without touching existing <a>, <code>, <pre>, <svg>, or tag attributes.

const TERM_LINKS: Array<[RegExp, string, string]> = [
  // Official Portals & Reports
  [/\bNCERT\b/g, 'https://ncert.nic.in/textbook.php', 'Official NCERT Textbooks'],
  [/\beGyanKosh\b/g, 'https://egyankosh.ac.in/', 'IGNOU eGyanKosh Digital Repository'],
  [/\bIGNOU\b/g, 'https://egyankosh.ac.in/', 'IGNOU Study Material (eGyanKosh)'],
  [/\bNITI Aayog\b/g, 'https://www.niti.gov.in/', 'NITI Aayog Official Portal'],
  [/\bEconomic Survey\b/g, 'https://www.indiabudget.gov.in/economicsurvey/', 'Union Economic Survey'],
  [/\bUnion Budget\b/g, 'https://www.indiabudget.gov.in/', 'Union Budget of India'],
  [/\bPRS\b/g, 'https://prsindia.org/', 'PRS Legislative Research'],
  [/\bPIB\b/g, 'https://pib.gov.in/', 'Press Information Bureau'],
  [/\bRBI\b/g, 'https://www.rbi.org.in/', 'Reserve Bank of India'],
  [/\bSEBI\b/g, 'https://www.sebi.gov.in/', 'Securities and Exchange Board of India'],
  [/\bCERT-In\b/g, 'https://www.cert-in.org.in/', 'Indian Computer Emergency Response Team'],
  [/\bNCIIPC\b/g, 'https://nciipc.gov.in/', 'National Critical Information Infrastructure Protection Centre'],
  [/\bNDMA\b/g, 'https://ndma.gov.in/', 'National Disaster Management Authority'],
  [/\bNIA\b/g, 'https://www.nia.gov.in/', 'National Investigation Agency'],
  [/\bNATGRID\b/g, 'https://www.mha.gov.in/', 'Ministry of Home Affairs — NATGRID'],
  [/\bFATF\b/g, 'https://www.fatf-gafi.org/', 'Financial Action Task Force'],
  [/\bUNFCCC\b/g, 'https://unfccc.int/', 'UN Framework Convention on Climate Change'],
  [/\bIPCC\b/g, 'https://www.ipcc.ch/', 'Intergovernmental Panel on Climate Change'],
  [/\bBIMSTEC\b/g, 'https://bimstec.org/', 'Bay of Bengal Initiative (BIMSTEC)'],
  [/\bIORA\b/g, 'https://www.iora.int/', 'Indian Ocean Rim Association'],
  [/\bQUAD\b/g, 'https://en.wikipedia.org/wiki/Quadrilateral_Security_Dialogue', 'Quadrilateral Security Dialogue (QUAD)'],
  // Landmark Judgments
  [/\bKesavananda Bharati\b/g, 'https://en.wikipedia.org/wiki/Kesavananda_Bharati_v._State_of_Kerala', 'Basic Structure Case (1973)'],
  [/\bManeka Gandhi\b/g, 'https://en.wikipedia.org/wiki/Maneka_Gandhi_v._Union_of_India', 'Due Process / Art. 21 Case (1978)'],
  [/\bPuttaswamy\b/g, 'https://en.wikipedia.org/wiki/K._S._Puttaswamy_v._Union_of_India', 'Right to Privacy Case (2017)'],
  [/\bS\. ?R\. ?Bommai\b/g, 'https://en.wikipedia.org/wiki/S._R._Bommai_v._Union_of_India', 'Art. 356 & Federalism Case (1994)'],
  [/\bMinerva Mills\b/g, 'https://en.wikipedia.org/wiki/Minerva_Mills_v._Union_of_India', 'FR–DPSP Balance Case (1980)'],
  [/\bIndra Sawhney\b/g, 'https://en.wikipedia.org/wiki/Indra_Sawhney_%26_Others_v._Union_of_India', 'Mandal Reservation Case (1992)'],
  [/\bNavtej (?:Singh )?Johar\b/g, 'https://en.wikipedia.org/wiki/Navtej_Singh_Johar_v._Union_of_India', 'Sec. 377 Case (2018)'],
  [/\bVishaka\b/g, 'https://en.wikipedia.org/wiki/Vishakha_and_others_v_State_of_Rajasthan', 'Workplace Guidelines Case (1997)'],
  // Constitutional Articles (search Constitution of India wiki/indiacode)
  [/\b(Article\s+(\d+[A-Z]?))\b/g, 'https://en.wikipedia.org/wiki/Constitution_of_India', 'Constitution of India']
];

export function autoHyperlinkHtml(html: string): string {
  if (!html) return html;
  // Split out protected tags (<a ...>..</a>, <svg ...>..</svg>, <code ...>..</code>, <pre ...>..</pre>, <summary ...>..</summary>)
  const protectedRe = /(<a\b[\s\S]*?<\/a>|<svg\b[\s\S]*?<\/svg>|<code\b[\s\S]*?<\/code>|<pre\b[\s\S]*?<\/pre>|<summary\b[\s\S]*?<\/summary>|<[^>]+>)/gi;
  const parts = html.split(protectedRe);
  const linkedOnce = new Set<string>();

  return parts
    .map(part => {
      if (!part || part.startsWith('<')) return part;
      let text = part;
      for (const [re, href, title] of TERM_LINKS) {
        re.lastIndex = 0;
        text = text.replace(re, (match, g1, artNum) => {
          const key = match.toLowerCase();
          // Link each distinct term at most once per block so reading stays crisp & uncluttered
          if (linkedOnce.has(key)) return match;
          linkedOnce.add(key);
          const targetUrl =
            artNum && /article/i.test(match)
              ? `https://indiankanoon.org/search/?formInput=Article+${encodeURIComponent(artNum)}+Constitution+of+India`
              : href;
          const tip = artNum && /article/i.test(match) ? `${match} — Indian Kanoon reference` : title;
          return `<a href="${targetUrl}" target="_blank" rel="noopener noreferrer" class="tc-term-link" title="${tip}">${match}</a>`;
        });
      }
      return text;
    })
    .join('');
}

// Convert any YouTube URL or raw 11-char ID into a privacy-enhanced embed URL
export function extractYouTubeId(input: string): string | null {
  const s = String(input || '').trim();
  if (!s) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube-nocookie\.com\/embed\/([a-zA-Z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) return m[1];
  }
  return null;
}
