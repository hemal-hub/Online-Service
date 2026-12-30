export type PrintOrientation = 'portrait' | 'landscape';
export type PrintPaperSize = 'a4' | 'legal';

const DYNAMIC_STYLE_ID = 'mbc-dynamic-page-orientation';

/**
 * Synchronously injects the exact @page orientation and paper size rule before printing
 * so A4 landscape vouchers, A4 portrait CVs, and Legal portrait madrasa sheets match their paper.
 */
export function applyPrintOrientation(
  orientation: PrintOrientation,
  paperSize: PrintPaperSize = 'a4'
): void {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById(DYNAMIC_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DYNAMIC_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  const baseShort = paperSize === 'legal' ? '215.9mm' : '210mm';
  const baseLong = paperSize === 'legal' ? '355.6mm' : '297mm';
  const cssPaper = paperSize === 'legal' ? 'legal' : 'A4';
  const pageWidth = orientation === 'landscape' ? baseLong : baseShort;
  const pageHeight = orientation === 'landscape' ? baseShort : baseLong;

  styleEl.textContent = `
    @media print {
      @page {
        size: ${cssPaper} ${orientation};
        margin: 0;
      }
      .print-only-container {
        width: ${pageWidth} !important;
      }
      .print-page {
        width: ${pageWidth} !important;
        height: ${pageHeight} !important;
        max-height: ${pageHeight} !important;
      }
    }
  `;
}

/**
 * Triggers native browser print synchronously inside a user click gesture.
 * Returns a Promise that resolves to `true` if the print dialog opened
 * (`beforeprint` fired or `window.print()` blocked the main thread),
 * or `false` if the host iframe sandbox silently blocked `window.print()`.
 */
export function triggerNativePrint(
  orientation: PrintOrientation,
  paperSize: PrintPaperSize = 'a4'
): Promise<boolean> {
  applyPrintOrientation(orientation, paperSize);

  return new Promise((resolve) => {
    let dialogTriggered = false;
    const startTime = performance.now();

    const onBeforePrint = () => {
      dialogTriggered = true;
    };

    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    try {
      // Synchronous call preserves browser user-gesture activation
      window.print();
    } catch {
      window.removeEventListener('beforeprint', onBeforePrint);
      resolve(false);
      return;
    }

    const elapsed = performance.now() - startTime;
    // In real browsers, window.print() blocks the JS thread while the dialog is open (> 200ms)
    // or fires `beforeprint` immediately. In sandboxed iframes without allow-modals,
    // window.print() returns in < 10ms without firing `beforeprint`.
    if (dialogTriggered || elapsed > 180) {
      window.removeEventListener('beforeprint', onBeforePrint);
      resolve(true);
      return;
    }

    window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBeforePrint);
      resolve(dialogTriggered);
    }, 220);
  });
}

/**
 * Escapes untrusted text for safe insertion into HTML element bodies and quoted attributes.
 */
export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Only allows https/http or same-origin relative stylesheet URLs.
 */
export function isSafeStylesheetHref(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('./') || trimmed.startsWith('../')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Prevents premature closing of inline <style> blocks in exported HTML.
 */
export function sanitizeStyleText(rawCss: string): string {
  return String(rawCss).replace(/<\/style/gi, '<\\/style');
}

const BLOCKED_PRINT_TAGS = ['script', 'iframe', 'object', 'embed', 'meta', 'link', 'base', 'form'];

function isSafePrintMediaUrl(rawValue: string): boolean {
  const trimmed = rawValue.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) return false;
  if (lower.startsWith('data:')) {
    return /^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(lower);
  }
  return true;
}

/**
 * Clones the printable DOM container and strips active tags, inline event handlers,
 * and unsafe URL schemes before embedding into a downloadable standalone HTML file.
 */
function sanitizePrintableClone(container: Element): string {
  const clone = container.cloneNode(true) as HTMLElement;
  BLOCKED_PRINT_TAGS.forEach((tag) => {
    clone.querySelectorAll(tag).forEach((el) => el.remove());
  });
  clone.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        return;
      }
      if (
        (name === 'href' || name === 'src' || name === 'xlink:href' || name === 'action') &&
        !isSafePrintMediaUrl(attr.value)
      ) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return clone.innerHTML;
}

