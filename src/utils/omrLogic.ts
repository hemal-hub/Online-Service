import { OmrLanguageMode, OmrOptionCount, OmrSheetConfig } from '../types';
import { getLocalIsoDate } from './documentLogic';

export const OMR_QUESTION_PRESETS = [20, 25, 30, 40, 50, 60, 80, 100] as const;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function createDefaultOmrConfig(): OmrSheetConfig {
  return {
    id: `omr-${Date.now()}`,
    pageMode: 'both',
    institutionName: 'মাধ্যমিক ও উচ্চমাধ্যমিক শিক্ষাবোর্ড',
    institutionSubtitle: 'আদর্শ উচ্চ বিদ্যালয় ও কলেজ (পরীক্ষা কেন্দ্র)',
    eiinOrCode: 'EIIN: 112233',
    logoDataUrl: '',
    showLogo: false,
    examTitle: 'এস.এস.সি / এইচ.এস.সি পরীক্ষা',
    examYear: '2026',
    page1Subtitle: 'নৈর্ব্যক্তিক অভীক্ষার উত্তরপত্র',
    subjectName: 'বাংলা / ইংরেজি / গণিত',
    className: 'দশম শ্রেণি (Class Ten)',
    examDate: getLocalIsoDate(),
    durationText: '৩০ মিনিট',
    fullMarks: '৩০',
    language: 'bn',
    colorTheme: 'scanner-pink',
    questionCount: 30,
    optionCount: 4,
    rollDigits: 6,
    includeRegNo: true,
    regDigits: 10,
    includeSubjectCode: true,
    includeSetCode: true,
    setCodeCount: 4,
    showTimingMarks: true,
    showInstructions: true,
    warningBannerText: 'উত্তরপত্রে নির্ধারিত স্থান ব্যতীত কোনো অবাঞ্ছিত দাগ দেয়া বা কোনো কিছু লেখা যাবে না',
    instructionsText: 'অবশ্যই কালো কালির বল-পয়েন্ট কলম দিয়ে বৃত্ত ভরাট করতে হবে',
    lithoCode: '1400000032',
    page2ExamTypes: ['জেএসসি', 'এসএসসি', 'এইচএসসি'],
    includeExtraSheetsBox: true,
    showPage2MarksGrid: true,
    footerLeftLabel: 'পরীক্ষার্থীর স্বাক্ষর',
    footerRightLabel: 'কক্ষ প্রত্যবেক্ষকের স্বাক্ষর ও তারিখ',
  };
}

