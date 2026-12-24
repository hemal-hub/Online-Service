export interface Point2D {
  x: number;
  y: number;
}

/** Ordered clockwise: [Top-Left, Top-Right, Bottom-Right, Bottom-Left] */
export type QuadCorners = [Point2D, Point2D, Point2D, Point2D];

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export type PhotocopyFilterMode = 'original' | 'enhanced' | 'bw-photocopy';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/**
 * Standard ISO/IEC 7810 ID-1 card ratio (Bangladesh Smart NID, Bank Card, Driving License):
 * 85.60 mm × 53.98 mm (ratio ≈ 1.58577 : 1)
 */
export const ID_CARD_WIDTH_MM = 85.6;
export const ID_CARD_HEIGHT_MM = 53.98;
export const ID_CARD_ASPECT_RATIO = ID_CARD_WIDTH_MM / ID_CARD_HEIGHT_MM;

export function hexToRgb(hex: string): RgbColor | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

/**
 * Computes an exact aspect-ratio-preserving "cover" source rectangle so resizing
 * to any targetW×targetH (e.g., 300×300, 300×80) NEVER stretches or distorts the image.
 * zoom >= 1 zooms in; panX / panY in [-1, 1] move the crop window inside the source bounds.
 */
export function computeCoverCropRect(
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
  zoom = 1,
  panX = 0,
  panY = 0
): CropRect {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const safeTargetRatio = Math.max(1, targetW) / Math.max(1, targetH);
  const srcRatio = safeSrcW / safeSrcH;
  const safeZoom = Math.max(1, Math.min(5, Number.isFinite(zoom) ? zoom : 1));
  const clampedPanX = Math.max(-1, Math.min(1, Number.isFinite(panX) ? panX : 0));
  const clampedPanY = Math.max(-1, Math.min(1, Number.isFinite(panY) ? panY : 0));

  let baseW = safeSrcW;
  let baseH = safeSrcH;
  if (srcRatio > safeTargetRatio) {
    // Source is wider than target → crop left/right
    baseW = safeSrcH * safeTargetRatio;
    baseH = safeSrcH;
  } else {
    // Source is taller than target → crop top/bottom
    baseW = safeSrcW;
    baseH = safeSrcW / safeTargetRatio;
  }

  const sw = Math.max(1, Math.min(safeSrcW, baseW / safeZoom));
  const sh = Math.max(1, Math.min(safeSrcH, baseH / safeZoom));
  const maxOffsetX = Math.max(0, safeSrcW - sw);
  const maxOffsetY = Math.max(0, safeSrcH - sh);

  const sx = ((clampedPanX + 1) / 2) * maxOffsetX;
  const sy = ((clampedPanY + 1) / 2) * maxOffsetY;

  return {
    sx: Math.max(0, Math.min(safeSrcW - sw, sx)),
    sy: Math.max(0, Math.min(safeSrcH - sh, sy)),
    sw,
    sh,
  };
}

/**
 * Solves A * x = b using Gaussian elimination with partial pivoting.
 * Returns null if the system is singular.
 */
