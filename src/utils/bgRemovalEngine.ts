import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import { PDFDocument } from 'pdf-lib';
import {
  applyPhotocopyEnhancement,
  ID_CARD_HEIGHT_MM,
  ID_CARD_WIDTH_MM,
  PhotocopyFilterMode,
  QuadCorners,
  warpRgbaPerspective,
} from './imageGeometry';
import {
  computePhotoSheetLayout,
  getSheetDimensionsMm,
  PhotoSheetItem,
  PhotoSheetSettings,
  PlacedPhotoSlot,
} from './photoSheetLogic';

type AiSegmenterModel = 'multiclass' | 'selfie';

interface LoadedSegmenter {
  segmenter: ImageSegmenter;
  model: AiSegmenterModel;
}

let segmenterPromise: Promise<LoadedSegmenter> | null = null;

/**
 * Lazily loads Google MediaPipe ImageSegmenter in the browser (zero server upload).
 * Prefers `selfie_multiclass_256x256` (class 0 = background, 1–5 = hair/skin/face/clothes/others)
 * for dramatically sharper hair & shoulder separation, falling back to `selfie_segmenter` float16.
 */
async function getBestPortraitSegmenter(): Promise<LoadedSegmenter> {
  if (segmenterPromise) return segmenterPromise;
  segmenterPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm'
    );
    try {
      const multiclass = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
      return { segmenter: multiclass, model: 'multiclass' };
    } catch {
      try {
        const selfie = await ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
        return { segmenter: selfie, model: 'selfie' };
      } catch (err) {
        segmenterPromise = null;
        throw err;
      }
    }
  })();
  return segmenterPromise;
}

function bilinearResampleMask(
  raw: Float32Array,
  mw: number,
  mh: number,
  w: number,
  h: number,
  invert: boolean
): Float32Array {
  if (mw === w && mh === h && raw.length === w * h) {
    const out = new Float32Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      const v = invert ? 1 - raw[i] : raw[i];
      out[i] = v < 0 ? 0 : v > 1 ? 1 : v;
    }
    return out;
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = (y / Math.max(1, h - 1)) * (mh - 1);
    const y0 = Math.floor(sy);
    const y1 = Math.min(mh - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = (x / Math.max(1, w - 1)) * (mw - 1);
      const x0 = Math.floor(sx);
      const x1 = Math.min(mw - 1, x0 + 1);
      const fx = sx - x0;
      const v00 = raw[y0 * mw + x0];
      const v10 = raw[y0 * mw + x1];
      const v01 = raw[y1 * mw + x0];
      const v11 = raw[y1 * mw + x1];
      const val =
        v00 * (1 - fx) * (1 - fy) +
        v10 * fx * (1 - fy) +
        v01 * (1 - fx) * fy +
        v11 * fx * fy;
      const res = invert ? 1 - val : val;
      out[y * w + x] = res < 0 ? 0 : res > 1 ? 1 : res;
    }
  }
  return out;
}

export interface EnhancedSegmentationResult {
  confidence: Float32Array;
  modelUsed: AiSegmenterModel;
}

/**
 * Runs enhanced AI portrait segmentation and returns both the [0..1] foreground
 * confidence array and which model produced it.
 */
export async function runEnhancedAiPortraitSegmentation(
  source: HTMLImageElement | HTMLCanvasElement,
  w: number,
  h: number
): Promise<EnhancedSegmentationResult | null> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(source, 0, 0, w, h);

    const { segmenter, model } = await getBestPortraitSegmenter();
    const result = segmenter.segment(canvas);
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) {
      result.close();
      return null;
    }

    // For multiclass (6 masks: 0=background, 1=hair, 2=body, 3=face, 4=clothes, 5=others),
    // foreground probability = 1 - background_mask gives the sharpest silhouette with hair & accessories.
    const useInvert = model === 'multiclass' && masks.length >= 2;
    const targetMask = useInvert ? masks[0] : masks.length > 1 ? masks[1] : masks[0];
    const copied = bilinearResampleMask(
      targetMask.getAsFloat32Array(),
      targetMask.width,
      targetMask.height,
      w,
      h,
      useInvert
    );

    result.close();

    // Ensure the returned mask confidently detected a foreground subject;
    // otherwise fall back seamlessly to smart color-key cleanup.
    let sum = 0;
    for (let i = 0; i < copied.length; i += 16) sum += copied[i];
    const avg = sum / Math.max(1, Math.ceil(copied.length / 16));
    if (avg < 0.09 || avg > 0.96) return null;

    return { confidence: copied, modelUsed: model };
  } catch {
    return null;
  }
}

