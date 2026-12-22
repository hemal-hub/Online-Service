export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

export type PhotoOrientation = 'portrait' | 'landscape';

export interface PhotoPresetDef {
  id: string;
  label: string;
  w: number;
  h: number;
  widthMm: number;
  heightMm: number;
  defaultCopies: number;
}

/**
 * Standard print-ready image presets (base dimensions in portrait, except naturally wide/square).
 * Note: "55 × 45 মিমি (5.5×4.5 সেমি)" passport photo is portrait:
 * 45 mm wide × 55 mm tall → 531 × 650 px at 300 DPI.
 * 4R (4×6 inch): 102 × 152 mm → 1205 × 1795 px at 300 DPI.
 * A4: 210 × 297 mm → 2480 × 3508 px at 300 DPI.
 */
export const PHOTO_PRINT_PRESETS: PhotoPresetDef[] = [
  {
    id: 'passport-1.6x2',
    label: 'পাসপোর্ট (1.6×2 ইঞ্চি)',
    w: 480,
    h: 600,
    widthMm: 40.6,
    heightMm: 50.8,
    defaultCopies: 8,
  },
  {
    id: 'passport-55x45',
    label: 'পাসপোর্ট (55×45 মিমি / 5.5×4.5)',
    w: 531,
    h: 650,
    widthMm: 45,
    heightMm: 55,
    defaultCopies: 6,
  },
  {
    id: 'passport-35x45',
    label: 'পাসপোর্ট (35×45 মিমি)',
    w: 413,
    h: 531,
    widthMm: 35,
    heightMm: 45,
    defaultCopies: 8,
  },
  {
    id: 'stamp-25x30',
    label: 'স্ট্যাম্প (25×30 মিমি)',
    w: 295,
    h: 354,
    widthMm: 25,
    heightMm: 30,
    defaultCopies: 10,
  },
  {
    id: 'photo-4r',
    label: '4R (4×6 ইঞ্চি / 102×152 মিমি)',
    w: 1205,
    h: 1795,
    widthMm: 102,
    heightMm: 152,
    defaultCopies: 2,
  },
  {
    id: 'photo-a4',
    label: 'A4 (210×297 মিমি)',
    w: 2480,
    h: 3508,
    widthMm: 210,
    heightMm: 297,
    defaultCopies: 1,
  },
  {
    id: 'passport-300',
    label: 'টেলিটক / চাকরির ছবি (300×300)',
    w: 300,
    h: 300,
    widthMm: 30,
    heightMm: 30,
    defaultCopies: 6,
  },
  {
    id: 'signature',
    label: 'স্বাক্ষর / সাইন (300×80)',
    w: 300,
    h: 80,
    widthMm: 50,
    heightMm: 13.3,
    defaultCopies: 4,
  },
  {
    id: 'square-hd',
    label: 'স্কয়ার HD (600×600)',
    w: 600,
    h: 600,
    widthMm: 50,
    heightMm: 50,
    defaultCopies: 4,
  },
  {
    id: 'doc-web',
    label: 'ওয়েব (1024×768)',
    w: 1024,
    h: 768,
    widthMm: 80,
    heightMm: 60,
    defaultCopies: 2,
  },
];

/**
 * Returns width/height ordered to match the requested orientation.
 * For portrait, width <= height. For landscape, width >= height.
 */
export function applyPhotoOrientation(
  width: number,
  height: number,
  orientation: PhotoOrientation
): { width: number; height: number } {
  if (width === height) return { width, height };
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  return orientation === 'landscape'
    ? { width: longSide, height: shortSide }
    : { width: shortSide, height: longSide };
}

/**
 * Returns pixel & mm dimensions for a preset oriented as portrait or landscape.
 */
export function getPresetDimensions(
  preset: PhotoPresetDef,
  orientation: PhotoOrientation
): { w: number; h: number; widthMm: number; heightMm: number } {
  const px = applyPhotoOrientation(preset.w, preset.h, orientation);
  const mm = applyPhotoOrientation(preset.widthMm, preset.heightMm, orientation);
  return { w: px.width, h: px.height, widthMm: mm.width, heightMm: mm.height };
}

export interface PhotoSheetItem {
  id: string;
  dataUrl: string;
  label: string;
  widthMm: number;
  heightMm: number;
  copies: number;
}

export interface PhotoSheetSettings {
  marginMm: number;
  gapMm: number;
  showBorder: boolean;
  showCutGuides: boolean;
  titleText: string;
  sheetOrientation?: PhotoOrientation;
}

