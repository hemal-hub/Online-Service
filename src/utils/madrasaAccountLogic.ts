import { resolvePageSize, toBanglaDigits } from './madrasaWeeklyLogic.ts';
import type { MadrasaPageSize } from './madrasaWeeklyLogic.ts';

export type MadrasaAccountDesignId =
  | 'classic-clean'
  | 'emerald-madrasa'
  | 'royal-blue'
  | 'warm-ledger';

export interface MadrasaAccountLineItem {
  id: string;
  label: string;
  amount: number;
}

export interface MadrasaAccountMonth {
  id: string;
  monthLabel: string;
  note?: string;
  incomeItems: MadrasaAccountLineItem[];
  expenseItems: MadrasaAccountLineItem[];
}

export interface MadrasaAccountSignatory {
  id: string;
  title: string;
  name: string;
  signatureDataUrl?: string;
}

export interface MadrasaAccountConfig {
  id: string;
  design: MadrasaAccountDesignId;
  pageSize: MadrasaPageSize;
  fontFamily?: string;
  fontSizeScale?: number;
  // Header
  arabicHeader: string;
  institutionNameBn: string;
  institutionNameEn: string;
  address: string;
  contactInfo: string;
  reportTitle: string;
  subtitle: string;
  logoDataUrl: string;
  showWatermark: boolean;
  watermarkText: string;
  // Labels & Display Options
  incomeHeading: string;
  expenseHeading: string;
  incomeBullet: string;
  expenseBullet: string;
  totalIncomeLabel: string;
  totalExpenseLabel: string;
  surplusLabel: string;
  deficitLabel: string;
  prevSurplusLabel: string;
  prevDeficitLabel: string;
  netSurplusLabel: string;
  netDeficitLabel: string;
  openingBalanceLabel: string;
  grandTotalIncomeLabel: string;
  grandTotalExpenseLabel: string;
  finalBalanceLabel: string;
  currencySuffix: string;
  useBanglaDigits: boolean;
  showCarryForward: boolean;
  showSummaryStrip: boolean;
  showSignatures: boolean;
  openingBalance: number; // positive = পূর্বের আয়, negative = পূর্বের ঋণ
  // Data
  months: MadrasaAccountMonth[];
  footerNote: string;
  signatories: MadrasaAccountSignatory[];
  savedAt?: string;
}

export interface ComputedMadrasaMonth {
  id: string;
  monthLabel: string;
  note: string;
  incomeItems: MadrasaAccountLineItem[];
  expenseItems: MadrasaAccountLineItem[];
  totalIncome: number;
  totalExpense: number;
  monthDiff: number; // income - expense (positive = অবশিষ্ট, negative = ঋণ)
  prevBalance: number; // cumulative before this month (positive = পূর্বের আয়, negative = পূর্বের ঋণ)
  endingBalance: number; // prevBalance + monthDiff
}

export interface ComputedMadrasaAccountReport {
  months: ComputedMadrasaMonth[];
  openingBalance: number;
  grandTotalIncome: number;
  grandTotalExpense: number;
  finalBalance: number;
}

export const MADRASA_ACCOUNT_DESIGNS: Array<{
  id: MadrasaAccountDesignId;
  name: string;
  subtitle: string;
  accentHex: string;
}> = [
  {
    id: 'classic-clean',
    name: 'ক্লাসিক সাদাকালো',
    subtitle: 'আপনার ছবির মার্জিত ও পরিষ্কার প্রিন্ট ফরম্যাট',
    accentHex: '#111827',
  },
  {
    id: 'emerald-madrasa',
    name: 'ইসলামিক এমেরাল্ড',
    subtitle: 'সবুজ হেডার ও প্রিমিয়াম বর্ডার লেআউট',
    accentHex: '#047857',
  },
  {
    id: 'royal-blue',
    name: 'রয়্যাল ব্লু একাডেমি',
    subtitle: 'নীল অফিসিয়াল হিসাব বিবরণী স্টাইল',
    accentHex: '#1E3A8A',
  },
  {
    id: 'warm-ledger',
    name: 'ওয়ার্ম লেজার খাতা',
    subtitle: 'হালকা ব্রোঞ্জ ও ঐতিহ্যবাহী হিসাব খাতা লুক',
    accentHex: '#92400E',
  },
];

const BN_TO_EN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function parseLocalizedNumber(raw: string | number): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }
  const normalized = String(raw)
    .replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] ?? d)
    .replace(/[^0-9.\-]/g, '');
  if (!normalized || normalized === '-' || normalized === '.') return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatSouthAsianGrouped(absValue: number): string {
  const rounded = Math.round(Math.abs(absValue) * 100) / 100;
  const [intPart, decPart] = String(rounded).split('.');
  let formattedInt = intPart;
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3);
    const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    formattedInt = `${rest},${last3}`;
  }
  return decPart ? `${formattedInt}.${decPart}` : formattedInt;
}