export function solveLinearSystem(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  const aug = matrix.map((row, idx) => [...row, rhs[idx]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(aug[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-10) return null;

    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }

    const pivot = aug[col][col];
    for (let j = col; j <= n; j++) {
      aug[col][j] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      for (let j = col; j <= n; j++) {
        aug[r][j] -= factor * aug[col][j];
      }
    }
  }

  return aug.map((row) => row[n]);
}

/**
 * Computes the 3×3 projective homography matrix H (as 9-element row-major array)
 * that maps each point in `src` to the corresponding point in `dst`.
 */
export function computeHomographyMatrix(src: QuadCorners, dst: QuadCorners): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const h = solveLinearSystem(A, b);
  if (!h) return null;
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function applyHomography(H: number[], x: number, y: number): Point2D {
  const w = H[6] * x + H[7] * y + H[8];
  const safeW = Math.abs(w) < 1e-8 ? 1e-8 : w;
  return {
    x: (H[0] * x + H[1] * y + H[2]) / safeW,
    y: (H[3] * x + H[4] * y + H[5]) / safeW,
  };
}

/**
 * Warps an arbitrary quadrilateral region of an RGBA source buffer into a flat
 * dstW × dstH rectangle using exact inverse projective homography + bilinear sampling.
 */
export function warpRgbaPerspective(
  srcData: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  srcQuadPixels: QuadCorners,
  dstW: number,
  dstH: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  const dstQuad: QuadCorners = [
    { x: 0, y: 0 },
    { x: dstW - 1, y: 0 },
    { x: dstW - 1, y: dstH - 1 },
    { x: 0, y: dstH - 1 },
  ];

  const Hinv = computeHomographyMatrix(dstQuad, srcQuadPixels);
  if (!Hinv) {
    // Graceful fallback: fill crisp white
    out.fill(255);
    return out;
  }

  const maxX = srcW - 1;
  const maxY = srcH - 1;

  for (let dy = 0; dy < dstH; dy++) {
    const rowOff = dy * dstW * 4;
    for (let dx = 0; dx < dstW; dx++) {
      const denom = Hinv[6] * dx + Hinv[7] * dy + Hinv[8];
      const safeDenom = Math.abs(denom) < 1e-8 ? 1e-8 : denom;
      const sx = (Hinv[0] * dx + Hinv[1] * dy + Hinv[2]) / safeDenom;
      const sy = (Hinv[3] * dx + Hinv[4] * dy + Hinv[5]) / safeDenom;
      const outIdx = rowOff + dx * 4;

      if (sx < 0 || sy < 0 || sx > maxX || sy > maxY) {
        out[outIdx] = 255;
        out[outIdx + 1] = 255;
        out[outIdx + 2] = 255;
        out[outIdx + 3] = 255;
        continue;
      }

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = Math.min(maxX, x0 + 1);
      const y1 = Math.min(maxY, y0 + 1);
      const fx = sx - x0;
      const fy = sy - y0;

      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      out[outIdx] = Math.round(
        srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11
      );
      out[outIdx + 1] = Math.round(
        srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11
      );
      out[outIdx + 2] = Math.round(
        srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11
      );
      out[outIdx + 3] = 255;
    }
  }

  return out;
}

export function getDefaultCardQuad(margin = 0.08): QuadCorners {
  const m = Math.max(0.02, Math.min(0.25, margin));
  return [
    { x: m, y: m },
    { x: 1 - m, y: m },
    { x: 1 - m, y: 1 - m },
    { x: m, y: 1 - m },
  ];
}

/**
 * Estimates a smart starting 4-corner quad in normalized [0..1] coordinates by comparing
 * image pixels against the outer border color. Always returns valid clockwise corners.
 */
export function autoDetectCardQuad(rgba: Uint8ClampedArray, w: number, h: number): QuadCorners {
  if (w < 16 || h < 16) return getDefaultCardQuad(0.08);

  // Sample border ring to estimate background color
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));

  const sample = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    sumR += rgba[idx];
    sumG += rgba[idx + 1];
    sumB += rgba[idx + 2];
    count++;
  };

  for (let x = 0; x < w; x += stepX) {
    sample(x, 1);
    sample(x, h - 2);
  }
  for (let y = 0; y < h; y += stepY) {
    sample(1, y);
    sample(w - 2, y);
  }
  const bgR = sumR / Math.max(1, count);
  const bgG = sumG / Math.max(1, count);
  const bgB = sumB / Math.max(1, count);

  const threshold = 42;
  let bestTL: Point2D = { x: w * 0.08, y: h * 0.08 };
  let bestTR: Point2D = { x: w * 0.92, y: h * 0.08 };
  let bestBR: Point2D = { x: w * 0.92, y: h * 0.92 };
  let bestBL: Point2D = { x: w * 0.08, y: h * 0.92 };

  let minSum = Infinity;
  let maxSum = -Infinity;
  let minDiff = Infinity; // y - x (smallest at TR)
  let maxDiff = -Infinity; // y - x (largest at BL)
  let fgCount = 0;

  const scanStepX = Math.max(1, Math.floor(w / 120));
  const scanStepY = Math.max(1, Math.floor(h / 120));

  for (let y = 2; y < h - 2; y += scanStepY) {
    for (let x = 2; x < w - 2; x += scanStepX) {
      const idx = (y * w + x) * 4;
      const dist = computePerceptualColorDistance(
        rgba[idx],
        rgba[idx + 1],
        rgba[idx + 2],
        bgR,
        bgG,
        bgB
      );
      if (dist > threshold) {
        fgCount++;
        const s = x + y;
        const d = y - x;
        if (s < minSum) {
          minSum = s;
          bestTL = { x, y };
        }
        if (s > maxSum) {
          maxSum = s;
          bestBR = { x, y };
        }
        if (d < minDiff) {
          minDiff = d;
          bestTR = { x, y };
        }
        if (d > maxDiff) {
          maxDiff = d;
          bestBL = { x, y };
        }
      }
    }
  }

  const totalSamples = Math.max(1, Math.ceil((w - 4) / scanStepX) * Math.ceil((h - 4) / scanStepY));
  const ratio = fgCount / totalSamples;
  if (ratio < 0.08 || ratio > 0.95) {
    return getDefaultCardQuad(0.08);
  }

  const clamp01 = (v: number) => Math.max(0.01, Math.min(0.99, v));
  const quad: QuadCorners = [
    { x: clamp01(bestTL.x / w), y: clamp01(bestTL.y / h) },
    { x: clamp01(bestTR.x / w), y: clamp01(bestTR.y / h) },
    { x: clamp01(bestBR.x / w), y: clamp01(bestBR.y / h) },
    { x: clamp01(bestBL.x / w), y: clamp01(bestBL.y / h) },
  ];

  // Sanity check: ensure quad spans a reasonable portion of the frame
  const spanX = Math.max(...quad.map((p) => p.x)) - Math.min(...quad.map((p) => p.x));
  const spanY = Math.max(...quad.map((p) => p.y)) - Math.min(...quad.map((p) => p.y));
  if (spanX < 0.25 || spanY < 0.2) {
    return getDefaultCardQuad(0.08);
  }

  return quad;
}