export function getSheetDimensionsMm(settings?: Pick<PhotoSheetSettings, 'sheetOrientation'>): {
  pageWidthMm: number;
  pageHeightMm: number;
  orientation: PhotoOrientation;
} {
  const orientation: PhotoOrientation =
    settings?.sheetOrientation === 'landscape' ? 'landscape' : 'portrait';
  return orientation === 'landscape'
    ? { pageWidthMm: A4_HEIGHT_MM, pageHeightMm: A4_WIDTH_MM, orientation }
    : { pageWidthMm: A4_WIDTH_MM, pageHeightMm: A4_HEIGHT_MM, orientation };
}

export interface PlacedPhotoSlot {
  itemId: string;
  slotIndex: number;
  dataUrl: string;
  label: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  pageIndex: number;
}

export interface PhotoSheetLayoutResult {
  pages: PlacedPhotoSlot[][];
  totalPhotos: number;
  pageCount: number;
  contentTopMm: number;
  pageWidthMm: number;
  pageHeightMm: number;
  orientation: PhotoOrientation;
}

export function clampPhotoMm(value: number, fallback: number, max: number): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.max(5, Math.min(max, Math.round(value * 10) / 10));
}

export function clampPhotoCopies(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(100, Math.round(value)));
}

/**
 * Shelf-packs mixed-size photo items (each with its own copy count & exact mm dimensions)
 * onto one or more A4 sheets (210 × 297 mm portrait or 297 × 210 mm landscape) with zero overlaps.
 */
export function computePhotoSheetLayout(
  items: PhotoSheetItem[],
  settings: PhotoSheetSettings
): PhotoSheetLayoutResult {
  const { pageWidthMm, pageHeightMm, orientation } = getSheetDimensionsMm(settings);
  const marginMm = Math.max(0, Math.min(25, Number.isFinite(settings.marginMm) ? settings.marginMm : 8));
  const gapMm = Math.max(0, Math.min(15, Number.isFinite(settings.gapMm) ? settings.gapMm : 3));
  const titleOffsetMm = settings.titleText.trim() ? 8 : 0;

  const usableW = Math.max(10, pageWidthMm - marginMm * 2);
  const maxContentY = pageHeightMm - marginMm;

  const pages: PlacedPhotoSlot[][] = [];
  let currentPage: PlacedPhotoSlot[] = [];
  let cursorX = marginMm;
  let cursorY = marginMm + titleOffsetMm;
  let rowMaxH = 0;
  let totalPhotos = 0;

  const pushPage = () => {
    if (currentPage.length > 0) {
      pages.push(currentPage);
      currentPage = [];
    }
    cursorX = marginMm;
    cursorY = marginMm + titleOffsetMm;
    rowMaxH = 0;
  };

  for (const item of items) {
    if (!item.dataUrl) continue;
    const copies = clampPhotoCopies(item.copies);
    const w = clampPhotoMm(item.widthMm, 45, usableW);
    const maxUsableH = Math.max(10, pageHeightMm - marginMm * 2 - titleOffsetMm);
    const h = clampPhotoMm(item.heightMm, 55, maxUsableH);

    for (let c = 0; c < copies; c++) {
      // Wrap to next row if this photo doesn't fit horizontally on the current row
      if (cursorX > marginMm && cursorX + w > marginMm + usableW + 0.01) {
        cursorX = marginMm;
        cursorY += rowMaxH + gapMm;
        rowMaxH = 0;
      }

      // Wrap to next A4 page if this row overflows vertically
      if (cursorY > marginMm + titleOffsetMm && cursorY + h > maxContentY + 0.01) {
        pushPage();
      }

      currentPage.push({
        itemId: item.id,
        slotIndex: totalPhotos,
        dataUrl: item.dataUrl,
        label: item.label,
        xMm: Math.round(cursorX * 100) / 100,
        yMm: Math.round(cursorY * 100) / 100,
        widthMm: w,
        heightMm: h,
        pageIndex: pages.length,
      });

      totalPhotos += 1;
      cursorX += w + gapMm;
      if (h > rowMaxH) rowMaxH = h;
    }
  }

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return {
    pages,
    totalPhotos,
    pageCount: pages.length,
    contentTopMm: marginMm + titleOffsetMm,
    pageWidthMm,
    pageHeightMm,
    orientation,
  };
}
