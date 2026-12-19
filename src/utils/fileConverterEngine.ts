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
