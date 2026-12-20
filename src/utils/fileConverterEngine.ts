import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { loadImageElement } from './bgRemovalEngine';
import {
  computeImagePdfPlacement,
  computeScaledDimensions,
  estimateDataUrlBytes,
  PdfImageFitMode,
  PdfPageMode,
} from './fileConverterLogic';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ConvertedJpgResult {
  dataUrl: string;
  bytes: number;
  width: number;
  height: number;
}

export interface RenderedPdfPageJpg extends ConvertedJpgResult {
  pageNumber: number;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Converts any browser-decodable image (PNG, WEBP, GIF, BMP, SVG, AVIF, JPEG, etc.)
 * into a crisp JPG data URL with configurable background fill for transparency.
 */
export async function convertAnyImageToJpg(
  srcDataUrl: string,
  options: {
    quality: number; // 10..100
    bgHex?: string;
    maxDim?: number; // 0 = original size
  }
): Promise<ConvertedJpgResult> {
  const img = await loadImageElement(srcDataUrl);
  const { width, height } = computeScaledDimensions(img.width, img.height, options.maxDim || 0);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');

  ctx.fillStyle = options.bgHex || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const q = Math.max(0.1, Math.min(1, (options.quality || 90) / 100));
  const dataUrl = canvas.toDataURL('image/jpeg', q);
  return {
    dataUrl,
    bytes: estimateDataUrlBytes(dataUrl),
    width,
    height,
  };
}

/**
 * Packs one or more images (any format) into a single clean PDF file.
 */
export async function convertImagesToPdfBytes(
  images: Array<{ dataUrl: string }>,
  options: {
    pageMode: PdfPageMode;
    marginMm: number;
    fitMode: PdfImageFitMode;
    quality: number; // 40..100
  }
): Promise<Uint8Array> {
  if (images.length === 0) throw new Error('অন্তত একটি ছবি যোগ করুন।');
  const pdfDoc = await PDFDocument.create();

  for (const item of images) {
    // Normalize any image format (PNG/WEBP/GIF/BMP/SVG/AVIF/JPG) to clean JPEG bytes
    const jpg = await convertAnyImageToJpg(item.dataUrl, {
      quality: options.quality,
      bgHex: '#FFFFFF',
      maxDim: 0,
    });
    const jpgBytes = dataUrlToBytes(jpg.dataUrl);
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    const placement = computeImagePdfPlacement(
      jpg.width,
      jpg.height,
      options.pageMode,
      options.marginMm,
      options.fitMode
    );

    const page = pdfDoc.addPage([placement.pageWidthPt, placement.pageHeightPt]);
    page.drawImage(embedded, {
      x: placement.drawX,
      y: placement.drawY,
      width: placement.drawW,
      height: placement.drawH,
    });
  }

  return pdfDoc.save();
}

/**
 * Renders every page of a PDF ArrayBuffer to crisp JPG images locally via pdfjs-dist.
 */
export async function renderPdfPagesToJpg(
  pdfBuffer: ArrayBuffer,
  options: {
    dpi: number; // 120..300
    quality: number; // 40..100
    onProgress?: (current: number, total: number) => void;
  }
): Promise<RenderedPdfPageJpg[]> {
  const safeCopy = pdfBuffer.slice(0);
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(safeCopy) });
  const pdf = await loadingTask.promise;
  const total = pdf.numPages;
  const scale = Math.max(1, Math.min(4.2, (options.dpi || 180) / 72));
  const q = Math.max(0.4, Math.min(1, (options.quality || 90) / 100));

  const results: RenderedPdfPageJpg[] = [];
  for (let p = 1; p <= total; p++) {
    options.onProgress?.(p, total);
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale });
    const cw = Math.max(1, Math.round(viewport.width));
    const ch = Math.max(1, Math.round(viewport.height));

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cw, ch);

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', q);
    results.push({
      pageNumber: p,
      dataUrl,
      bytes: estimateDataUrlBytes(dataUrl),
      width: cw,
      height: ch,
    });
  }

  return results;
}