export function formatMadrasaAmount(
  amount: number,
  useBanglaDigits: boolean,
  currencySuffix = '/='
): string {
  const grouped = formatSouthAsianGrouped(amount);
  const localized = useBanglaDigits ? toBanglaDigits(grouped) : grouped;
  return `${localized}${currencySuffix}`;
}

export function computeMadrasaAccountReport(
  config: Pick<MadrasaAccountConfig, 'months' | 'openingBalance' | 'showCarryForward'>
): ComputedMadrasaAccountReport {
  const opening = Number.isFinite(config.openingBalance) ? config.openingBalance : 0;
  let running = config.showCarryForward ? opening : 0;
  let grandTotalIncome = 0;
  let grandTotalExpense = 0;

  const computedMonths: ComputedMadrasaMonth[] = (config.months || []).map((month) => {
    const incomeItems = Array.isArray(month.incomeItems) ? month.incomeItems : [];
    const expenseItems = Array.isArray(month.expenseItems) ? month.expenseItems : [];

    const totalIncome = incomeItems.reduce(
      (sum, item) => sum + Math.max(0, Number.isFinite(item.amount) ? item.amount : 0),
      0
    );
    const totalExpense = expenseItems.reduce(
      (sum, item) => sum + Math.max(0, Number.isFinite(item.amount) ? item.amount : 0),
      0
    );
    const monthDiff = Math.round((totalIncome - totalExpense) * 100) / 100;
    const prevBalance = config.showCarryForward ? Math.round(running * 100) / 100 : 0;
    const endingBalance = config.showCarryForward
      ? Math.round((prevBalance + monthDiff) * 100) / 100
      : monthDiff;

    running = config.showCarryForward ? endingBalance : 0;
    grandTotalIncome += totalIncome;
    grandTotalExpense += totalExpense;

    return {
      id: month.id,
      monthLabel: month.monthLabel || '',
      note: month.note || '',
      incomeItems,
      expenseItems,
      totalIncome: Math.round(totalIncome * 100) / 100,
      totalExpense: Math.round(totalExpense * 100) / 100,
      monthDiff,
      prevBalance,
      endingBalance,
    };
  });

  const roundedGrandIncome = Math.round(grandTotalIncome * 100) / 100;
  const roundedGrandExpense = Math.round(grandTotalExpense * 100) / 100;
  const finalBalance = Math.round(
    ((config.showCarryForward ? opening : 0) + roundedGrandIncome - roundedGrandExpense) * 100
  ) / 100;

  return {
    months: computedMonths,
    openingBalance: opening,
    grandTotalIncome: roundedGrandIncome,
    grandTotalExpense: roundedGrandExpense,
    finalBalance,
  };
}

export function createDefaultMadrasaAccount(): MadrasaAccountConfig {
  const ts = Date.now();
  return {
    id: `ma-${ts}`,
    design: 'classic-clean',
    pageSize: 'a4',
    fontFamily: 'noto-sans-bengali',
    fontSizeScale: 1,
    arabicHeader: '',
    institutionNameBn: 'নীলকণ্ঠপুর মারকযুত তাক্বওয়া আল-ইসলামিয়া মাদরাসা',
    institutionNameEn: 'Nilkanthpur Markazut Taqwa Al-Islamia Madrasa',
    address: 'নীলকণ্ঠপুর, সুখারী, আটপাড়া।',
    contactInfo: '',
    reportTitle: '২০২৫ইং এর হিসাব',
    subtitle: 'মাসওয়ারী আয় ও ব্যয়ের বিবরণী',
    logoDataUrl: '',
    showWatermark: true,
    watermarkText: '২০২৫',
    incomeHeading: 'আয়',
    expenseHeading: 'ব্যয়',
    incomeBullet: '•',
    expenseBullet: '*',
    totalIncomeLabel: 'মোট আয়',
    totalExpenseLabel: 'মোট ব্যয়',
    surplusLabel: 'অবশিষ্ট',
    deficitLabel: 'ঋণ',
    prevSurplusLabel: 'পূর্বের আয়',
    prevDeficitLabel: 'পূর্বের ঋণ',
    netSurplusLabel: 'মোট অবশিষ্ট',
    netDeficitLabel: 'মোট ঋণ',
    openingBalanceLabel: 'প্রারম্ভিক জের',
    grandTotalIncomeLabel: 'সর্বমোট আয়',
    grandTotalExpenseLabel: 'সর্বমোট ব্যয়',
    finalBalanceLabel: 'চূড়ান্ত স্থিতি',
    currencySuffix: '/=',
    useBanglaDigits: true,
    showCarryForward: true,
    showSummaryStrip: true,
    showSignatures: true,
    openingBalance: 0,
    months: [
      {
        id: `m-apr-${ts}`,
        monthLabel: 'এপ্রিল ২৫ইং',
        note: '',
        incomeItems: [
          { id: `apr-i1-${ts}`, label: 'ভর্তি বাবদ', amount: 22000 },
          { id: `apr-i2-${ts}`, label: 'দাতা বাবদ', amount: 51480 },
        ],
        expenseItems: [
          { id: `apr-e1-${ts}`, label: 'শিক্ষক বেতন', amount: 22360 },
          { id: `apr-e2-${ts}`, label: 'ইত্যাদি খরচ', amount: 49900 },
        ],
      },
      {
        id: `m-may-${ts}`,
        monthLabel: 'মে ২৫ইং',
        note: '',
        incomeItems: [
          { id: `may-i1-${ts}`, label: 'ভর্তি বাবদ', amount: 1200 },
          { id: `may-i2-${ts}`, label: 'বেতন বাবদ', amount: 11710 },
          { id: `may-i3-${ts}`, label: 'দাতা বাবদ', amount: 25880 },
        ],
        expenseItems: [
          { id: `may-e1-${ts}`, label: 'শিক্ষক বেতন', amount: 29500 },
          { id: `may-e2-${ts}`, label: 'ইত্যাদি খরচ', amount: 13435 },
        ],
      },
      {
        id: `m-jun-${ts}`,
        monthLabel: 'জুন ২৫ইং',
        note: '',
        incomeItems: [
          { id: `jun-i1-${ts}`, label: 'ভর্তি বাবদ', amount: 5900 },
          { id: `jun-i2-${ts}`, label: 'বেতন বাবদ', amount: 15400 },
          { id: `jun-i3-${ts}`, label: 'দাতা বাবদ', amount: 20100 },
        ],
        expenseItems: [
          { id: `jun-e1-${ts}`, label: 'শিক্ষক বেতন', amount: 27500 },
          { id: `jun-e2-${ts}`, label: 'ইত্যাদি খরচ', amount: 30740 },
        ],
      },
    ],
    footerNote: '',
    signatories: [
      { id: `sig-1-${ts}`, title: 'হিসাব রক্ষক / ক্যাশিয়ার', name: '' },
      { id: `sig-2-${ts}`, title: 'মুহতামিম / সভাপতি', name: '' },
    ],
  };
}

