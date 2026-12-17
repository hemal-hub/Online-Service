export type DateMakerFontStyle = 'serif' | 'sans' | 'mono';

export interface DateMakerConfig {
  label1: string;
  date1: string;
  label2: string;
  date2: string;
  showThirdLine: boolean;
  label3: string;
  value3: string;
  columns: number;
  rows: number;
  fontSizePt: number;
  lineHeight: number;
  colGapMm: number;
  rowGapMm: number;
  paddingTopMm: number;
  paddingXMm: number;
  fontStyle: DateMakerFontStyle;
  isBold: boolean;
  showCutGuides: boolean;
}

export interface DateMakerPreset {
  id: string;
  label: string;
  columns: number;
  rows: number;
  fontSizePt: number;
  rowGapMm: number;
  colGapMm: number;
  paddingTopMm: number;
  paddingXMm: number;
}

export const DATE_MAKER_PRESETS: DateMakerPreset[] = [
  {
    id: 'pdf-exact',
    label: 'হুবহু PDF (৫×১৭ = ৮৫টি)',
    columns: 5,
    rows: 17,
    fontSizePt: 11,
    rowGapMm: 5.5,
    colGapMm: 4,
    paddingTopMm: 11,
    paddingXMm: 11,
  },
  {
    id: 'medium-4x12',
    label: 'মাঝারি (৪×১২ = ৪৮টি)',
    columns: 4,
    rows: 12,
    fontSizePt: 12.5,
    rowGapMm: 8,
    colGapMm: 6,
    paddingTopMm: 13,
    paddingXMm: 12,
  },
  {
    id: 'dense-6x20',
    label: 'ঘন (৬×২০ = ১২০টি)',
    columns: 6,
    rows: 20,
    fontSizePt: 9.5,
    rowGapMm: 3.5,
    colGapMm: 3,
    paddingTopMm: 9,
    paddingXMm: 8,
  },
  {
    id: 'large-3x10',
    label: 'বড় ফন্ট (৩×১০ = ৩০টি)',
    columns: 3,
    rows: 10,
    fontSizePt: 14,
    rowGapMm: 11,
    colGapMm: 8,
    paddingTopMm: 14,
    paddingXMm: 14,
  },
];

const ADMIN_DATE_MAKER_STORAGE_KEY = 'hos_admin_date_maker_v1';

export function createDefaultDateMakerConfig(): DateMakerConfig {
  return {
    label1: 'MFG',
    date1: '01-01-27',
    label2: 'Exp',
    date2: '01-02-27',
    showThirdLine: false,
    label3: 'Batch',
    value3: 'B-01',
    columns: 5,
    rows: 17,
    fontSizePt: 11,
    lineHeight: 1.25,
    colGapMm: 4,
    rowGapMm: 5.5,
    paddingTopMm: 11,
    paddingXMm: 11,
    fontStyle: 'serif',
    isBold: false,
    showCutGuides: false,
  };
}

export function clampDateMakerConfig(raw: Partial<DateMakerConfig>): DateMakerConfig {
  const base = createDefaultDateMakerConfig();
  const clampNum = (val: unknown, fallback: number, min: number, max: number): number => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  const validFont: DateMakerFontStyle =
    raw.fontStyle === 'sans' || raw.fontStyle === 'mono' || raw.fontStyle === 'serif'
      ? raw.fontStyle
      : base.fontStyle;

  return {
    label1: typeof raw.label1 === 'string' ? raw.label1.slice(0, 24) : base.label1,
    date1: typeof raw.date1 === 'string' ? raw.date1.slice(0, 32) : base.date1,
    label2: typeof raw.label2 === 'string' ? raw.label2.slice(0, 24) : base.label2,
    date2: typeof raw.date2 === 'string' ? raw.date2.slice(0, 32) : base.date2,
    showThirdLine: typeof raw.showThirdLine === 'boolean' ? raw.showThirdLine : base.showThirdLine,
    label3: typeof raw.label3 === 'string' ? raw.label3.slice(0, 24) : base.label3,
    value3: typeof raw.value3 === 'string' ? raw.value3.slice(0, 32) : base.value3,
    columns: Math.round(clampNum(raw.columns, base.columns, 2, 8)),
    rows: Math.round(clampNum(raw.rows, base.rows, 4, 25)),
    fontSizePt: clampNum(raw.fontSizePt, base.fontSizePt, 7.5, 18),
    lineHeight: clampNum(raw.lineHeight, base.lineHeight, 1.0, 1.8),
    colGapMm: clampNum(raw.colGapMm, base.colGapMm, 1, 16),
    rowGapMm: clampNum(raw.rowGapMm, base.rowGapMm, 1, 18),
    paddingTopMm: clampNum(raw.paddingTopMm, base.paddingTopMm, 4, 25),
    paddingXMm: clampNum(raw.paddingXMm, base.paddingXMm, 4, 25),
    fontStyle: validFont,
    isBold: typeof raw.isBold === 'boolean' ? raw.isBold : base.isBold,
    showCutGuides: typeof raw.showCutGuides === 'boolean' ? raw.showCutGuides : base.showCutGuides,
  };
}

