// Isolated A4 HTML Print Engine — guarantees downloaded PDF matches the preview 1:1
// Runs inside a clean hidden iframe with zero React/Tailwind/flex/sticky interference.

export interface PrintOptions {
  title: string;
  cols: 1 | 2;
  fontStyle: 'hand' | 'serif';
  density: 'dense' | 'comfortable';
  paperHex: string;
}

function collectAppCss(): string {
  const chunks: string[] = [];
  const walk = (rules: CSSRuleList) => {
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i] as any;
      if (!rule) continue;
      if (rule instanceof CSSMediaRule) {
        if (/print/i.test(rule.conditionText || '')) continue;
        try { walk(rule.cssRules); } catch {}
      } else if (rule instanceof CSSPageRule || rule instanceof CSSImportRule) {
        continue;
      } else if (rule instanceof CSSStyleRule) {
        chunks.push(rule.cssText);
      } else if (rule.cssRules) {
        try { walk(rule.cssRules); } catch {}
      }
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      if (sheet.href && new URL(sheet.href).origin !== window.location.origin) continue;
      walk(sheet.cssRules);
    } catch {}
  }
  return chunks.join('\n').replace(/<\/style/gi, '<\\/style');
}

export async function printBookletElement(sourceEl: HTMLElement, opts: PrintOptions): Promise<void> {
  // Clone the rendered preview stage and force all collapsible <details> open
  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.tc-pdf-page-label, .tc-no-print').forEach(el => el.remove());
  clone.querySelectorAll('details').forEach(d => {
    d.setAttribute('open', 'true');
  });

  // Remove preview-only transforms/zoom
  clone.style.transform = 'none';
  clone.style.zoom = '1';
  const safeHtml = clone.innerHTML.replace(/<details\b(?![^>]*\bopen\b)/gi, '<details open="true"');
  const appCss = collectAppCss();

  const fontStack =
    opts.fontStyle === 'hand'
      ? "'Patrick Hand', 'Literata', cursive"
      : "'Literata', Georgia, serif";

  const bodySize = opts.density === 'dense' ? '9pt' : '10.5pt';
  const bodyLead = opts.density === 'dense' ? '1.38' : '1.56';

  const css = `
    @page {
      size: A4 portrait;
      margin: 0;
      background: ${opts.paperHex};
      @top-left { content: none; }
      @top-right { content: none; }
    }
    @page tc-cover {
      size: A4 portrait;
      margin: 0;
      @top-left { content: none; }
      @top-right { content: none; }
      @bottom-left { content: none; }
      @bottom-right { content: none; }
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      background: ${opts.paperHex};
      color: #172030;
      font-family: ${fontStack};
      font-size: ${bodySize};
      line-height: ${bodyLead};
    }
    .tc-pdf-stage, .tc-pdf-sheet-wrap, .tc-pdf-zoom-layer {
      display: block !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      transform: none !important;
      zoom: 1 !important;
    }

    /* Full-Blue Front Cover (Page 1, zero margins) */
    .tc-booklet-cover {
      page: tc-cover;
      box-sizing: border-box;
      width: 210mm;
      height: 295mm;
      max-height: 295mm;
      min-height: 295mm;
      background: linear-gradient(155deg, #0b2545 0%, #10325c 62%, #071930 100%) !important;
      color: #ffffff !important;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      font-family: 'Inter', system-ui, sans-serif;
    }
    .tc-booklet-cover h1 {
      font-family: 'Literata', Georgia, serif;
      font-size: 36pt;
      line-height: 1.15;
      margin: 10pt 0;
      color: #ffffff;
    }
    .tc-booklet-cover p { color: rgba(255,255,255,0.85); font-size: 12pt; line-height: 1.5; }
    .tc-booklet-cover svg { display: inline-block; vertical-align: middle; }
    .tc-booklet-cover .border-b { border-bottom: 1px solid rgba(255,255,255,0.22); padding-bottom: 14pt; }
    .tc-booklet-cover .border-t { border-top: 1px solid rgba(255,255,255,0.22); padding-top: 14pt; }
    .tc-booklet-cover .flex { display: flex; align-items: center; justify-content: space-between; gap: 12pt; }
    .tc-booklet-cover .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12pt; }
    .tc-booklet-cover .text-center { text-align: center; }
    .tc-booklet-cover .text-right { text-align: right; }
    .tc-booklet-cover .text-amber-300 { color: #fcd34d; }
    .tc-booklet-cover .uppercase { text-transform: uppercase; letter-spacing: 0.14em; }

    /* Content Chapters & Smart Contents Page */
    .tc-booklet-chapter {
      width: 210mm;
      min-height: 0;
      padding: 10mm 10mm 14mm 10mm;
      background: ${opts.paperHex};
      margin: 0;
      display: flex;
      flex-direction: column;
      font-family: ${fontStack};
    }
    .tc-booklet-chapter-frame {
      display: flex;
      flex-direction: column;
      flex: 1;
      border: 0.75pt solid rgba(11, 37, 69, 0.16);
      padding: 5mm 5.5mm 4mm 5.5mm;
      background: ${opts.paperHex};
    }
    .tc-booklet-chapter-title {
      string-set: tc-doc-title attr(data-running-title);
      font-family: ${fontStack};
      font-size: 18pt;
      font-weight: 700;
      color: #0b2545;
      margin: 2pt 0 3pt;
      line-height: 1.18;
    }
    .tc-booklet-chapter-body {
      display: block;
      ${opts.cols === 2 ? 'column-count: 2; column-gap: 5.5mm; column-rule: 0.45pt solid #cbd5e1; column-fill: auto;' : 'column-count: 1;'}
    }
    .tc-booklet-chapter-body figure,
    .tc-booklet-chapter-body table,
    .tc-booklet-chapter-body .table-responsive,
    .tc-booklet-chapter-body .tc-ped-span {
      column-span: all;
      -webkit-column-span: all;
      max-width: 100%;
    }

    .tc-pdf-sheet-wrap { display: block; }

    /* Prose & Pedagogical Elements */
    .tc-prose, .tc-prose p, .tc-prose li, .tc-prose blockquote,
    .tc-ped-card, .tc-ped-card p, .tc-ped-card li {
      font-family: ${fontStack};
      font-size: ${bodySize};
      line-height: ${bodyLead};
      color: #1c2536;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .tc-prose p { margin: 0 0 3.5pt; }
    .tc-prose ul, .tc-prose ol { margin: 0 0 4.5pt; padding-left: 12pt; }
    .tc-prose li { margin-bottom: 1.8pt; }
    .tc-prose h2 {
      font-size: 11pt;
      font-weight: 700;
      color: #0b2545;
      border-bottom: 1pt solid #0b2545;
      margin: 7pt 0 3pt;
      padding-bottom: 1pt;
      break-after: avoid;
    }
    .tc-prose h3 {
      font-size: 9.4pt;
      font-weight: 700;
      color: #9a4a0a;
      margin: 5pt 0 2pt;
      break-after: avoid;
    }
    .tc-prose strong, .tc-prose b { color: #0b2545; font-weight: 700; }
    .tc-prose blockquote {
      border-left: 2.5pt solid #d97706;
      background: #fff6e6;
      padding: 3.5pt 6pt;
      margin: 4pt 0;
    }
    table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      margin: 4pt 0;
      font-size: 8pt;
      line-height: 1.28;
    }
    th {
      background: #0b2545 !important;
      color: #ffffff !important;
      padding: 3pt 4pt;
      border: 0.5pt solid #1a3f6b;
      text-align: left;
      font-weight: 700;
    }
    td {
      padding: 2.5pt 4pt;
      border: 0.5pt solid #cbd5e1;
      vertical-align: top;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    tbody tr:nth-child(even) td { background: #f6f3eb; }
    tr, figure, .tc-avoid-break, .tc-ped-card {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .tc-ped-card {
      border: 0.6pt solid #cbd5e1;
      border-radius: 4pt;
      padding: 4pt 6pt;
      margin: 4pt 0;
      background: #ffffff;
    }
    details.fold {
      display: block !important;
      border: 0.5pt solid #cbd5e1;
      border-radius: 3pt;
      padding: 3pt 5pt;
      margin: 3.5pt 0;
      background: #faf8f2;
    }
    details.fold > *:not(summary),
    details.q > *:not(summary) {
      display: block !important;
    }
    details.fold > summary {
      display: block !important;
      font-weight: 700;
      color: #0b2545;
      margin-bottom: 2pt;
      list-style: none;
    }
    details.q {
      display: block !important;
      border: 0.4pt solid #e2e8f0;
      border-radius: 2pt;
      padding: 2pt 4pt;
      margin: 2pt 0;
      background: #ffffff;
    }
    details.q p { color: #166534; margin: 1.5pt 0 0; }
    img, svg { max-width: 100% !important; height: auto !important; }
    pre, code { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 7.5pt; }
    a { color: #0b2545; text-decoration: none; }

    /* Full-Blue End Cover (Final Page, zero margins) */
    .tc-booklet-endcover {
      page: tc-cover;
      box-sizing: border-box;
      width: 210mm;
      height: 295mm;
      max-height: 295mm;
      min-height: 295mm;
      background: linear-gradient(155deg, #071930 0%, #10325c 55%, #0b2545 100%) !important;
      color: #ffffff !important;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      overflow: hidden;
      font-family: 'Inter', system-ui, sans-serif;
    }
    .tc-booklet-endcover .text-amber-300 { color: #fcd34d; }
    .tc-booklet-endcover .uppercase { text-transform: uppercase; letter-spacing: 0.16em; }
    .tc-booklet-endcover .border-t { border-top: 1px solid rgba(255,255,255,0.22); padding-top: 14pt; margin-top: 20pt; }

    /* Match the on-screen A4 preview exactly (desktop print metrics) */
    @media print {
      .tc-booklet-cover, .tc-booklet-endcover { padding: 16mm 16mm 18mm !important; }
      .tc-booklet-chapter {
        width: 210mm !important;
        min-height: 0 !important;
        padding: 10mm 10mm 14mm 10mm !important;
      }
      .tc-booklet-chapter[data-cols='2'] .tc-booklet-chapter-body { column-count: 2 !important; }
      .tc-booklet-chapter[data-cols='1'] .tc-booklet-chapter-body { column-count: 1 !important; }
    }
  `;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${opts.title.replace(/</g, '&lt;')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Literata:ital,wght@0,400;0,600;0,700;1,400&family=Patrick+Hand&display=swap" rel="stylesheet">
  <style>${appCss}</style>
  <style>${css}</style>
</head>
<body>${safeHtml}</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1123px';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  // Wait for fonts + images to finish loading inside the iframe
  await new Promise<void>(resolve => {
    const waitImgs = () => {
      const imgs = Array.from(doc.images || []);
      if (!imgs.length) return setTimeout(resolve, 250);
      Promise.race([
        Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise<void>(r => { img.onload = () => r(); img.onerror = () => r(); }))),
        new Promise(r => setTimeout(r, 2500))
      ]).then(() => setTimeout(resolve, 200));
    };
    const fontsReady = (doc as any).fonts?.ready;
    if (fontsReady && typeof fontsReady.then === 'function') {
      Promise.race([fontsReady, new Promise(r => setTimeout(r, 2000))]).then(waitImgs);
    } else {
      setTimeout(waitImgs, 500);
    }
  });

  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  setTimeout(() => {
    if (iframe.parentNode) document.body.removeChild(iframe);
  }, 2000);
}

