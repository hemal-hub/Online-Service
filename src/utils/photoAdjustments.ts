export type SelectiveColorTarget =
  | 'reds'
  | 'yellows'
  | 'greens'
  | 'cyans'
  | 'blues'
  | 'magentas'
  | 'skin'
  | 'whites'
  | 'neutrals'
  | 'blacks';

export interface SelectiveColorAdjust {
  /** Shifts warmth/tint: -100 (cyan/cool) .. +100 (red/warm) */
  cyanRed: number;
  /** Color saturation: -100 .. +100 */
  saturation: number;
  /** Brightness/luminance of target color band: -100 .. +100 */
  lightness: number;
}

export interface PhotoAdjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  exposure: number; // -50..50
  saturation: number; // -100..100
  temperature: number; // -50..50
  tint: number; // -50..50
  highlights: number; // -50..50
  shadows: number; // -50..50
  sharpness: number; // 0..100
  selectiveColors: Record<SelectiveColorTarget, SelectiveColorAdjust>;
}

export const SELECTIVE_COLOR_TARGETS: Array<{
  id: SelectiveColorTarget;
  label: string;
  swatch: string;
}> = [
  { id: 'reds', label: 'লাল (Reds)', swatch: '#EF4444' },
  { id: 'skin', label: 'ত্বক (Skin)', swatch: '#F5B895' },
  { id: 'yellows', label: 'হলুদ (Yellows)', swatch: '#EAB308' },
  { id: 'greens', label: 'সবুজ (Greens)', swatch: '#22C55E' },
  { id: 'cyans', label: 'সায়ান (Cyans)', swatch: '#06B6D4' },
  { id: 'blues', label: 'নীল (Blues)', swatch: '#3B82F6' },
  { id: 'magentas', label: 'ম্যাজেন্টা', swatch: '#D946EF' },
  { id: 'whites', label: 'সাদা (Whites)', swatch: '#F8FAFC' },
  { id: 'neutrals', label: 'মিডটোন', swatch: '#94A3B8' },
  { id: 'blacks', label: 'কালো (Blacks)', swatch: '#1E293B' },
];

export function createZeroSelectiveColor(): SelectiveColorAdjust {
  return { cyanRed: 0, saturation: 0, lightness: 0 };
}

export function createDefaultPhotoAdjustments(): PhotoAdjustments {
  return {
    brightness: 0,
    contrast: 0,
    exposure: 0,
    saturation: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
    sharpness: 0,
    selectiveColors: {
      reds: createZeroSelectiveColor(),
      yellows: createZeroSelectiveColor(),
      greens: createZeroSelectiveColor(),
      cyans: createZeroSelectiveColor(),
      blues: createZeroSelectiveColor(),
      magentas: createZeroSelectiveColor(),
      skin: createZeroSelectiveColor(),
      whites: createZeroSelectiveColor(),
      neutrals: createZeroSelectiveColor(),
      blacks: createZeroSelectiveColor(),
    },
  };
}