/**
 * Enhances a warped ID card RGBA buffer into a clean photocopy / scan finish.
 * brightness in [-60..60], contrast in [-40..80]
 */
export function applyPhotocopyEnhancement(
  rgba: Uint8ClampedArray,
  mode: PhotocopyFilterMode,
  brightness = 0,
  contrast = 0
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length);
  const brightShift = Math.max(-80, Math.min(80, brightness));
  const effectiveContrast =
    mode === 'bw-photocopy'
      ? contrast + 38
      : mode === 'enhanced'
        ? contrast + 22
        : contrast;
  const cFactor = (259 * (effectiveContrast + 255)) / (255 * (259 - Math.min(250, effectiveContrast)));

  const clampByte = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

  for (let i = 0; i < rgba.length; i += 4) {
    let r = rgba[i] + brightShift + (mode === 'enhanced' ? 12 : mode === 'bw-photocopy' ? 16 : 0);
    let g = rgba[i + 1] + brightShift + (mode === 'enhanced' ? 12 : mode === 'bw-photocopy' ? 16 : 0);
    let b = rgba[i + 2] + brightShift + (mode === 'enhanced' ? 12 : mode === 'bw-photocopy' ? 16 : 0);

    r = cFactor * (r - 128) + 128;
    g = cFactor * (g - 128) + 128;
    b = cFactor * (b - 128) + 128;

    if (mode === 'bw-photocopy') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Soft S-curve keeps faces legible while pushing paper background cleanly to white
      let v = lum;
      if (v > 205) v = 255;
      else if (v < 52) v = v * 0.45;
      const bw = clampByte(v);
      out[i] = bw;
      out[i + 1] = bw;
      out[i + 2] = bw;
    } else if (mode === 'enhanced') {
      // Whiten light-gray paper tones subtly while preserving photos/seals
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      const sat = maxC - minC;
      if (minC > 218 && sat < 24) {
        out[i] = 255;
        out[i + 1] = 255;
        out[i + 2] = 255;
      } else {
        out[i] = clampByte(r);
        out[i + 1] = clampByte(g);
        out[i + 2] = clampByte(b);
      }
    } else {
      out[i] = clampByte(r);
      out[i + 1] = clampByte(g);
      out[i + 2] = clampByte(b);
    }
    out[i + 3] = 255;
  }

  return out;
}

