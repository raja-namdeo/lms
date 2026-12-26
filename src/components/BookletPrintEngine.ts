// Isolated A4 HTML Print Engine — guarantees downloaded PDF matches the preview 1:1
// Runs inside a clean hidden iframe with zero React/Tailwind/flex/sticky interference.

export interface PrintOptions {
  title: string;
  cols: 1 | 2;
  fontStyle: 'hand' | 'serif';
  density: 'dense' | 'comfortable';
  paperHex: string;
}

export async function printBookletElement(sourceEl: HTMLElement, opts: PrintOptions): Promise<void> {
  // Clone the rendered preview stage and force all collapsible <details> open
  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.tc-pdf-page-label, .tc-no-print, .tc-booklet-footer').forEach(el => el.remove());
  clone.querySelectorAll('details').forEach(d => {
    d.setAttribute('open', 'true');
  });

  // Remove preview-only transforms/zoom
  clone.style.transform = 'none';
  clone.style.zoom = '1';

  const fontStack =
    opts.fontStyle === 'hand'
      ? "'Patrick Hand', 'Literata', cursive"
      : "'Literata', Georgia, serif";

  const bodySize = opts.density === 'dense' ? '8.4pt' : '10pt';
  const bodyLead = opts.density === 'dense' ? '1.36' : '1.52';

  const css = `
    @page {
      size: A4 portrait;
      margin: 9mm 9mm 12mm 9mm;
      background: ${opts.paperHex};
      @top-left { content: none; }
      @top-right { content: none; }
      @bottom-left {
        content: string(tc-doc-title);
        font-family: 'Inter', system-ui, sans-serif;
        font-size: 7pt;
        color: #475569;
        border-top: 0.5pt solid #cbd5e1;
        padding-top: 2pt;
        width: 100%;
      }
      @bottom-right {
        content: 'Page ' counter(page) ' of ' counter(pages);
        font-family: 'Inter', system-ui, sans-serif;
        font-size: 7pt;
        font-weight: 700;
        color: #0b2545;
        border-top: 0.5pt solid #cbd5e1;
        padding-top: 2pt;
        white-space: nowrap;
      }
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
      width: 210mm;
      height: 296mm;
      padding: 20mm 16mm 18mm;
      background: linear-gradient(155deg, #0b2545 0%, #10325c 62%, #071930 100%) !important;
      color: #ffffff !important;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      break-after: page;
      page-break-after: always;
      overflow: hidden;
      font-family: 'Inter', system-ui, sans-serif;
    }
    .tc-booklet-cover h1 {
      font-family: 'Literata', Georgia, serif;
      font-size: 32pt;
      line-height: 1.15;
      margin: 10pt 0;
      color: #ffffff;
    }
    .tc-booklet-cover p { color: rgba(255,255,255,0.85); font-size: 11pt; line-height: 1.5; }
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
      width: 100%;
      background: ${opts.paperHex};
      padding: 0;
      margin: 0;
      display: block;
      break-before: page;
      page-break-before: always;
      font-family: ${fontStack};
    }
    .tc-booklet-chapter-frame {
      display: block;
      border: 0.6pt solid rgba(11, 37, 69, 0.18);
      padding: 3.5mm 4mm;
      background: ${opts.paperHex};
    }
    .tc-booklet-chapter-title {
      string-set: tc-doc-title attr(data-running-title);
      font-family: ${fontStack};
      font-size: 16pt;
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
      font-size: 10.5pt;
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
      font-size: 7.4pt;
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
      border: 0.5pt solid #cbd5e1;
      border-radius: 3pt;
      padding: 3pt 5pt;
      margin: 3.5pt 0;
      background: #faf8f2;
    }
    details.fold > summary {
      font-weight: 700;
      color: #0b2545;
      margin-bottom: 2pt;
    }
    details.q {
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
      width: 210mm;
      height: 296mm;
      padding: 24mm 20mm;
      background: linear-gradient(155deg, #071930 0%, #10325c 55%, #0b2545 100%) !important;
      color: #ffffff !important;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      break-before: page;
      page-break-before: always;
      overflow: hidden;
      font-family: 'Inter', system-ui, sans-serif;
    }
    .tc-booklet-endcover .text-amber-300 { color: #fcd34d; }
    .tc-booklet-endcover .uppercase { text-transform: uppercase; letter-spacing: 0.16em; }
    .tc-booklet-endcover .border-t { border-top: 1px solid rgba(255,255,255,0.22); padding-top: 14pt; margin-top: 20pt; }
  `;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${opts.title.replace(/</g, '&lt;')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Literata:ital,wght@0,400;0,600;0,700;1,400&family=Patrick+Hand&display=swap" rel="stylesheet">
  <style>${css}</style>
</head>
<body>${clone.innerHTML}</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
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
    const done = () => setTimeout(resolve, 250);
    const fontsReady = (doc as any).fonts?.ready;
    if (fontsReady && typeof fontsReady.then === 'function') {
      Promise.race([fontsReady, new Promise(r => setTimeout(r, 2000))]).then(done);
    } else {
      setTimeout(done, 600);
    }
  });

  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  setTimeout(() => {
    if (iframe.parentNode) document.body.removeChild(iframe);
  }, 1500);
}