export const PHOTO_FILTER_PRESETS: Array<{
  id: string;
  label: string;
  apply: () => PhotoAdjustments;
}> = [
  {
    id: 'original',
    label: 'স্বাভাবিক',
    apply: () => createDefaultPhotoAdjustments(),
  },
  {
    id: 'passport-bright',
    label: 'পাসপোর্ট ব্রাইট',
    apply: () => ({
      ...createDefaultPhotoAdjustments(),
      brightness: 8,
      contrast: 8,
      exposure: 4,
      saturation: 4,
      shadows: 12,
      highlights: -8,
      sharpness: 16,
      selectiveColors: {
        ...createDefaultPhotoAdjustments().selectiveColors,
        skin: { cyanRed: 2, saturation: 3, lightness: 5 },
        whites: { cyanRed: 0, saturation: 0, lightness: 4 },
      },
    }),
  },
  {
    id: 'studio-clean',
    label: 'স্টুডিও ক্লিন',
    apply: () => ({
      ...createDefaultPhotoAdjustments(),
      brightness: 4,
      contrast: 12,
      exposure: 3,
      temperature: -3,
      shadows: 10,
      highlights: -4,
      sharpness: 24,
      selectiveColors: {
        ...createDefaultPhotoAdjustments().selectiveColors,
        blacks: { cyanRed: 0, saturation: 0, lightness: -8 },
        whites: { cyanRed: 0, saturation: 0, lightness: 5 },
      },
    }),
  },
  {
    id: 'warm-skin',
    label: 'উজ্জ্বল স্কিন',
    apply: () => ({
      ...createDefaultPhotoAdjustments(),
      brightness: 10,
      contrast: 8,
      temperature: 10,
      saturation: 8,
      shadows: 12,
      selectiveColors: {
        ...createDefaultPhotoAdjustments().selectiveColors,
        skin: { cyanRed: 10, saturation: 8, lightness: 18 },
        reds: { cyanRed: 6, saturation: 8, lightness: 4 },
      },
    }),
  },
  {
    id: 'crisp-bw',
    label: 'সাদাকালো',
    apply: () => ({
      ...createDefaultPhotoAdjustments(),
      contrast: 22,
      saturation: -100,
      sharpness: 20,
      shadows: 8,
    }),
  },
];

export function hasActiveSelectiveColor(adj: PhotoAdjustments): boolean {
  for (const t of SELECTIVE_COLOR_TARGETS) {
    const s = adj.selectiveColors[t.id];
    if (s && (s.cyanRed !== 0 || s.saturation !== 0 || s.lightness !== 0)) return true;
  }
  return false;
}

export function hasActivePhotoAdjustments(adj: PhotoAdjustments): boolean {
  return (
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.exposure !== 0 ||
    adj.saturation !== 0 ||
    adj.temperature !== 0 ||
    adj.tint !== 0 ||
    adj.highlights !== 0 ||
    adj.shadows !== 0 ||
    adj.sharpness > 0 ||
    hasActiveSelectiveColor(adj)
  );
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function hueDistance(h: number, center: number): number {
  const d = Math.abs(h - center) % 360;
  return d > 180 ? 360 - d : d;
}

function smoothWeight(dist: number, radius: number): number {
  if (dist >= radius) return 0;
  const t = 1 - dist / radius;
  return t * t * (3 - 2 * t);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  } else if (max === gn) {
    h = ((bn - rn) / d + 2) * 60;
  } else {
    h = ((rn - gn) / d + 4) * 60;
  }
  return [h, s, l];
}

function computeSelectiveWeights(
  r: number,
  g: number,
  b: number,
  h: number,
  s: number,
  l: number
): Record<SelectiveColorTarget, number> {
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  const chromaNorm = chroma / 255;
  const satGate = Math.min(1, chromaNorm * 3.5);

  return {
    reds: smoothWeight(hueDistance(h, 0), 38) * satGate,
    yellows: smoothWeight(hueDistance(h, 60), 38) * satGate,
    greens: smoothWeight(hueDistance(h, 120), 46) * satGate,
    cyans: smoothWeight(hueDistance(h, 180), 40) * satGate,
    blues: smoothWeight(hueDistance(h, 240), 46) * satGate,
    magentas: smoothWeight(hueDistance(h, 300), 40) * satGate,
    // Human skin tones cluster around hue 12°–42° with moderate saturation and mid-to-high lightness
    skin:
      smoothWeight(hueDistance(h, 24), 26) *
      Math.min(1, s * 2.4) *
      (l > 0.16 && l < 0.92 ? 1 - Math.abs(l - 0.58) * 1.15 : 0),
    whites: l > 0.65 ? Math.min(1, (l - 0.65) / 0.28) : 0,
    blacks: l < 0.35 ? Math.min(1, (0.35 - l) / 0.28) : 0,
    neutrals: Math.max(0, 1 - Math.abs(l - 0.5) * 2.4),
  };
}

