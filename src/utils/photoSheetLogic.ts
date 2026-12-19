export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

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
 * Standard print-ready image presets.
 * Note: "55 × 45 মিমি (5.5×4.5 সেমি)" passport photo is portrait:
 * 45 mm wide × 55 mm tall → 531 × 650 px at 300 DPI.
 */
export const PHOTO_PRINT_PRESETS: PhotoPresetDef[] = [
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
 * onto one or more A4 sheets (210 × 297 mm) with zero overlaps.
 */
export function computePhotoSheetLayout(
  items: PhotoSheetItem[],
  settings: PhotoSheetSettings
): PhotoSheetLayoutResult {
  const marginMm = Math.max(4, Math.min(25, Number.isFinite(settings.marginMm) ? settings.marginMm : 8));
  const gapMm = Math.max(0, Math.min(15, Number.isFinite(settings.gapMm) ? settings.gapMm : 3));
  const titleOffsetMm = settings.titleText.trim() ? 8 : 0;

  const usableW = A4_WIDTH_MM - marginMm * 2;
  const maxContentY = A4_HEIGHT_MM - marginMm;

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
    const maxUsableH = A4_HEIGHT_MM - marginMm * 2 - titleOffsetMm;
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
  };
}