/**
 * Collects all active stylesheets (inline <style> and external <link rel="stylesheet">)
 * to assemble a 100% self-contained, pixel-identical printable A4 HTML file.
 */
function collectStylesMarkup(): string {
  const parts: string[] = [];
  const headNodes = document.querySelectorAll('link[rel="stylesheet"], style');

  headNodes.forEach((node) => {
    if (node.tagName === 'LINK') {
      const href = (node as HTMLLinkElement).href;
      if (href && isSafeStylesheetHref(href)) {
        parts.push(`<link rel="stylesheet" href="${escapeHtml(href)}" />`);
      }
    } else if (node.tagName === 'STYLE') {
      const text = node.textContent || '';
      if (text.trim()) {
        parts.push(`<style>${sanitizeStyleText(text)}</style>`);
      }
    }
  });

  return parts.join('\n');
}

/**
 * Downloads a standalone, print-ready A4 HTML document (with built-in Print button & exact @page CSS).
 * Works reliably even inside sandboxed iframes where window.print() is restricted.
 */
export function downloadPrintableHtml(
  containerSelector: string,
  filenameBase: string,
  documentTitle: string,
  orientation: PrintOrientation,
  paperSize: PrintPaperSize = 'a4'
): boolean {
  const container = document.querySelector(containerSelector);
  if (!container) return false;

  const baseShort = paperSize === 'legal' ? '215.9mm' : '210mm';
  const baseLong = paperSize === 'legal' ? '355.6mm' : '297mm';
  const cssPaper = paperSize === 'legal' ? 'legal' : 'A4';
  const pageWidth = orientation === 'landscape' ? baseLong : baseShort;
  const pageHeight = orientation === 'landscape' ? baseShort : baseLong;
  const stylesMarkup = collectStylesMarkup();
  const safeTitle = escapeHtml(documentTitle);
  const safePrintableMarkup = sanitizePrintableClone(container);

  const html = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <title>${safeTitle}</title>
  ${stylesMarkup}
  <style>
    @page { size: ${cssPaper} ${orientation}; margin: 0; }
    body {
      margin: 0;
      padding: 24px 0 48px;
      background: #e2e8f0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .standalone-toolbar {
      position: sticky;
      top: 12px;
      z-index: 50;
      background: #0f172a;
      color: #ffffff;
      padding: 10px 18px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      gap: 14px;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25);
      font-family: 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif;
      font-size: 13px;
    }
    .standalone-toolbar button {
      background: #2563eb;
      color: #ffffff;
      border: none;
      padding: 8px 16px;
      border-radius: 7px;
      font-weight: 600;
      cursor: pointer;
      font-size: 13px;
    }
    .standalone-toolbar button:hover {
      background: #1d4ed8;
    }
    .standalone-print-root {
      display: block !important;
    }
    .standalone-print-root .print-page {
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
      margin-bottom: 24px;
    }
    @media print {
      body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        display: block !important;
      }
      .standalone-toolbar {
        display: none !important;
      }
      .standalone-print-root {
        width: ${pageWidth} !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .standalone-print-root .print-page {
        width: ${pageWidth} !important;
        height: ${pageHeight} !important;
        max-height: ${pageHeight} !important;
        margin: 0 !important;
        box-shadow: none !important;
        page-break-after: always !important;
        break-after: page !important;
      }
      .standalone-print-root .print-page:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  </style>
</head>
<body>
  <div class="standalone-toolbar">
    <span>${safeTitle} (${paperSize === 'legal' ? 'Legal' : 'A4'} ${orientation === 'landscape' ? 'Landscape' : 'Portrait'})</span>
    <button type="button" id="standalone-print-btn">এখনই প্রিন্ট করুন (Ctrl+P)</button>
  </div>
  <div class="standalone-print-root">
    ${safePrintableMarkup}
  </div>
  <script>
    (function () {
      var btn = document.getElementById('standalone-print-btn');
      if (btn) {
        btn.addEventListener('click', function () { window.print(); });
      }
      window.addEventListener('load', function () {
        setTimeout(function () { window.print(); }, 300);
      });
    })();
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]/g, '_');
  link.href = url;
  link.download = `${safeName}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