/**
 * Applies Photoshop-style non-destructive color, tonal, selective-color, and sharpness edits
 * to an RGBA pixel buffer while preserving the alpha channel intact.
 */
export function applyPhotoAdjustmentsRgba(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  adj: PhotoAdjustments
): Uint8ClampedArray {
  if (!hasActivePhotoAdjustments(adj) || w <= 0 || h <= 0 || src.length !== w * h * 4) {
    return src;
  }

  const out = new Uint8ClampedArray(src.length);
  const brightShift = adj.brightness * 0.9;
  const contrastFactor = Math.pow((adj.contrast + 100) / 100, 1.2);
  const expMult = Math.pow(2, adj.exposure / 60);
  const satMult = 1 + adj.saturation / 100;
  const tempShift = adj.temperature * 1.15;
  const tintShift = adj.tint * 0.9;
  const hiAmt = adj.highlights * 0.9;
  const shAmt = adj.shadows * 0.9;
  const useSelective = hasActiveSelectiveColor(adj);

  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3];
    if (a === 0) {
      out[i] = src[i];
      out[i + 1] = src[i + 1];
      out[i + 2] = src[i + 2];
      out[i + 3] = 0;
      continue;
    }

    let r = src[i];
    let g = src[i + 1];
    let b = src[i + 2];

    // Exposure
    if (adj.exposure !== 0) {
      r *= expMult;
      g *= expMult;
      b *= expMult;
    }

    // Brightness
    if (adj.brightness !== 0) {
      r += brightShift;
      g += brightShift;
      b += brightShift;
    }

    // Shadows & Highlights recovery
    if (hiAmt !== 0 || shAmt !== 0) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const clampedLum = lum < 0 ? 0 : lum > 1 ? 1 : lum;
      const shW = (1 - clampedLum) * (1 - clampedLum);
      const hiW = clampedLum * clampedLum;
      const delta = shAmt * shW + hiAmt * hiW;
      r += delta;
      g += delta;
      b += delta;
    }

    // Contrast (centered at mid-grey 128)
    if (adj.contrast !== 0) {
      r = (r - 128) * contrastFactor + 128;
      g = (g - 128) * contrastFactor + 128;
      b = (b - 128) * contrastFactor + 128;
    }

    // Temperature & Tint
    if (tempShift !== 0 || tintShift !== 0) {
      r += tempShift + tintShift * 0.45;
      g -= tintShift * 0.7;
      b -= tempShift - tintShift * 0.45;
    }

    // Global saturation
    if (adj.saturation !== 0) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = gray + (r - gray) * satMult;
      g = gray + (g - gray) * satMult;
      b = gray + (b - gray) * satMult;
    }

    // Selective Color (Photoshop-style targeted color range adjustments)
    if (useSelective) {
      const cr = r < 0 ? 0 : r > 255 ? 255 : r;
      const cg = g < 0 ? 0 : g > 255 ? 255 : g;
      const cb = b < 0 ? 0 : b > 255 ? 255 : b;
      const [hue, sat, lit] = rgbToHsl(cr, cg, cb);
      const weights = computeSelectiveWeights(cr, cg, cb, hue, sat, lit);

      let totalCR = 0;
      let totalSat = 0;
      let totalLit = 0;
      for (const target of SELECTIVE_COLOR_TARGETS) {
        const sc = adj.selectiveColors[target.id];
        if (!sc || (sc.cyanRed === 0 && sc.saturation === 0 && sc.lightness === 0)) continue;
        const wt = weights[target.id];
        if (wt <= 0.002) continue;
        totalCR += sc.cyanRed * wt;
        totalSat += sc.saturation * wt;
        totalLit += sc.lightness * wt;
      }

      if (totalCR !== 0 || totalSat !== 0 || totalLit !== 0) {
        // Lightness shift
        if (totalLit !== 0) {
          const lShift = totalLit * 0.85;
          r += lShift;
          g += lShift;
          b += lShift;
        }
        // Cyan ↔ Red shift
        if (totalCR !== 0) {
          const crShift = totalCR * 0.72;
          r += crShift;
          g -= crShift * 0.22;
          b -= crShift * 0.65;
        }
        // Band-local Saturation
        if (totalSat !== 0) {
          const gray = 0.299 * r + 0.587 * g + 0.114 * b;
          const localSatMult = Math.max(0, 1 + totalSat / 100);
          r = gray + (r - gray) * localSatMult;
          g = gray + (g - gray) * localSatMult;
          b = gray + (b - gray) * localSatMult;
        }
      }
    }

    out[i] = clamp255(r);
    out[i + 1] = clamp255(g);
    out[i + 2] = clamp255(b);
    out[i + 3] = a;
  }

  // Optional crispness / unsharp mask pass
  if (adj.sharpness > 0 && w >= 3 && h >= 3) {
    const amount = (adj.sharpness / 100) * 1.15;
    const base = new Uint8ClampedArray(out);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        if (base[idx + 3] === 0) continue;
        const up = idx - w * 4;
        const dn = idx + w * 4;
        const lf = idx - 4;
        const rt = idx + 4;
        for (let c = 0; c < 3; c++) {
          const blur = (base[up + c] + base[dn + c] + base[lf + c] + base[rt + c]) * 0.25;
          out[idx + c] = clamp255(base[idx + c] + (base[idx + c] - blur) * amount);
        }
      }
    }
  }

  return out;
}