export function isPdfPasswordError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; message?: string; code?: number };
  return (
    e.name === 'PasswordException' ||
    e.code === 1 ||
    e.code === 2 ||
    /password/i.test(e.message || '')
  );
}

/**
 * Reads page count from any PDF (standard, owner-restricted, or non-standard xref).
 * Uses pdf-lib first, falling back seamlessly to pdfjs-dist.
 */
export async function getPdfPageCountSmart(buffer: ArrayBuffer): Promise<number> {
  try {
    const doc = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
    if (!doc.isEncrypted) {
      return doc.getPageCount();
    }
  } catch {
    // Fall through to pdfjs-dist which handles owner-encrypted and quirky PDFs reliably
  }

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
  const pdf = await loadingTask.promise;
  return pdf.numPages;
}

/**
 * Rebuilds selected pages of an encrypted/quirky PDF into an unlocked pdf-lib document
 * at crisp 200 DPI preserving the exact original page sizes (in PDF points).
 */
async function appendPdfPagesViaPdfJs(
  targetDoc: PDFDocument,
  buffer: ArrayBuffer,
  zeroBasedIndices?: number[]
): Promise<void> {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
  const pdf = await loadingTask.promise;
  const indices = zeroBasedIndices
    ? zeroBasedIndices.filter((i) => i >= 0 && i < pdf.numPages)
    : Array.from({ length: pdf.numPages }, (_, i) => i);

  for (const idx of indices) {
    const page = await pdf.getPage(idx + 1);
    const baseVp = page.getViewport({ scale: 1 });
    // Render crisp ~200 DPI (200 / 72 ≈ 2.77x), clamped reasonably for huge posters
    const maxRenderPx = 2800;
    const scale = Math.min(2.77, maxRenderPx / Math.max(baseVp.width, baseVp.height));
    const vp = page.getViewport({ scale: Math.max(1.2, scale) });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

    const jpgUrl = canvas.toDataURL('image/jpeg', 0.9);
    const jpgImg = await targetDoc.embedJpg(dataUrlToBytes(jpgUrl));
    const outPage = targetDoc.addPage([baseVp.width, baseVp.height]);
    outPage.drawImage(jpgImg, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
  }
}

/**
 * Merges multiple PDF buffers losslessly via pdf-lib, automatically falling back to
 * crisp pdfjs-dist page reconstruction for owner-encrypted / quirky PDFs.
 */
export async function mergePdfBuffersSmart(buffers: ArrayBuffer[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const buf of buffers) {
    let copiedLosslessly = false;
    try {
      const src = await PDFDocument.load(buf.slice(0), { ignoreEncryption: true });
      if (!src.isEncrypted) {
        const copied = await merged.copyPages(src, src.getPageIndices());
        for (const page of copied) merged.addPage(page);
        copiedLosslessly = true;
      }
    } catch {
      copiedLosslessly = false;
    }
    if (!copiedLosslessly) {
      await appendPdfPagesViaPdfJs(merged, buf);
    }
  }
  return merged.save();
}

/**
 * Extracts selected zero-based pages from any PDF (including owner-restricted / quirky PDFs).
 */
export async function extractPdfPagesSmart(
  buffer: ArrayBuffer,
  zeroBasedIndices: number[]
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  let copiedLosslessly = false;
  try {
    const src = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
    if (!src.isEncrypted) {
      const valid = zeroBasedIndices.filter((i) => i >= 0 && i < src.getPageCount());
      const copied = await out.copyPages(src, valid);
      for (const page of copied) out.addPage(page);
      copiedLosslessly = true;
    }
  } catch {
    copiedLosslessly = false;
  }
  if (!copiedLosslessly) {
    await appendPdfPagesViaPdfJs(out, buffer, zeroBasedIndices);
  }
  return out.save();
}

/**
 * Bundles multiple dataUrl images into a single downloadable ZIP file.
 */
export async function createZipFromDataUrls(
  files: Array<{ fileName: string; dataUrl: string }>
): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const f of files) {
    zip.file(f.fileName, dataUrlToBytes(f.dataUrl));
  }
  return zip.generateAsync({ type: 'uint8array' });
}