export function toLanguageDigits(value: number | string, language: OmrLanguageMode): string {
  const str = String(value);
  if (language === 'en') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatOmrYearBoxes(year: string | undefined, language: OmrLanguageMode): string[] {
  const digits = (year || '2026').replace(/\D/g, '').slice(0, 4).padEnd(4, ' ');
  return digits.split('').map((ch) => (/\d/.test(ch) ? toLanguageDigits(ch, language) : ''));
}

export function getOmrDigitLabels(language: OmrLanguageMode): string[] {
  return Array.from({ length: 10 }, (_, idx) => toLanguageDigits(idx, language));
}

export function getOmrOptionLabels(
  language: OmrLanguageMode,
  optionCount: OmrOptionCount
): string[] {
  if (language === 'bn') {
    return optionCount === 5 ? ['ক', 'খ', 'গ', 'ঘ', 'ঙ'] : ['ক', 'খ', 'গ', 'ঘ'];
  }
  return optionCount === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
}

export function getOmrSetLabels(language: OmrLanguageMode, setCount: number): string[] {
  const safeCount = Math.min(4, Math.max(2, Math.floor(setCount) || 4));
  const pool = language === 'bn' ? ['ক', 'খ', 'গ', 'ঘ'] : ['A', 'B', 'C', 'D'];
  return pool.slice(0, safeCount);
}

export function formatOmrQuestionNumber(
  num: number,
  language: OmrLanguageMode,
  _totalQuestions?: number
): string {
  return toLanguageDigits(num, language);
}

export interface OmrGridLayout {
  columnCount: 2 | 3 | 4;
  rowsPerColumn: number;
  columns: number[][];
}

/**
 * Distributes 1..questionCount cleanly into balanced columns so 20 to 100 MCQ items
 * always align symmetrically and fit comfortably within a single A4 portrait sheet.
 */
export function computeOmrColumnChunks(questionCount: number): OmrGridLayout {
  const count = Math.min(100, Math.max(10, Math.floor(questionCount) || 30));
  const columnCount: 2 | 3 | 4 = count <= 40 ? 2 : count <= 60 ? 3 : 4;
  const rowsPerColumn = Math.ceil(count / columnCount);

  const columns: number[][] = [];
  for (let col = 0; col < columnCount; col += 1) {
    const start = col * rowsPerColumn + 1;
    const end = Math.min(count, (col + 1) * rowsPerColumn);
    const items: number[] = [];
    for (let q = start; q <= end; q += 1) {
      items.push(q);
    }
    columns.push(items);
  }

  return { columnCount, rowsPerColumn, columns };
}

export interface OmrPage1Split {
  topColumns: number[][];
  bottomColumns: number[][];
}

/**
 * Splits Page 1 MCQ questions matching Photo 1:
 * - Up to 40 questions: 2 side-by-side columns on the left of Roll/Reg/Set/Subject Code.
 * - 41 to 100 questions: first 36 questions stay in the 2 left columns beside Roll/Reg,
 *   and the remaining questions distribute evenly across 4 lower columns within the same A4 page.
 */
export function computePage1McqSplit(questionCount: number): OmrPage1Split {
  const count = Math.min(100, Math.max(10, Math.floor(questionCount) || 30));
  if (count <= 40) {
    const topRows = Math.ceil(count / 2);
    const col1: number[] = [];
    const col2: number[] = [];
    for (let q = 1; q <= topRows; q += 1) col1.push(q);
    for (let q = topRows + 1; q <= count; q += 1) col2.push(q);
    return {
      topColumns: [col1, col2].filter((c) => c.length > 0),
      bottomColumns: [],
    };
  }

  const topCount = 36;
  const col1 = Array.from({ length: 18 }, (_, i) => i + 1);
  const col2 = Array.from({ length: 18 }, (_, i) => i + 19);

  const remaining = count - topCount;
  const bottomColCount = remaining <= 24 ? 3 : 4;
  const bottomRows = Math.ceil(remaining / bottomColCount);
  const bottomColumns: number[][] = [];
  for (let c = 0; c < bottomColCount; c += 1) {
    const start = topCount + c * bottomRows + 1;
    const end = Math.min(count, topCount + (c + 1) * bottomRows);
    if (start <= end) {
      const items: number[] = [];
      for (let q = start; q <= end; q += 1) items.push(q);
      bottomColumns.push(items);
    }
  }

  return {
    topColumns: [col1, col2],
    bottomColumns,
  };
}

/**
 * Generates an optical Litho Code strip (24 binary squares) deterministically from the Litho code string.
 */
export function computeLithoPattern(lithoCode: string | undefined): boolean[] {
  const clean = (lithoCode || '1400000032').trim() || '1400000032';
  const bits: boolean[] = [true, false, true, true];
  for (let i = 0; i < 20; i += 1) {
    const chCode = clean.charCodeAt(i % clean.length);
    bits.push(((chCode + i * 7) % 3) === 0 || (i > 0 && bits[i - 1] === false && i % 4 === 1));
  }
  return bits.slice(0, 24);
}

export function validateOmrConfig(config: OmrSheetConfig): string | null {
  if (!config.institutionName.trim()) {
    return 'অনুগ্রহ করে স্কুল, বোর্ড বা প্রতিষ্ঠানের নাম লিখুন।';
  }
  if (!config.examTitle.trim()) {
    return 'অনুগ্রহ করে পরীক্ষার নাম লিখুন।';
  }
  if (config.questionCount < 10 || config.questionCount > 100) {
    return 'প্রশ্নের সংখ্যা ১০ থেকে ১০০ এর মধ্যে হতে হবে।';
  }
  if (config.rollDigits < 4 || config.rollDigits > 10) {
    return 'রোল নম্বরের ঘর ৪ থেকে ১০ এর মধ্যে হতে হবে।';
  }
  return null;
}