/**
 * Redmean perceptual RGB color distance (much closer to human vision than Euclidean RGB).
 */
export function computePerceptualColorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rMean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  );
}

/**
 * Samples representative background seed colors along the top, left, right (and bottom corners)
 * borders of an image.
 */
export function sampleBorderSeedColors(rgba: Uint8ClampedArray, w: number, h: number): RgbColor[] {
  const seeds: RgbColor[] = [];
  const pushIfDistinct = (r: number, g: number, b: number) => {
    const exists = seeds.some((s) => computePerceptualColorDistance(s.r, s.g, s.b, r, g, b) < 16);
    if (!exists) seeds.push({ r, g, b });
  };

  const stepX = Math.max(1, Math.floor(w / 18));
  const stepY = Math.max(1, Math.floor(h / 18));
  const band = Math.max(1, Math.min(6, Math.floor(Math.min(w, h) * 0.025)));

  for (let d = 0; d < band; d += Math.max(1, Math.floor(band / 2))) {
    for (let x = 0; x < w; x += stepX) {
      const i = (d * w + x) * 4;
      pushIfDistinct(rgba[i], rgba[i + 1], rgba[i + 2]);
    }
    for (let y = 0; y < Math.floor(h * 0.85); y += stepY) {
      const left = (y * w + d) * 4;
      pushIfDistinct(rgba[left], rgba[left + 1], rgba[left + 2]);
      const right = (y * w + Math.max(0, w - 1 - d)) * 4;
      pushIfDistinct(rgba[right], rgba[right + 1], rgba[right + 2]);
    }
  }
  return seeds.slice(0, 22);
}

/**
 * Builds a clean [0..1] foreground alpha mask using multi-seed perceptual color distance.
 * - Flood-fills from all image borders (and top edge) to eliminate connected background cleanly.
 * - When `removeInteriorIslands` is true, also clears enclosed background islands matching
 *   seed colors (e.g., gaps between hair strands, collar, arms).
 * - Applies feathering and optional edge shrink to remove residual halo pixels.
 */
