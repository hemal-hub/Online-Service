export type DocumentFontId =
  | 'hind-siliguri'
  | 'noto-sans-bengali'
  | 'noto-serif-bengali'
  | 'tiro-bangla'
  | 'baloo-da-2'
  | 'mina'
  | 'amiri'
  | 'source-serif-4'
  | 'plus-jakarta-sans';

export interface DocumentFontOption {
  id: DocumentFontId;
  label: string;
  sample: string;
  category: 'বাংলা' | 'আরবি' | 'ইংরেজি';
  cssFamily: string;
}

export const DOCUMENT_FONT_OPTIONS: readonly DocumentFontOption[] = [
  {
    id: 'hind-siliguri',
    label: 'Hind Siliguri (ক্লাসিক বাংলা)',
    sample: 'পরীক্ষার রুটিন ও ফলাফল',
    category: 'বাংলা',
    cssFamily: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif",
  },
  {
    id: 'noto-sans-bengali',
    label: 'Noto Sans Bengali (পরিষ্কার স্যান্স)',
    sample: 'পরীক্ষার রুটিন ও ফলাফল',
    category: 'বাংলা',
    cssFamily: "'Noto Sans Bengali', 'Hind Siliguri', sans-serif",
  },
  {
    id: 'noto-serif-bengali',
    label: 'Noto Serif Bengali (সাহিত্য ও প্রিন্ট)',
    sample: 'পরীক্ষার রুটিন ও ফলাফল',
    category: 'বাংলা',
    cssFamily: "'Noto Serif Bengali', 'Tiro Bangla', serif",
  },
  {
    id: 'tiro-bangla',
    label: 'Tiro Bangla (মাদ্রাসা ও ছাপাখানা)',
    sample: 'পরীক্ষার রুটিন ও ফলাফল',
    category: 'বাংলা',
    cssFamily: "'Tiro Bangla', 'Noto Serif Bengali', serif",
  },
  {
    id: 'baloo-da-2',
    label: 'Baloo Da 2 (মডার্ন ও গোলাকার)',
    sample: 'পরীক্ষার রুটিন ও ফলাফল',
    category: 'বাংলা',
    cssFamily: "'Baloo Da 2', 'Hind Siliguri', sans-serif",
  },
  {
    id: 'mina',
    label: 'Mina (আকর্ষণীয় হেডিং বাংলা)',
    sample: 'পরীক্ষার রুটিন ও ফলাফল',
    category: 'বাংলা',
    cssFamily: "'Mina', 'Noto Sans Bengali', sans-serif",
  },
  {
    id: 'amiri',
    label: 'Amiri (আরবি ও মাদ্রাসা স্টাইল)',
    sample: 'الامتحان الأسبوعي',
    category: 'আরবি',
    cssFamily: "'Amiri', 'Noto Serif Bengali', 'Hind Siliguri', serif",
  },
  {
    id: 'source-serif-4',
    label: 'Source Serif 4 (একাডেমিক সেরিফ)',
    sample: 'Exam Routine & Result',
    category: 'ইংরেজি',
    cssFamily: "'Source Serif 4', 'Noto Serif Bengali', serif",
  },
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans (মডার্ন ইংরেজি)',
    sample: 'Exam Routine & Result',
    category: 'ইংরেজি',
    cssFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
  },
];

export const DEFAULT_DOCUMENT_FONT_ID: DocumentFontId = 'hind-siliguri';
export const DOCUMENT_FONT_SIZE_MIN = 0.75;
export const DOCUMENT_FONT_SIZE_MAX = 1.4;
export const DOCUMENT_FONT_SIZE_STEP = 0.05;

export function resolveDocumentFontId(fontId?: string): DocumentFontId {
  const match = DOCUMENT_FONT_OPTIONS.find((opt) => opt.id === fontId);
  return match ? match.id : DEFAULT_DOCUMENT_FONT_ID;
}

export function resolveDocumentFontFamily(
  fontId?: string,
  fallbackId: DocumentFontId = DEFAULT_DOCUMENT_FONT_ID
): string {
  const match = DOCUMENT_FONT_OPTIONS.find((opt) => opt.id === fontId);
  if (match) return match.cssFamily;
  const fallback = DOCUMENT_FONT_OPTIONS.find((opt) => opt.id === fallbackId);
  return fallback ? fallback.cssFamily : DOCUMENT_FONT_OPTIONS[0].cssFamily;
}

export function resolveDocumentFontScale(scale?: number): number {
  if (typeof scale !== 'number' || !Number.isFinite(scale)) return 1;
  const clamped = Math.min(DOCUMENT_FONT_SIZE_MAX, Math.max(DOCUMENT_FONT_SIZE_MIN, scale));
  return Math.round(clamped * 100) / 100;
}

export function stepDocumentFontScale(current: number | undefined, dir: -1 | 1): number {
  const base = resolveDocumentFontScale(current);
  return resolveDocumentFontScale(base + dir * DOCUMENT_FONT_SIZE_STEP);
}

export function scaleFontPx(basePx: number, scale?: number): string {
  const s = resolveDocumentFontScale(scale);
  return `${(basePx * s).toFixed(2)}px`;
}

export function formatFontScalePercent(scale?: number): string {
  return `${Math.round(resolveDocumentFontScale(scale) * 100)}%`;
}