/**
 * Backward-compatible helper returning only the confidence Float32Array.
 */
export async function runAiPortraitSegmentation(
  source: HTMLImageElement | HTMLCanvasElement,
  w: number,
  h: number
): Promise<Float32Array | null> {
  const res = await runEnhancedAiPortraitSegmentation(source, w, h);
  return res ? res.confidence : null;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ছবিটি লোড করা যায়নি।'));
    img.src = src;
  });
}

/**
 * Rotates an image data URL by 90° clockwise (delta=1) or counter-clockwise (delta=-1).
 */
export async function rotateImageDataUrl(src: string, delta: 1 | -1): Promise<string> {
  const img = await loadImageElement(src);
  const canvas = document.createElement('canvas');
  canvas.width = img.height;
  canvas.height = img.width;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((delta * Math.PI) / 2);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  return canvas.toDataURL('image/jpeg', 0.94);
}

/**
 * Warps a photo using normalized [0..1] 4-corner coordinates into a high-resolution
 * standard ID card PNG data URL with photocopy enhancement applied.
 */
export async function warpIdCardSideToDataUrl(
  srcDataUrl: string,
  normalizedQuad: QuadCorners,
  mode: PhotocopyFilterMode,
  brightness: number,
  contrast: number,
  outW = 1011, // ~300 DPI for 85.6mm ID-1 card
  outH = 638   // ~300 DPI for 53.98mm ID-1 card
): Promise<string> {
  const img = await loadImageElement(srcDataUrl);
  // Limit huge source images for crisp & instant warping
  const maxDim = 1800;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const sw = Math.max(16, Math.round(img.width * scale));
  const sh = Math.max(16, Math.round(img.height * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = sw;
  srcCanvas.height = sh;
  const sCtx = srcCanvas.getContext('2d');
  if (!sCtx) throw new Error('Canvas 2D unavailable.');
  sCtx.drawImage(img, 0, 0, sw, sh);
  const srcImgData = sCtx.getImageData(0, 0, sw, sh);

  const pxQuad: QuadCorners = [
    { x: normalizedQuad[0].x * (sw - 1), y: normalizedQuad[0].y * (sh - 1) },
    { x: normalizedQuad[1].x * (sw - 1), y: normalizedQuad[1].y * (sh - 1) },
    { x: normalizedQuad[2].x * (sw - 1), y: normalizedQuad[2].y * (sh - 1) },
    { x: normalizedQuad[3].x * (sw - 1), y: normalizedQuad[3].y * (sh - 1) },
  ];

  const safeOutW = Math.max(16, Math.round(outW));
  const safeOutH = Math.max(16, Math.round(outH));
  const warped = warpRgbaPerspective(srcImgData.data, sw, sh, pxQuad, safeOutW, safeOutH);
  const filtered = applyPhotocopyEnhancement(warped, mode, brightness, contrast);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = safeOutW;
  outCanvas.height = safeOutH;
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) throw new Error('Canvas 2D unavailable.');
  if (filtered.length !== safeOutW * safeOutH * 4) {
    throw new Error('Warped image buffer size mismatch.');
  }
  const outImgData = new ImageData(new Uint8ClampedArray(filtered), safeOutW, safeOutH);
  oCtx.putImageData(outImgData, 0, 0);
  return outCanvas.toDataURL('image/png');
}

export interface IdPhotocopyPdfOptions {
  frontDataUrl: string;
  backDataUrl: string;
  copiesPerPage: number; // 1 to 4 sets
  layout: 'side-by-side' | 'stacked';
  showBorder: boolean;
  showLabels: boolean;
  titleText?: string;
}

/**
 * Generates an exact-scale A4 PDF (595.28 × 841.89 pt) where each ID card side
 * prints at genuine ISO ID-1 physical size (85.6mm × 53.98mm).
 */
export async function generateIdCardPhotocopyPdfBytes(
  options: IdPhotocopyPdfOptions
): Promise<Uint8Array> {
  const mmToPt = 72 / 25.4;
  const pageW = 210 * mmToPt; // 595.28 pt
  const pageH = 297 * mmToPt; // 841.89 pt
  const cardW = ID_CARD_WIDTH_MM * mmToPt; // 242.65 pt
  const cardH = ID_CARD_HEIGHT_MM * mmToPt; // 153.01 pt

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([pageW, pageH]);

  const embedDataUrl = async (dataUrl: string) => {
    const resp = await fetch(dataUrl);
    const bytes = await resp.arrayBuffer();
    if (dataUrl.startsWith('data:image/png')) return pdfDoc.embedPng(bytes);
    return pdfDoc.embedJpg(bytes);
  };

  const frontImg = options.frontDataUrl ? await embedDataUrl(options.frontDataUrl) : null;
  const backImg = options.backDataUrl ? await embedDataUrl(options.backDataUrl) : null;

  const { rgb } = await import('pdf-lib');
  const copies = Math.max(1, Math.min(options.layout === 'stacked' ? 2 : 4, options.copiesPerPage));

  if (options.layout === 'side-by-side') {
    const gapX = 12 * mmToPt;
    const gapY = 10 * mmToPt;
    const pairW = frontImg && backImg ? cardW * 2 + gapX : cardW;
    const startX = (pageW - pairW) / 2;
    const totalH = copies * cardH + (copies - 1) * gapY;
    const startTop = (pageH - totalH) / 2;

    for (let r = 0; r < copies; r++) {
      const yPt = pageH - startTop - (r + 1) * cardH - r * gapY;
      if (frontImg) {
        page.drawImage(frontImg, { x: startX, y: yPt, width: cardW, height: cardH });
        if (options.showBorder) {
          page.drawRectangle({
            x: startX,
            y: yPt,
            width: cardW,
            height: cardH,
            borderColor: rgb(0.25, 0.28, 0.34),
            borderWidth: 0.9,
          });
        }
      }
      if (backImg) {
        const bx = frontImg ? startX + cardW + gapX : startX;
        page.drawImage(backImg, { x: bx, y: yPt, width: cardW, height: cardH });
        if (options.showBorder) {
          page.drawRectangle({
            x: bx,
            y: yPt,
            width: cardW,
            height: cardH,
            borderColor: rgb(0.25, 0.28, 0.34),
            borderWidth: 0.9,
          });
        }
      }
    }
  } else {
    // Stacked (classic BD NID photocopy style: Front above Back)
    const gapInside = 8 * mmToPt;
    const gapBetweenSets = 16 * mmToPt;
    const hasBoth = Boolean(frontImg && backImg);
    const setH = hasBoth ? cardH * 2 + gapInside : cardH;
    const totalH = copies * setH + (copies - 1) * gapBetweenSets;
    const startX = (pageW - cardW) / 2;
    const startTop = (pageH - totalH) / 2;

    for (let s = 0; s < copies; s++) {
      const setTop = startTop + s * (setH + gapBetweenSets);
      if (frontImg) {
        const fy = pageH - setTop - cardH;
        page.drawImage(frontImg, { x: startX, y: fy, width: cardW, height: cardH });
        if (options.showBorder) {
          page.drawRectangle({
            x: startX,
            y: fy,
            width: cardW,
            height: cardH,
            borderColor: rgb(0.25, 0.28, 0.34),
            borderWidth: 0.9,
          });
        }
      }
      if (backImg) {
        const offsetY = frontImg ? cardH + gapInside : 0;
        const by = pageH - setTop - offsetY - cardH;
        page.drawImage(backImg, { x: startX, y: by, width: cardW, height: cardH });
        if (options.showBorder) {
          page.drawRectangle({
            x: startX,
            y: by,
            width: cardW,
            height: cardH,
            borderColor: rgb(0.25, 0.28, 0.34),
            borderWidth: 0.9,
          });
        }
      }
    }
  }

  return pdfDoc.save();
}

async function dataUrlToPngBytesForPdf(dataUrl: string): Promise<Uint8Array> {
  if (dataUrl.startsWith('data:image/png')) {
    const b64 = dataUrl.split(',')[1] || '';
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const img = await loadImageElement(dataUrl);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0);
  const pngUrl = c.toDataURL('image/png');
  const b64 = pngUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Generates an exact-scale multi-page A4 PDF (210 × 297 mm) containing all queued
 * photos at their true millimeter dimensions (e.g. 45 × 55 mm passport size).
 */
export async function generatePhotoSheetPdfBytes(
  items: PhotoSheetItem[],
  settings: PhotoSheetSettings
): Promise<Uint8Array> {
  const layout = computePhotoSheetLayout(items, settings);
  if (layout.pages.length === 0) {
    throw new Error('কোনো ছবি যোগ করা হয়নি।');
  }

  const mmToPt = 72 / 25.4;
  const pageW = layout.pageWidthMm * mmToPt;
  const pageH = layout.pageHeightMm * mmToPt;

  const pdfDoc = await PDFDocument.create();
  const { rgb } = await import('pdf-lib');

  // Cache embedded images by itemId so repeated copies don't bloat PDF file size!
  const embeddedCache = new Map<string, Awaited<ReturnType<typeof pdfDoc.embedPng>>>();
  for (const item of items) {
    if (!item.dataUrl || embeddedCache.has(item.id)) continue;
    const isJpeg = item.dataUrl.startsWith('data:image/jpeg') || item.dataUrl.startsWith('data:image/jpg');
    if (isJpeg) {
      const b64 = item.dataUrl.split(',')[1] || '';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      embeddedCache.set(item.id, await pdfDoc.embedJpg(bytes));
    } else {
      const pngBytes = await dataUrlToPngBytesForPdf(item.dataUrl);
      embeddedCache.set(item.id, await pdfDoc.embedPng(pngBytes));
    }
  }

  for (const slots of layout.pages) {
    const page = pdfDoc.addPage([pageW, pageH]);
    for (const slot of slots) {
      const img = embeddedCache.get(slot.itemId);
      if (!img) continue;
      const xPt = slot.xMm * mmToPt;
      const wPt = slot.widthMm * mmToPt;
      const hPt = slot.heightMm * mmToPt;
      const yPt = pageH - (slot.yMm + slot.heightMm) * mmToPt;
      page.drawImage(img, { x: xPt, y: yPt, width: wPt, height: hPt });
      if (settings.showBorder) {
        page.drawRectangle({
          x: xPt,
          y: yPt,
          width: wPt,
          height: hPt,
          borderColor: rgb(0.35, 0.4, 0.48),
          borderWidth: 0.6,
        });
      }
      if (settings.showCutGuides) {
        const tick = 2.2 * mmToPt;
        const c = rgb(0.55, 0.6, 0.68);
        const w = 0.45;
        // subtle corner tick marks around each photo
        page.drawLine({ start: { x: xPt - tick, y: yPt }, end: { x: xPt - 0.5, y: yPt }, thickness: w, color: c });
        page.drawLine({ start: { x: xPt + wPt + 0.5, y: yPt }, end: { x: xPt + wPt + tick, y: yPt }, thickness: w, color: c });
        page.drawLine({ start: { x: xPt - tick, y: yPt + hPt }, end: { x: xPt - 0.5, y: yPt + hPt }, thickness: w, color: c });
        page.drawLine({ start: { x: xPt + wPt + 0.5, y: yPt + hPt }, end: { x: xPt + wPt + tick, y: yPt + hPt }, thickness: w, color: c });
      }
    }
  }

  return pdfDoc.save();
}

/**
 * Renders a single A4 photo sheet page to a crisp 250 DPI PNG data URL.
 */
export async function renderPhotoSheetPageToPngDataUrl(
  slots: PlacedPhotoSlot[],
  settings: PhotoSheetSettings,
  dpi = 250
): Promise<string> {
  const pxPerMm = dpi / 25.4;
  const { pageWidthMm, pageHeightMm } = getSheetDimensionsMm(settings);
  const cw = Math.round(pageWidthMm * pxPerMm);
  const ch = Math.round(pageHeightMm * pxPerMm);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, cw, ch);

  if (settings.titleText.trim()) {
    ctx.fillStyle = '#0F172A';
    ctx.font = `bold ${Math.round(4.2 * pxPerMm)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(settings.titleText.trim(), cw / 2, (settings.marginMm + 4.5) * pxPerMm);
  }

  const imgCache = new Map<string, HTMLImageElement>();
  for (const slot of slots) {
    let img = imgCache.get(slot.itemId);
    if (!img) {
      img = await loadImageElement(slot.dataUrl);
      imgCache.set(slot.itemId, img);
    }
    const x = slot.xMm * pxPerMm;
    const y = slot.yMm * pxPerMm;
    const w = slot.widthMm * pxPerMm;
    const h = slot.heightMm * pxPerMm;
    ctx.drawImage(img, x, y, w, h);
    if (settings.showBorder) {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(1, 0.22 * pxPerMm);
      ctx.strokeRect(x, y, w, h);
    }
  }

  return canvas.toDataURL('image/png');
}