export function buildColorKeyBackgroundMask(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  seedColors: RgbColor[],
  tolerance = 42,
  feather = 14,
  removeInteriorIslands = true,
  shrinkPx = 1
): Float32Array {
  const total = w * h;
  const alpha = new Float32Array(total);
  alpha.fill(1);

  if (seedColors.length === 0) return alpha;
  const safeTol = Math.max(5, Math.min(200, tolerance));
  const safeFeather = Math.max(1, Math.min(80, feather));

  const minDistToSeeds = (idx4: number) => {
    const r = rgba[idx4];
    const g = rgba[idx4 + 1];
    const b = rgba[idx4 + 2];
    let best = Infinity;
    for (let s = 0; s < seedColors.length; s++) {
      const sc = seedColors[s];
      const d = computePerceptualColorDistance(r, g, b, sc.r, sc.g, sc.b);
      if (d < best) best = d;
    }
    return best;
  };

  // BFS flood-fill from image borders
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (p: number) => {
    if (visited[p]) return;
    visited[p] = 1;
    const d = minDistToSeeds(p * 4);
    if (d <= safeTol + safeFeather) {
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (head < tail) {
    const p = queue[head++];
    const d = minDistToSeeds(p * 4);
    if (d <= safeTol) {
      alpha[p] = 0;
    } else if (d < safeTol + safeFeather) {
      alpha[p] = Math.min(alpha[p], (d - safeTol) / safeFeather);
    }

    const x = p % w;
    const y = (p - x) / w;
    if (d <= safeTol + safeFeather * 0.75) {
      if (x > 0) trySeed(p - 1);
      if (x < w - 1) trySeed(p + 1);
      if (y > 0) trySeed(p - w);
      if (y < h - 1) trySeed(p + w);
    }
  }

  // Optional global interior island removal (uses slightly tighter threshold to protect face/clothes)
  if (removeInteriorIslands) {
    const islandTol = safeTol * 0.76;
    const islandFeather = safeFeather * 0.7;
    for (let p = 0; p < total; p++) {
      if (alpha[p] === 0) continue;
      const d = minDistToSeeds(p * 4);
      if (d <= islandTol) {
        alpha[p] = 0;
      } else if (d < islandTol + islandFeather) {
        alpha[p] = Math.min(alpha[p], (d - islandTol) / Math.max(1, islandFeather));
      }
    }
  }

  return shrinkAndFeatherMask(alpha, w, h, shrinkPx, 0);
}

/**
 * Cleans scanned/photographed handwritten signatures by turning paper background transparent
 * and enhancing dark pen ink contrast.
 */
export function buildSignatureAlphaMask(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  threshold = 185
): Float32Array {
  const total = w * h;
  const alpha = new Float32Array(total);
  const safeT = Math.max(60, Math.min(245, threshold));
  const softBand = 38;

  for (let p = 0; p < total; p++) {
    const i = p * 4;
    const lum = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    if (lum >= safeT) {
      alpha[p] = 0;
    } else if (lum <= safeT - softBand) {
      alpha[p] = 1;
    } else {
      alpha[p] = (safeT - lum) / softBand;
    }
  }
  return alpha;
}

/**
 * Applies morphological erosion (shrink) and a fast 3×3 separable box blur to smooth mask edges
 * and eliminate halos left over from background removal.
 */
export function shrinkAndFeatherMask(
  input: Float32Array,
  w: number,
  h: number,
  shrinkPx = 1,
  smoothPasses = 1
): Float32Array {
  let cur = new Float32Array(input);
  const steps = Math.max(0, Math.min(5, Math.round(shrinkPx)));

  for (let s = 0; s < steps; s++) {
    const next = new Float32Array(cur.length);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - 1);
      const y1 = Math.min(h - 1, y + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - 1);
        const x1 = Math.min(w - 1, x + 1);
        let minVal = cur[y * w + x];
        minVal = Math.min(
          minVal,
          cur[y * w + x0],
          cur[y * w + x1],
          cur[y0 * w + x],
          cur[y1 * w + x]
        );
        next[y * w + x] = minVal;
      }
    }
    cur = next;
  }

  const passes = Math.max(0, Math.min(3, Math.round(smoothPasses)));
  for (let pass = 0; pass < passes; pass++) {
    const next = new Float32Array(cur.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          const row = ny * w;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            sum += cur[row + nx];
            cnt++;
          }
        }
        next[y * w + x] = sum / cnt;
      }
    }
    cur = next;
  }

  return cur;
}

/**
 * Refines an AI segmentation confidence mask [0..1] into a crisp zero-halo foreground matte.
 */
export function refineAiConfidenceMask(
  rawConfidence: Float32Array,
  w: number,
  h: number,
  cutoff = 0.5,
  softness = 0.14,
  shrinkPx = 1
): Float32Array {
  const out = new Float32Array(rawConfidence.length);
  const safeCut = Math.max(0.15, Math.min(0.88, cutoff));
  const half = Math.max(0.02, Math.min(0.35, softness));
  const low = safeCut - half;
  const high = safeCut + half;

  for (let i = 0; i < rawConfidence.length; i++) {
    const v = rawConfidence[i];
    if (v <= low) out[i] = 0;
    else if (v >= high) out[i] = 1;
    else out[i] = (v - low) / (high - low);
  }

  return shrinkAndFeatherMask(out, w, h, shrinkPx, 1);
}

