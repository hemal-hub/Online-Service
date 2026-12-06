import { OmrLanguageMode, OmrOptionCount, OmrSheetConfig } from '../types';
import { getLocalIsoDate } from './documentLogic';

export const OMR_QUESTION_PRESETS = [20, 25, 30, 40, 50, 60, 80, 100] as const;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function createDefaultOmrConfig(): OmrSheetConfig {
  return {
    id: `omr-${Date.now()}`,
    institutionName: 'আদর্শ উচ্চ বিদ্যালয় ও কলেজ',
    institutionSubtitle: 'উপজেলা সদর, জেলা — মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড',
    eiinOrCode: 'EIIN: 112233',
    logoDataUrl: '',
    showLogo: true,
    examTitle: 'বার্ষিক ও নির্বাচনি বহুনির্বাচনি পরীক্ষা - ২০২৬',
    subjectName: 'বাংলা / ইংরেজি / গণিত / বিজ্ঞান',
    className: 'দশম শ্রেণি (Class Ten)',
    examDate: getLocalIsoDate(),
    durationText: '৪০ মিনিট',
    fullMarks: '৪০',
    language: 'bn',
    colorTheme: 'scanner-pink',
    questionCount: 40,
    optionCount: 4,
    rollDigits: 6,
    includeRegNo: true,
    regDigits: 8,
    includeSubjectCode: true,
    includeSetCode: true,
    setCodeCount: 4,
    showTimingMarks: true,
    showInstructions: true,
    instructionsText:
      '১. উত্তরপত্রে কালো বলপয়েন্ট কলম দিয়ে বৃত্ত সম্পূর্ণ ভরাট করুন। ২. একই প্রশ্নে একাধিক বৃত্ত ভরাট বা কাটাকাটি করলে উত্তর বাতিল হবে। ৩. উত্তরপত্র ভাঁজ বা ময়লা করবেন না।',
    footerLeftLabel: 'পরীক্ষার্থীর স্বাক্ষর',
    footerRightLabel: 'কক্ষ পরিদর্শকের স্বাক্ষর',
  };
}

export function toLanguageDigits(value: number | string, language: OmrLanguageMode): string {
  const str = String(value);
  if (language === 'en') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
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
  totalQuestions: number
): string {
  const minWidth = totalQuestions >= 100 ? 3 : 2;
  const padded = String(num).padStart(minWidth, '0');
  return toLanguageDigits(padded, language);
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
  const count = Math.min(100, Math.max(10, Math.floor(questionCount) || 40));
  const columnCount: 2 | 3 | 4 = count <= 30 ? 2 : count <= 60 ? 3 : 4;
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

export function validateOmrConfig(config: OmrSheetConfig): string | null {
  if (!config.institutionName.trim()) {
    return 'অনুগ্রহ করে স্কুল বা প্রতিষ্ঠানের নাম লিখুন।';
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