/**
 * Formats an ISO YYYY-MM-DD date string into DD-MM-YY (matching PDF format: 01-01-27).
 */
export function formatIsoToShortDdMmYy(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const yy = match[1].slice(-2);
  return `${match[3]}-${match[2]}-${yy}`;
}

/**
 * Parses DD-MM-YY or DD-MM-YYYY (with - or /) and adds N months cleanly,
 * returning DD-MM-YY (e.g., addMonthsToShortDate('01-01-27', 1) === '01-02-27').
 */
export function addMonthsToShortDate(dateText: string, monthsToAdd: number): string {
  const cleaned = dateText.trim();
  const match = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/.exec(cleaned);
  if (!match) return cleaned;

  const day = Math.min(31, Math.max(1, Number(match[1])));
  const month = Math.min(12, Math.max(1, Number(match[2])));
  const rawYear = Number(match[3]);
  const fullYear = match[3].length === 2 ? 2000 + rawYear : rawYear;

  const dt = new Date(fullYear, month - 1, day);
  if (Number.isNaN(dt.getTime())) return cleaned;
  dt.setMonth(dt.getMonth() + monthsToAdd);

  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yy = String(dt.getFullYear()).slice(-2);
  return `${dd}-${mm}-${yy}`;
}

export function getTotalDateMakerStickers(config: Pick<DateMakerConfig, 'columns' | 'rows'>): number {
  return Math.max(1, config.columns) * Math.max(1, config.rows);
}

export function loadAdminDateMakerConfig(): DateMakerConfig {
  if (typeof window === 'undefined') return createDefaultDateMakerConfig();
  try {
    const raw = window.localStorage.getItem(ADMIN_DATE_MAKER_STORAGE_KEY);
    if (!raw) return createDefaultDateMakerConfig();
    return clampDateMakerConfig(JSON.parse(raw) as Partial<DateMakerConfig>);
  } catch {
    return createDefaultDateMakerConfig();
  }
}

export function persistAdminDateMakerConfig(config: DateMakerConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_DATE_MAKER_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota errors
  }
}

const USER_DATE_MAKER_STORAGE_PREFIX = 'hos_user_date_maker_v1_';

export function loadUserDateMakerConfig(uid?: string): DateMakerConfig {
  if (typeof window === 'undefined') return createDefaultDateMakerConfig();
  try {
    const key = `${USER_DATE_MAKER_STORAGE_PREFIX}${uid || 'guest'}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return createDefaultDateMakerConfig();
    return clampDateMakerConfig(JSON.parse(raw) as Partial<DateMakerConfig>);
  } catch {
    return createDefaultDateMakerConfig();
  }
}

export function persistUserDateMakerConfig(config: DateMakerConfig, uid?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${USER_DATE_MAKER_STORAGE_PREFIX}${uid || 'guest'}`;
    window.localStorage.setItem(key, JSON.stringify(config));
  } catch {
    // Ignore quota errors
  }
}
