import { PDFDocument } from 'pdf-lib';
import { PosInvoice, ShopProfile } from '../types';
import { BusinessReportSummary } from './businessLogic';
import { formatDisplayDate, formatTaka } from './documentLogic';

export function parsePageRangeExpression(expr: string, totalPages: number): number[] {
  if (!expr.trim() || totalPages <= 0) return [];
  const selected = new Set<number>();
  const parts = expr.split(',').map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [rawStart, rawEnd] = part.split('-').map((s) => parseInt(s.trim(), 10));
      if (Number.isFinite(rawStart) && Number.isFinite(rawEnd)) {
        const start = Math.max(1, Math.min(rawStart, rawEnd));
        const end = Math.min(totalPages, Math.max(rawStart, rawEnd));
        for (let p = start; p <= end; p++) {
          selected.add(p - 1);
        }
      }
    } else {
      const pageNum = parseInt(part, 10);
      if (Number.isFinite(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
        selected.add(pageNum - 1);
      }
    }
  }

  return Array.from(selected).sort((a, b) => a - b);
}

export async function getPdfPageCount(buffer: ArrayBuffer): Promise<number> {
  const doc = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfBuffers(buffers: ArrayBuffer[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const buf of buffers) {
    const src = await PDFDocument.load(buf.slice(0), { ignoreEncryption: true });
    const copiedPages = await merged.copyPages(src, src.getPageIndices());
    for (const page of copiedPages) {
      merged.addPage(page);
    }
  }
  return merged.save();
}

export async function extractPdfPages(
  buffer: ArrayBuffer,
  zeroBasedIndices: number[]
): Promise<Uint8Array> {
  const src = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const validIndices = zeroBasedIndices.filter((i) => i >= 0 && i < src.getPageCount());
  const copied = await out.copyPages(src, validIndices);
  for (const page of copied) {
    out.addPage(page);
  }
  return out.save();
}

export function triggerBinaryDownload(bytes: Uint8Array, filename: string, mime = 'application/pdf'): void {
  if (typeof document === 'undefined') return;
  const copy = new Uint8Array(bytes);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Renders an A4 raster canvas (preserving full Bengali + Taka typography cleanly)
 * and embeds it into a genuine A4 PDF document using pdf-lib.
 */
async function canvasToA4PdfBytes(
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): Promise<Uint8Array> {
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  drawFn(ctx, width, height);

  const pngDataUrl = canvas.toDataURL('image/png');
  const pngResp = await fetch(pngDataUrl);
  const pngBytes = await pngResp.arrayBuffer();

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const pngImage = await pdfDoc.embedPng(pngBytes);
  page.drawImage(pngImage, {
    x: 0,
    y: 0,
    width: 595.28,
    height: 841.89,
  });
  return pdfDoc.save();
}

export async function generatePosInvoicePdfBytes(
  invoice: PosInvoice,
  shop: ShopProfile
): Promise<Uint8Array> {
  return canvasToA4PdfBytes((ctx, w) => {
    const fontSans = `'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`;

    // Header band
    ctx.fillStyle = '#0B162C';
    ctx.fillRect(0, 0, w, 200);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 34px ${fontSans}`;
    ctx.fillText(shop.name || 'Hemal Online Service', 72, 82);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 20px ${fontSans}`;
    ctx.fillText(`${shop.address || ''} · ${shop.phone || ''}`, 72, 122);
    ctx.fillText(shop.tagline || '', 72, 156);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#E8C87A';
    ctx.font = `700 28px ${fontSans}`;
    ctx.fillText('SALES INVOICE', w - 72, 82);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 20px ${fontSans}`;
    ctx.fillText(`#${invoice.invoiceNo}`, w - 72, 120);
    ctx.fillText(`তারিখ: ${formatDisplayDate(invoice.date)}`, w - 72, 154);
    ctx.textAlign = 'left';

    // Customer & Meta
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(72, 236, w - 144, 130);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 236, w - 144, 130);

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 22px ${fontSans}`;
    ctx.fillText(`গ্রাহক: ${invoice.customerName}`, 96, 280);
    ctx.fillStyle = '#475569';
    ctx.font = `500 19px ${fontSans}`;
    ctx.fillText(`মোবাইল: ${invoice.customerPhone || '—'}`, 96, 316);
    ctx.fillText(`ঠিকানা: ${invoice.customerAddress || '—'}`, 96, 348);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1E3A8A';
    ctx.font = `700 20px ${fontSans}`;
    ctx.fillText(`পেমেন্ট: ${invoice.paymentMethod}`, w - 96, 280);
    ctx.fillStyle = invoice.dueAmount > 0 ? '#B91C1C' : '#047857';
    ctx.fillText(
      invoice.dueAmount > 0 ? `বকেয়া: ${formatTaka(invoice.dueAmount)}` : 'পরিশোধিত (PAID)',
      w - 96,
      318
    );
    ctx.textAlign = 'left';

    // Table Header
    let y = 410;
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(72, y, w - 144, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 19px ${fontSans}`;
    ctx.fillText('নং', 92, y + 33);
    ctx.fillText('পণ্য / সেবার বিবরণ', 160, y + 33);
    ctx.textAlign = 'right';
    ctx.fillText('পরিমাণ', 800, y + 33);
    ctx.fillText('দর', 960, y + 33);
    ctx.fillText('মোট', w - 92, y + 33);
    ctx.textAlign = 'left';

    y += 52;
    const activeItems = invoice.items.filter((i) => i.name.trim());
    activeItems.forEach((item, idx) => {
      if (y > 1420) return;
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(72, y, w - 144, 52);
      ctx.strokeStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(72, y + 52);
      ctx.lineTo(w - 72, y + 52);
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = `500 19px ${fontSans}`;
      ctx.fillText(String(idx + 1).padStart(2, '0'), 92, y + 33);
      ctx.fillText(item.name.slice(0, 48), 160, y + 33);
      ctx.textAlign = 'right';
      ctx.fillText(String(item.qty), 800, y + 33);
      ctx.fillText(formatTaka(item.unitPrice), 960, y + 33);
      ctx.font = `700 19px ${fontSans}`;
      ctx.fillText(formatTaka(item.total), w - 92, y + 33);
      ctx.textAlign = 'left';
      y += 52;
    });

    // Totals summary box
    const boxTop = Math.max(y + 40, 1280);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(w - 500, boxTop, 428, 220);
    ctx.strokeStyle = '#CBD5E1';
    ctx.strokeRect(w - 500, boxTop, 428, 220);

    const drawRow = (label: string, val: string, rowY: number, bold = false, color = '#0F172A') => {
      ctx.fillStyle = '#475569';
      ctx.font = `${bold ? '700' : '500'} 20px ${fontSans}`;
      ctx.fillText(label, w - 476, rowY);
      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.font = `700 21px ${fontSans}`;
      ctx.fillText(val, w - 96, rowY);
      ctx.textAlign = 'left';
    };

    drawRow('উপ-মোট:', formatTaka(invoice.subtotal), boxTop + 42);
    drawRow('ছাড় (Discount):', formatTaka(invoice.discount), boxTop + 80);
    drawRow(`ভ্যাট/ট্যাক্স (${invoice.taxPercent}%):`, formatTaka(invoice.taxAmount), boxTop + 118);
    drawRow('সর্বমোট বিল:', formatTaka(invoice.grandTotal), boxTop + 158, true, '#1E3A8A');
    drawRow(
      'পরিশোধ / বকেয়া:',
      `${formatTaka(invoice.paidAmount)} / ${formatTaka(invoice.dueAmount)}`,
      boxTop + 196,
      true,
      invoice.dueAmount > 0 ? '#B91C1C' : '#047857'
    );

    // Footer
    ctx.fillStyle = '#64748B';
    ctx.font = `500 18px ${fontSans}`;
    ctx.fillText(shop.footerNote || 'ধন্যবাদ! আবার আসবেন।', 72, 1660);
  });
}

export async function generateBusinessReportPdfBytes(
  report: BusinessReportSummary,
  shopName: string
): Promise<Uint8Array> {
  return canvasToA4PdfBytes((ctx, w) => {
    const fontSans = `'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`;

    ctx.fillStyle = '#0B162C';
    ctx.fillRect(0, 0, w, 180);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 32px ${fontSans}`;
    ctx.fillText(shopName || 'Hemal Online Service', 72, 74);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 21px ${fontSans}`;
    const rangeLabel =
      report.range === 'daily' ? 'দৈনিক রিপোর্ট' : report.range === 'weekly' ? 'সাপ্তাহিক রিপোর্ট' : 'মাসিক রিপোর্ট';
    ctx.fillText(`${rangeLabel} (${report.startDate} — ${report.endDate})`, 72, 122);

    const kpis = [
      { label: 'মোট বিক্রয় / আয়', value: formatTaka(report.totalRevenue), color: '#1E3A8A' },
      { label: 'মোট আদায়', value: formatTaka(report.collectedAmount), color: '#047857' },
      { label: 'বকেয়া পাওনা', value: formatTaka(report.dueAmount), color: '#B45309' },
      { label: 'মোট খরচ', value: formatTaka(report.totalExpenses), color: '#B91C1C' },
      {
        label: 'নিট লাভ / ক্ষতি (Net Profit)',
        value: formatTaka(report.netProfit),
        color: report.netProfit >= 0 ? '#047857' : '#B91C1C',
      },
      { label: 'মোট অর্ডার সংখ্যা', value: String(report.orderCount), color: '#0F172A' },
    ];

    let y = 240;
    kpis.forEach((k, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 72 + col * 556;
      const top = y + row * 124;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(x, top, 536, 104);
      ctx.strokeStyle = '#CBD5E1';
      ctx.strokeRect(x, top, 536, 104);

      ctx.fillStyle = '#475569';
      ctx.font = `600 19px ${fontSans}`;
      ctx.fillText(k.label, x + 24, top + 38);
      ctx.fillStyle = k.color;
      ctx.font = `700 28px ${fontSans}`;
      ctx.fillText(k.value, x + 24, top + 82);
    });

    y = 650;
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 24px ${fontSans}`;
    ctx.fillText('আয়ের উৎস বিশ্লেষণ (Revenue Breakdown)', 72, y);
    y += 28;
    const rows = [
      ['প্রিমিয়াম ভাউচার বিক্রি', formatTaka(report.voucherRevenue)],
      ['POS ইনভয়েস বিক্রি', formatTaka(report.invoiceRevenue)],
      ['প্রিন্ট ও স্ক্যান অর্ডার', formatTaka(report.printOrderRevenue)],
      ['সর্বমোট আয়', formatTaka(report.totalRevenue)],
      ['মোট পরিচালনা খরচ', formatTaka(report.totalExpenses)],
      ['নিট লাভ / ক্ষতি', formatTaka(report.netProfit)],
    ];
    rows.forEach(([label, val], idx) => {
      const rowY = y + idx * 54;
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(72, rowY, w - 144, 54);
      ctx.strokeStyle = '#E2E8F0';
      ctx.strokeRect(72, rowY, w - 144, 54);
      ctx.fillStyle = '#0F172A';
      ctx.font = `${idx >= 3 ? '700' : '500'} 20px ${fontSans}`;
      ctx.fillText(label, 96, rowY + 34);
      ctx.textAlign = 'right';
      ctx.fillText(val, w - 96, rowY + 34);
      ctx.textAlign = 'left';
    });
  });
}
