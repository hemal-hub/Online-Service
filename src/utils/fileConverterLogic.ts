export type PdfPageMode = 'a4-portrait' | 'a4-landscape' | 'fit-image';
export type PdfImageFitMode = 'contain' | 'cover';

export interface PdfImagePlacement {
  pageWidthPt: number;
  pageHeightPt: number;
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

const MM_TO_PT = 72 / 25.4;
const A4_W_PT = 210 * MM_TO_PT;
const A4_H_PT = 297 * MM_TO_PT;

/**
 * Computes exact page dimensions and centered image placement in PDF points
 * without distorting aspect ratio.
 */
export function computeImagePdfPlacement(
  imgW: number,
  imgH: number,
  pageMode: PdfPageMode,
  marginMm: number,
  fitMode: PdfImageFitMode = 'contain'
): PdfImagePlacement {
  const safeW = Math.max(1, imgW);
  const safeH = Math.max(1, imgH);
  const marginPt = Math.max(0, Math.min(40, marginMm)) * MM_TO_PT;

  if (pageMode === 'fit-image') {
    // 1 px = 0.75 pt (96 DPI standard) scaled cleanly with optional margin
    const imgWPt = safeW * 0.75;
    const imgHPt = safeH * 0.75;
    return {
      pageWidthPt: imgWPt + marginPt * 2,
      pageHeightPt: imgHPt + marginPt * 2,
      drawX: marginPt,
      drawY: marginPt,
      drawW: imgWPt,
      drawH: imgHPt,
    };
  }

  const pageWidthPt = pageMode === 'a4-landscape' ? A4_H_PT : A4_W_PT;
  const pageHeightPt = pageMode === 'a4-landscape' ? A4_W_PT : A4_H_PT;
  const availW = Math.max(10, pageWidthPt - marginPt * 2);
  const availH = Math.max(10, pageHeightPt - marginPt * 2);

  const scale =
    fitMode === 'cover'
      ? Math.max(availW / safeW, availH / safeH)
      : Math.min(availW / safeW, availH / safeH);

  const drawW = safeW * scale;
  const drawH = safeH * scale;
  const drawX = (pageWidthPt - drawW) / 2;
  const drawY = (pageHeightPt - drawH) / 2;

  return { pageWidthPt, pageHeightPt, drawX, drawY, drawW, drawH };
}

/**
 * Scales dimensions proportionally so neither side exceeds maxDim.
 * Pass maxDim <= 0 to preserve original dimensions.
 */
export function computeScaledDimensions(
  w: number,
  h: number,
  maxDim: number
): { width: number; height: number } {
  const sw = Math.max(1, Math.round(w));
  const sh = Math.max(1, Math.round(h));
  if (!Number.isFinite(maxDim) || maxDim <= 0) {
    return { width: sw, height: sh };
  }
  const longest = Math.max(sw, sh);
  if (longest <= maxDim) {
    return { width: sw, height: sh };
  }
  const ratio = maxDim / longest;
  return {
    width: Math.max(1, Math.round(sw * ratio)),
    height: Math.max(1, Math.round(sh * ratio)),
  };
}

export function sanitizeOutputBaseName(fileName: string, fallback = 'converted'): string {
  const stripped = fileName.replace(/\.[^.]+$/, '').trim();
  const clean = stripped.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, '_');
  return clean || fallback;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const b64 = dataUrl.split(',')[1] || '';
  return Math.round((b64.length * 3) / 4);
}

export function formatFileSizeKb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}