/* ---------- Size Converter Helpers (in / cm / mm / px) ---------- */

export type SizeUnit = 'in' | 'cm' | 'mm' | 'px';

export const DPI_OPTIONS = [72, 96, 150, 200, 300, 600] as const;

export function sizeUnitToInches(value: number, unit: SizeUnit, dpi: number): number {
  const safeDpi = Math.max(1, Number.isFinite(dpi) ? dpi : 300);
  const safeVal = Number.isFinite(value) ? Math.max(0, value) : 0;
  switch (unit) {
    case 'in':
      return safeVal;
    case 'cm':
      return safeVal / 2.54;
    case 'mm':
      return safeVal / 25.4;
    case 'px':
      return safeVal / safeDpi;
  }
}

export function inchesToSizeUnit(inches: number, unit: SizeUnit, dpi: number): number {
  const safeDpi = Math.max(1, Number.isFinite(dpi) ? dpi : 300);
  const safeIn = Number.isFinite(inches) ? Math.max(0, inches) : 0;
  switch (unit) {
    case 'in':
      return Math.round(safeIn * 100) / 100;
    case 'cm':
      return Math.round(safeIn * 2.54 * 100) / 100;
    case 'mm':
      return Math.round(safeIn * 25.4 * 10) / 10;
    case 'px':
      return Math.round(safeIn * safeDpi);
  }
}

export function convertSizeValue(
  value: number,
  from: SizeUnit,
  to: SizeUnit,
  dpi = 300
): number {
  if (from === to) return to === 'px' ? Math.round(value) : Math.round(value * 100) / 100;
  const inches = sizeUnitToInches(value, from, dpi);
  return inchesToSizeUnit(inches, to, dpi);
}

export function convertSizePairToAllUnits(
  width: number,
  height: number,
  from: SizeUnit,
  dpi = 300
): Record<SizeUnit, { w: number; h: number }> {
  const wIn = sizeUnitToInches(width, from, dpi);
  const hIn = sizeUnitToInches(height, from, dpi);
  return {
    in: { w: inchesToSizeUnit(wIn, 'in', dpi), h: inchesToSizeUnit(hIn, 'in', dpi) },
    cm: { w: inchesToSizeUnit(wIn, 'cm', dpi), h: inchesToSizeUnit(hIn, 'cm', dpi) },
    mm: { w: inchesToSizeUnit(wIn, 'mm', dpi), h: inchesToSizeUnit(hIn, 'mm', dpi) },
    px: { w: inchesToSizeUnit(wIn, 'px', dpi), h: inchesToSizeUnit(hIn, 'px', dpi) },
  };
}