/**
 * Connected-component cleanup: removes small disconnected foreground islands
 * (stray wall patches, floating hair specks, background crumbs) while keeping
 * the primary subject(s).
 */
export function removeSmallForegroundIslands(
  mask: Float32Array,
  w: number,
  h: number,
  minAreaRatio = 0.008
): Float32Array {
  const total = w * h;
  const out = new Float32Array(mask);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const components: Array<{ pixels: number[]; size: number }> = [];
  let maxSize = 0;

  for (let start = 0; start < total; start++) {
    if (visited[start] || out[start] < 0.18) continue;
    visited[start] = 1;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    const pixels: number[] = [];

    while (head < tail) {
      const p = queue[head++];
      pixels.push(p);
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0 && !visited[p - 1] && out[p - 1] >= 0.18) {
        visited[p - 1] = 1;
        queue[tail++] = p - 1;
      }
      if (x < w - 1 && !visited[p + 1] && out[p + 1] >= 0.18) {
        visited[p + 1] = 1;
        queue[tail++] = p + 1;
      }
      if (y > 0 && !visited[p - w] && out[p - w] >= 0.18) {
        visited[p - w] = 1;
        queue[tail++] = p - w;
      }
      if (y < h - 1 && !visited[p + w] && out[p + w] >= 0.18) {
        visited[p + w] = 1;
        queue[tail++] = p + w;
      }
    }

    if (pixels.length > maxSize) maxSize = pixels.length;
    components.push({ pixels, size: pixels.length });
  }

  const threshold = Math.max(8, Math.floor(Math.max(total * minAreaRatio, maxSize * 0.04)));
  for (const comp of components) {
    if (comp.size < maxSize && comp.size < threshold) {
      for (let i = 0; i < comp.pixels.length; i++) {
        out[comp.pixels[i]] = 0;
      }
    }
  }
  return out;
}

/**
 * Samples representative background palette directly from confirmed AI background
 * regions (`rawConfidence < 0.10`) plus the image border band so hybrid cleanup
 * knows the exact wall/shadow/vignette colors around the subject.
 */
function sampleAiBackgroundPalette(
  rawConfidence: Float32Array,
  srcRgba: Uint8ClampedArray,
  w: number,
  h: number
): RgbColor[] {
  const palette = sampleBorderSeedColors(srcRgba, w, h);
  const pushIfDistinct = (r: number, g: number, b: number) => {
    if (palette.length >= 34) return;
    if (!palette.some((s) => computePerceptualColorDistance(s.r, s.g, s.b, r, g, b) < 18)) {
      palette.push({ r, g, b });
    }
  };

  const stride = Math.max(2, Math.floor(Math.min(w, h) / 48));
  for (let y = 0; y < h; y += stride) {
    const row = y * w;
    for (let x = 0; x < w; x += stride) {
      const p = row + x;
      if (rawConfidence[p] < 0.10) {
        const i = p * 4;
        pushIfDistinct(srcRgba[i], srcRgba[i + 1], srcRgba[i + 2]);
      }
    }
  }
  return palette;
}

export interface HybridAiCleanupOptions {
  cutoff?: number; // 0.15..0.88
  softness?: number; // 0.02..0.35
  shrinkPx?: number; // 0..4
  cleanupStrength?: number; // 0..100 (0 = pure AI, higher = stronger leftover patch stripping)
  removeIslands?: boolean;
}

/**
 * Hybrid AI + Color-Guided Edge & Patch Cleanup:
 * 1. Thresholds AI confidence mask smoothly.
 * 2. Learns actual background palette from AI background pixels + border band.
 * 3. Strips stubborn background-colored fringes & enclosed pockets connected to
 *    the outer silhouette (without touching high-confidence face/skin/clothes).
 * 4. Removes stray floating foreground noise islands.
 * 5. Applies morphological halo choke & gentle anti-aliasing.
 */
