// Portable Markdown (.md) Exporter for Single Chapter, Multi-Chapter Selection & Full Subject Booklets
import type { Chapter, ContentBlock } from '../types';

function blockToMarkdown(b: ContentBlock): string {
  const safeParse = <T,>(s: string, d: T): T => {
    try { return JSON.parse(s) as T; } catch { return d; }
  };

  switch (b.block_type) {
    case 'takeaways': {
      const items = safeParse<string[]>(b.body, []);
      return `> **${b.title || 'Key Takeaways'}**\n>\n${items.map(i => `> - ${i}`).join('\n')}`;
    }
    case 'comparison': {
      const tbl = safeParse<{ headers: string[]; rows: string[][] }>(b.body, { headers: [], rows: [] });
      if (!tbl.headers.length) return '';
      const head = `| ${tbl.headers.join(' | ')} |`;
      const sep = `| ${tbl.headers.map(() => '---').join(' | ')} |`;
      const rows = tbl.rows.map(r => `| ${r.join(' | ')} |`).join('\n');
      return `### ${b.title || 'Comparison Table'}\n\n${head}\n${sep}\n${rows}`;
    }
    case 'timeline': {
      const evs = safeParse<Array<{ year: string; title: string; detail: string }>>(b.body, []);
      return `### ${b.title || 'Chronology Timeline'}\n\n${evs.map(e => `- **${e.year} — ${e.title}:** ${e.detail}`).join('\n')}`;
    }
    case 'prelims': {
      const items = safeParse<string[]>(b.body, []);
      return `### ${b.title || 'Prelims PYQ Pointers'}\n\n${items.map(i => `- [ ] ${i}`).join('\n')}`;
    }
    case 'mains': {
      const items = safeParse<string[]>(b.body, []);
      return `### ${b.title || 'Mains Practice Questions'}\n\n${items.map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
    }
    case 'glossary': {
      const items = safeParse<Array<{ term: string; def: string }>>(b.body, []);
      return `### ${b.title || 'Glossary'}\n\n${items.map(g => `- **${g.term}:** ${g.def}`).join('\n')}`;
    }
    case 'image':
      return `![${b.title}](${b.meta?.src || ''})\n*${b.body} (${b.meta?.credit || 'Wikimedia Commons'})*`;
    case 'map':
      return `**[Interactive Map: ${b.title}]**\n*${b.body}*`;
    case 'markdown':
    default:
      return b.body;
  }
}

export function chaptersToMarkdown(chapters: Chapter[], metaTitle: string, examName = 'UPSC CSE'): string {
  const header = [
    '---',
    `title: "${metaTitle}"`,
    `exam: "${examName}"`,
    `generator: "Toppercompass Portable LMS"`,
    `exported_at: "${new Date().toISOString()}"`,
    `chapters: ${chapters.length}`,
    '---',
    '',
    `# ${metaTitle}`,
    '',
    `*${examName} · Toppercompass Structured Study Booklet (${chapters.length} chapter${chapters.length === 1 ? '' : 's'})*`,
    '',
    '## Table of Contents',
    ...chapters.map((c, i) => `${i + 1}. **${c.title}** *(${c.subject} · ${c.unit})*`),
    '',
    '---',
    ''
  ].join('\n');

  const body = chapters
    .map((c, i) => {
      const blocksMd = (c.blocks || []).map(blockToMarkdown).filter(Boolean).join('\n\n');
      return [
        `## ${i + 1}. ${c.title}`,
        '',
        `*${c.paper_title} › ${c.subject}${c.unit ? ' › ' + c.unit : ''}${c.era_tag ? ' · ' + c.era_tag : ''}*`,
        '',
        c.subtitle ? `> ${c.subtitle}\n` : '',
        blocksMd,
        '',
        '---',
        ''
      ].join('\n');
    })
    .join('\n');

  return header + body;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