// Print clean A4 Question Paper / Answer Key PDF for Mocks, PYQs & Sectional Tests
export interface TestPrintPayload {
  title: string;
  subtitle?: string;
  kind: 'prelims' | 'mains';
  items: any[];
  includeAnswers: boolean;
}

const escHtml = (s: string) =>
  String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function printTestPaper(payload: TestPrintPayload): void {
  const isPre = payload.kind === 'prelims';
  const rowsHtml = payload.items
    .map((q, idx) => {
      const meta = isPre
        ? `${escHtml(q.year_label || 'Mock')} · ${escHtml(q.subject || 'GS')}`
        : `${escHtml(q.paper || 'GS')} · ${escHtml(q.year_label || '')} · ${q.marks || 10} marks`;
      const opts = isPre && Array.isArray(q.options)
        ? `<ol class="opts">${q.options.map((o: string, oi: number) => `<li class="${payload.includeAnswers && q.answer_idx === oi ? 'right' : ''}"><strong>(${String.fromCharCode(65 + oi)})</strong> ${escHtml(o)}</li>`).join('')}</ol>`
        : '';
      const ans =
        isPre && payload.includeAnswers
          ? `<div class="ans"><strong>Answer:</strong> ${q.answer_idx >= 0 ? String.fromCharCode(65 + q.answer_idx) : 'N/A'}${q.explanation ? ` — ${escHtml(q.explanation)}` : ''}</div>`
          : '';
      return `<div class="q">
        <div class="qh"><span>Q${idx + 1}.</span> <span class="meta">${meta}</span></div>
        <div class="qt">${escHtml(q.question).replace(/\n/g, '<br/>')}</div>
        ${opts}
        ${ans}
      </div>`;
    })
    .join('\n');

  const compiledOn = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const logoSvg = `<svg width="46" height="46" viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="17" fill="#0B2545" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/><circle cx="18" cy="18" r="12.5" stroke="#FFFFFF" stroke-width="1.2" stroke-opacity="0.3"/><path d="M18 7.5L21.4 18L18 28.5L14.6 18L18 7.5Z" fill="#D97706"/><path d="M18 7.5L21.4 18H18V7.5Z" fill="#FBBF24"/><path d="M18 28.5L14.6 18H18V28.5Z" fill="#F1F5F9"/><circle cx="18" cy="18" r="2" fill="#0B2545"/></svg>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escHtml(payload.title)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm 12mm 14mm 12mm;
    @bottom-left { content: '${escHtml(payload.title)} · Toppercompass'; font-family: system-ui, sans-serif; font-size: 7.5pt; color: #64748b; }
    @bottom-right { content: 'Page ' counter(page) ' of ' counter(pages); font-family: system-ui, sans-serif; font-size: 7.5pt; font-weight: 700; color: #0b2545; }
  }
  @page qcover { size: A4 portrait; margin: 0;
    @bottom-left { content: none; }
    @bottom-right { content: none; }
  }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: Georgia, 'Times New Roman', serif; font-size: 9.5pt; line-height: 1.42; color: #172030; margin: 0; }
  .cover {
    page: qcover; width: 210mm; height: 296mm; padding: 22mm 18mm 20mm;
    background: linear-gradient(155deg, #0b2545 0%, #10325c 62%, #071930 100%);
    color: #fff; display: flex; flex-direction: column; justify-content: space-between;
    font-family: system-ui, -apple-system, sans-serif; break-after: page; page-break-after: always; overflow: hidden;
  }
  .cover-top { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.22); padding-bottom: 14pt; }
  .brand { display: flex; align-items: center; gap: 10pt; }
  .brand-name { font-size: 16pt; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
  .brand-tag { font-size: 8.5pt; color: #fcd34d; letter-spacing: 0.18em; text-transform: uppercase; font-weight: 600; }
  .badge { padding: 4pt 10pt; border-radius: 999px; border: 1px solid rgba(255,255,255,0.3); font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
  .stripe { height: 3pt; width: 72pt; border-radius: 999px; background: linear-gradient(90deg, #d97706, #fff, #138808); margin: 18pt 0; }
  .cover h1 { font-family: Georgia, serif; font-size: 30pt; line-height: 1.15; margin: 10pt 0; color: #fff; }
  .cover p { font-size: 11pt; color: rgba(255,255,255,0.82); max-width: 440pt; line-height: 1.5; }
  .cover-foot { border-top: 1px solid rgba(255,255,255,0.22); padding-top: 14pt; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10pt; font-size: 9pt; }
  .cover-foot .lbl { font-size: 7.5pt; color: #fcd34d; text-transform: uppercase; letter-spacing: 0.12em; font-weight: 700; margin-bottom: 2pt; }
  .endcover {
    page: qcover; width: 210mm; height: 296mm; padding: 24mm 20mm;
    background: linear-gradient(155deg, #071930 0%, #10325c 55%, #0b2545 100%);
    color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    font-family: system-ui, -apple-system, sans-serif; break-before: page; page-break-before: always; overflow: hidden;
  }
  .q-wrap { padding: 0; }
  header.qhead { background: #0b2545; color: #fff; padding: 10pt 12pt; border-radius: 6pt; margin-bottom: 10pt; border-bottom: 3pt solid #d97706; }
  header.qhead h2 { margin: 0 0 2pt; font-size: 13pt; }
  header.qhead .sub { font-family: system-ui, sans-serif; font-size: 7.5pt; color: #fcd34d; text-transform: uppercase; letter-spacing: 0.08em; }
  .q { break-inside: avoid; page-break-inside: avoid; padding: 6.5pt 0; border-bottom: 0.6pt solid #cbd5e1; }
  .qh { display: flex; justify-content: space-between; font-family: system-ui, sans-serif; font-size: 8.5pt; font-weight: 700; color: #0b2545; margin-bottom: 2pt; }
  .meta { font-weight: 600; color: #9a4a0a; font-size: 7.5pt; }
  .qt { margin-bottom: 3.5pt; }
  .opts { list-style: none; padding-left: 8pt; margin: 3pt 0; display: grid; grid-template-columns: 1fr 1fr; gap: 2pt 10pt; font-size: 8.8pt; }
  .opts li.right { color: #166534; font-weight: 700; }
  .ans { margin-top: 3pt; padding: 4pt 7pt; background: #ecfdf5; border-left: 2.5pt solid #16a34a; font-family: system-ui, sans-serif; font-size: 8pt; color: #14532d; }
</style>
</head>
<body>
  <section class="cover">
    <div>
      <div class="cover-top">
        <div class="brand">
          ${logoSvg}
          <div>
            <div class="brand-name">Toppercompass</div>
            <div class="brand-tag">Prepare · Practice · Perform.</div>
          </div>
        </div>
        <span class="badge">${isPre ? 'Prelims Paper' : 'Mains Paper'}</span>
      </div>
      <div class="stripe"></div>
      <div style="margin-top:40pt;">
        <div style="font-size:9pt;color:#fcd34d;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;">
          ${escHtml(payload.subtitle || (payload.includeAnswers ? 'Question Paper + Official Answer Key' : 'Timed Practice Question Booklet'))}
        </div>
        <h1>${escHtml(payload.title)}</h1>
        <p>Structured exam practice compilation designed for disciplined revision, active recall, and high-score simulation on A4 print paper.</p>
      </div>
    </div>
    <div class="cover-foot">
      <div><div class="lbl">Questions</div><div>${payload.items.length} ${isPre ? 'MCQs' : 'Mains Prompts'}</div></div>
      <div style="text-align:center;"><div class="lbl">Compiled On</div><div>${compiledOn}</div></div>
      <div style="text-align:right;"><div class="lbl">Answer Key</div><div>${payload.includeAnswers ? 'Included' : 'Practice Only'}</div></div>
    </div>
  </section>

  <section class="q-wrap">
    <header class="qhead">
      <div class="sub">${isPre ? 'Multiple Choice Questions · +2 / −0.66 Marking' : 'Analytical Mains Questions · 10 / 15 Marks'}</div>
      <h2>${escHtml(payload.title)}</h2>
    </header>
    ${rowsHtml}
  </section>

  <section class="endcover">
    ${logoSvg.replace('width="46" height="46"', 'width="72" height="72"')}
    <div class="stripe" style="margin:18pt auto;"></div>
    <div class="brand-name" style="font-size:24pt;">Toppercompass</div>
    <div class="brand-tag" style="margin-top:6pt;">Prepare · Practice · Perform.</div>
    <p style="font-size:10pt;color:rgba(255,255,255,0.8);max-width:340pt;margin-top:18pt;line-height:1.5;">
      ${escHtml(payload.title)} · ${payload.items.length} questions compiled on ${compiledOn}.
    </p>
    <div style="margin-top:26pt;padding-top:12pt;border-top:1px solid rgba(255,255,255,0.22);font-size:8.5pt;letter-spacing:0.18em;color:rgba(255,255,255,0.68);text-transform:uppercase;">
      Revise · Test · Analyse · Succeed
    </div>
  </section>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.parentNode?.removeChild(iframe), 2000);
  }, 350);
}