export function refineAiWithColorCleanup(
  rawConfidence: Float32Array,
  srcRgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: HybridAiCleanupOptions = {}
): Float32Array {
  const cutoff = opts.cutoff ?? 0.52;
  const softness = opts.softness ?? 0.12;
  const shrinkPx = opts.shrinkPx ?? 1;
  const cleanupStrength = Math.max(0, Math.min(100, opts.cleanupStrength ?? 55));
  const removeIslands = opts.removeIslands ?? true;

  const base = refineAiConfidenceMask(rawConfidence, w, h, cutoff, softness, 0);

  if (cleanupStrength > 0 && srcRgba.length === w * h * 4) {
    const bgPalette = sampleAiBackgroundPalette(rawConfidence, srcRgba, w, h);
    if (bgPalette.length > 0) {
      const total = w * h;
      const minBgDist = (idx4: number) => {
        const r = srcRgba[idx4];
        const g = srcRgba[idx4 + 1];
        const b = srcRgba[idx4 + 2];
        let best = Infinity;
        for (let s = 0; s < bgPalette.length; s++) {
          const sc = bgPalette[s];
          const d = computePerceptualColorDistance(r, g, b, sc.r, sc.g, sc.b);
          if (d < best) best = d;
        }
        return best;
      };

      const edgeTol = 20 + cleanupStrength * 0.42; // 20..62 perceptual distance
      const protectAi = 0.88 - cleanupStrength * 0.0008; // still firmly protects face/shirt (0.80..0.88)

      // Pass A: Clean uncertain fringe pixels that clearly match the learned background palette
      for (let p = 0; p < total; p++) {
        const a = base[p];
        if (a <= 0.01 || rawConfidence[p] >= protectAi) continue;
        const d = minBgDist(p * 4);
        if (d <= edgeTol * 0.72) {
          base[p] = 0;
        } else if (d < edgeTol) {
          const factor = (d - edgeTol * 0.72) / Math.max(1, edgeTol * 0.28);
          base[p] = Math.min(a, factor);
        }
      }

      // Pass B: Flood-inward sweep from confirmed background pixels to clear stubborn pockets
      // stuck next to hair, ears, collar, and shoulders (never pierces solid protected face/clothes)
      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;
      const floodTol = 18 + cleanupStrength * 0.46;
      const floodProtect = Math.max(0.76, 0.92 - cleanupStrength * 0.0014);

      for (let p = 0; p < total; p++) {
        if (base[p] <= 0.05) {
          visited[p] = 1;
          queue[tail++] = p;
        }
      }

      const tryPush = (np: number) => {
        if (visited[np]) return;
        visited[np] = 1;
        if (rawConfidence[np] >= floodProtect) return;
        const d = minBgDist(np * 4);
        if (d <= floodTol) {
          base[np] = 0;
          queue[tail++] = np;
        } else if (d <= floodTol + 14) {
          const f = (d - floodTol) / 14;
          base[np] = Math.min(base[np], f);
        }
      };

      while (head < tail) {
        const p = queue[head++];
        const x = p % w;
        const y = (p - x) / w;
        if (x > 0) tryPush(p - 1);
        if (x < w - 1) tryPush(p + 1);
        if (y > 0) tryPush(p - w);
        if (y < h - 1) tryPush(p + w);
      }
    }
  }

  const cleaned = removeIslands ? removeSmallForegroundIslands(base, w, h, 0.006) : base;
  return shrinkAndFeatherMask(cleaned, w, h, shrinkPx, shrinkPx > 0 ? 1 : 0);
}

/**
 * One-click Magic Patch Eraser: flood-fills ONLY the connected color region starting
 * at (startX, startY) and writes 0 (erased) into `manualDelta` with a soft feathered edge.
 * Returns number of newly erased pixels.
 */