export function createBlankMadrasaAccount(): MadrasaAccountConfig {
  const ts = Date.now();
  return {
    ...createDefaultMadrasaAccount(),
    id: `ma-${ts}`,
    institutionNameBn: 'মাদরাসার নাম লিখুন',
    institutionNameEn: '',
    address: 'ঠিকানা লিখুন',
    contactInfo: '',
    reportTitle: 'আয়-ব্যয়ের হিসাব',
    subtitle: 'মাসওয়ারী বিবরণী',
    watermarkText: '',
    showWatermark: false,
    openingBalance: 0,
    months: [
      {
        id: `m-1-${ts}`,
        monthLabel: 'জানুয়ারি ২০২৭ইং',
        note: '',
        incomeItems: [
          { id: `i-1-${ts}`, label: 'ভর্তি বাবদ', amount: 0 },
          { id: `i-2-${ts}`, label: 'বেতন বাবদ', amount: 0 },
        ],
        expenseItems: [
          { id: `e-1-${ts}`, label: 'শিক্ষক বেতন', amount: 0 },
          { id: `e-2-${ts}`, label: 'ইত্যাদি খরচ', amount: 0 },
        ],
      },
    ],
    footerNote: '',
  };
}

function safeKey(uid: string, suffix: string): string {
  const safe = (uid || 'guest').replace(/[^a-zA-Z0-9_\-]/g, '_');
  return `hos_madrasa_account_${suffix}_${safe}`;
}

export function loadDraftMadrasaAccount(uid: string): MadrasaAccountConfig {
  try {
    const raw = localStorage.getItem(safeKey(uid, 'draft'));
    if (!raw) return createDefaultMadrasaAccount();
    const parsed = JSON.parse(raw) as Partial<MadrasaAccountConfig>;
    if (!parsed || !Array.isArray(parsed.months) || parsed.months.length === 0) {
      return createDefaultMadrasaAccount();
    }
    const def = createDefaultMadrasaAccount();
    return {
      ...def,
      ...parsed,
      pageSize: resolvePageSize(parsed.pageSize),
      openingBalance: Number.isFinite(parsed.openingBalance) ? Number(parsed.openingBalance) : 0,
      months: parsed.months.map((m, idx) => ({
        id: m.id || `m-loaded-${idx}`,
        monthLabel: m.monthLabel || '',
        note: m.note || '',
        incomeItems: Array.isArray(m.incomeItems) ? m.incomeItems : [],
        expenseItems: Array.isArray(m.expenseItems) ? m.expenseItems : [],
      })),
      signatories: Array.isArray(parsed.signatories) ? parsed.signatories : def.signatories,
    };
  } catch {
    return createDefaultMadrasaAccount();
  }
}

export function persistDraftMadrasaAccount(config: MadrasaAccountConfig, uid: string): void {
  try {
    localStorage.setItem(safeKey(uid, 'draft'), JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
}

export function loadSavedMadrasaAccounts(uid: string): MadrasaAccountConfig[] {
  try {
    const raw = localStorage.getItem(safeKey(uid, 'saved'));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedMadrasaAccounts(list: MadrasaAccountConfig[], uid: string): void {
  try {
    localStorage.setItem(safeKey(uid, 'saved'), JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}