export function applyMagicEraseFloodFill(
  manualDelta: Float32Array,
  srcRgba: Uint8ClampedArray,
  w: number,
  h: number,
  startX: number,
  startY: number,
  tolerance = 38
): number {
  const ix = Math.max(0, Math.min(w - 1, Math.round(startX)));
  const iy = Math.max(0, Math.min(h - 1, Math.round(startY)));
  const startP = iy * w + ix;
  const s4 = startP * 4;
  const seedR = srcRgba[s4];
  const seedG = srcRgba[s4 + 1];
  const seedB = srcRgba[s4 + 2];

  const safeTol = Math.max(8, Math.min(120, tolerance));
  const softBand = Math.max(6, Math.round(safeTol * 0.25));
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  let erased = 0;

  visited[startP] = 1;
  queue[tail++] = startP;
  manualDelta[startP] = 0;
  erased++;

  const tryNeighbor = (np: number) => {
    if (visited[np]) return;
    visited[np] = 1;
    const i4 = np * 4;
    const d = computePerceptualColorDistance(
      srcRgba[i4],
      srcRgba[i4 + 1],
      srcRgba[i4 + 2],
      seedR,
      seedG,
      seedB
    );
    if (d <= safeTol) {
      manualDelta[np] = 0;
      queue[tail++] = np;
      erased++;
    } else if (d < safeTol + softBand) {
      const featherVal = (d - safeTol) / softBand;
      const existing = manualDelta[np];
      manualDelta[np] = Number.isNaN(existing) ? featherVal : Math.min(existing, featherVal);
    }
  };

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) tryNeighbor(p - 1);
    if (x < w - 1) tryNeighbor(p + 1);
    if (y > 0) tryNeighbor(p - w);
    if (y < h - 1) tryNeighbor(p + w);
  }

  return erased;
}

/**
 * Composites foreground pixels over a solid target background color (or transparent if null),
 * applying gentle edge color decontamination to eliminate old-background fringe halos.
 */
export function compositeForegroundWithBackground(
  srcRgba: Uint8ClampedArray,
  alphaMask: Float32Array,
  w: number,
  h: number,
  targetBg: RgbColor | null,
  defringe = true
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(srcRgba.length);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      const a = Math.max(0, Math.min(1, alphaMask[p]));

      if (a <= 0.004) {
        if (targetBg) {
          out[i] = targetBg.r;
          out[i + 1] = targetBg.g;
          out[i + 2] = targetBg.b;
          out[i + 3] = 255;
        } else {
          out[i] = 0;
          out[i + 1] = 0;
          out[i + 2] = 0;
          out[i + 3] = 0;
        }
        continue;
      }

      let fgR = srcRgba[i];
      let fgG = srcRgba[i + 1];
      let fgB = srcRgba[i + 2];

      // Edge color decontamination: replace semi-transparent fringe color with nearest solid foreground neighbors
      // Uses a wider +-4px weighted search so thick hair/shoulder halos are cleanly neutralized.
      if (defringe && a < 0.94 && a > 0.02) {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let weightSum = 0;
        for (let dy = -4; dy <= 4; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -4; dx <= 4; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (alphaMask[np] >= 0.95) {
              const dist2 = dx * dx + dy * dy;
              const wt = dist2 > 0 ? 1 / dist2 : 1;
              const ni = np * 4;
              sumR += srcRgba[ni] * wt;
              sumG += srcRgba[ni + 1] * wt;
              sumB += srcRgba[ni + 2] * wt;
              weightSum += wt;
            }
          }
        }
        if (weightSum > 0) {
          const cleanR = sumR / weightSum;
          const cleanG = sumG / weightSum;
          const cleanB = sumB / weightSum;
          const mix = Math.min(0.92, (1 - a) * 1.15);
          fgR = fgR * (1 - mix) + cleanR * mix;
          fgG = fgG * (1 - mix) + cleanG * mix;
          fgB = fgB * (1 - mix) + cleanB * mix;
        }
      }

      if (targetBg) {
        out[i] = Math.round(fgR * a + targetBg.r * (1 - a));
        out[i + 1] = Math.round(fgG * a + targetBg.g * (1 - a));
        out[i + 2] = Math.round(fgB * a + targetBg.b * (1 - a));
        out[i + 3] = 255;
      } else {
        out[i] = Math.round(fgR);
        out[i + 1] = Math.round(fgG);
        out[i + 2] = Math.round(fgB);
        out[i + 3] = Math.round(a * 255);
      }
    }
  }

  return out;
}
