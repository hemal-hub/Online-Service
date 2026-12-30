export type WeeklyExamDesignId =
  | 'classic-exact'
  | 'emerald-madrasa'
  | 'royal-blue'
  | 'modern-teal';

export interface WeeklyExtraColumn {
  id: string;
  label: string;
}

export interface WeeklySubjectRow {
  id: string;
  subject: string;
  task: string;
  extraValues?: Record<string, string>;
}

export interface WeeklyDayBlock {
  id: string;
  dayName: string;
  rows: WeeklySubjectRow[];
}

export type MadrasaPageSize = 'a4' | 'legal';

export const MADRASA_PAGE_DIMENSIONS: Record<
  MadrasaPageSize,
  {
    widthMm: number;
    heightMm: number;
    innerMinHeightMm: number;
    label: string;
    shortLabel: string;
    cssSize: string;
  }
> = {
  a4: {
    widthMm: 210,
    heightMm: 297,
    innerMinHeightMm: 280,
    label: 'A4 (210 × 297 মিমি)',
    shortLabel: 'A4',
    cssSize: 'A4',
  },
  legal: {
    widthMm: 215.9,
    heightMm: 355.6,
    innerMinHeightMm: 338,
    label: 'Legal (215.9 × 355.6 মিমি)',
    shortLabel: 'Legal',
    cssSize: 'legal',
  },
};

export function resolvePageSize(size?: string): MadrasaPageSize {
  return size === 'legal' ? 'legal' : 'a4';
}

export interface MadrasaWeeklyListConfig {
  id: string;
  design: WeeklyExamDesignId;
  pageSize?: MadrasaPageSize;
  fontFamily?: string;
  fontSizeScale?: number;
  institutionName: string;
  address: string;
  classLabel: string;
  listTitle: string;
  sheetNoLabel: string;
  dateRangeText: string;
  colDayLabel: string;
  colSubjectLabel: string;
  colTaskLabel: string;
  extraColumns: WeeklyExtraColumn[];
  showDottedLines: boolean;
  logoDataUrl?: string;
  showWatermark?: boolean;
  days: WeeklyDayBlock[];
  instructionsHeading: string;
  instructions: string[];
  teacherTitle: string;
  teacherNameAndPhone: string;
  teacherSignatureDataUrl?: string;
  secondarySignTitle?: string;
  secondarySignName?: string;
  secondarySignatureDataUrl?: string;
  footerNote?: string;
  savedAt?: string;
}

export const MADRASA_WEEKLY_DESIGNS: Array<{
  id: WeeklyExamDesignId;
  name: string;
  subtitle: string;
  accentHex: string;
}> = [
  {
    id: 'classic-exact',
    name: 'মূল সাদাকালো ফরম্যাট',
    subtitle: 'আপনার দেওয়া ছবির হুবহু A4 প্রিন্ট ফরম্যাট',
    accentHex: '#111827',
  },
  {
    id: 'emerald-madrasa',
    name: 'ইসলামিক এমেরাল্ড',
    subtitle: 'সবুজ হেডার ও পরিষ্কার বর্ডার ডিজাইন',
    accentHex: '#047857',
  },
  {
    id: 'royal-blue',
    name: 'রয়্যাল ব্লু একাডেমি',
    subtitle: 'নীল হেডার ও প্রফেশনাল টেবিল স্টাইল',
    accentHex: '#1E3A8A',
  },
  {
    id: 'modern-teal',
    name: 'মডার্ন টিল',
    subtitle: 'টিল অ্যাকসেন্ট ও আধুনিক লুক',
    accentHex: '#0F766E',
  },
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export const DEFAULT_WEEKLY_SUBJECTS = [
  'আরবী',
  'বাংলা',
  'ইংরেজি',
  'গণিত',
  '৫ম বিষয়',
  '৬ষ্ঠ বিষয়',
];

function makeRows(prefix: string, tasks: string[]): WeeklySubjectRow[] {
  return DEFAULT_WEEKLY_SUBJECTS.map((subject, idx) => ({
    id: `${prefix}-s-${idx + 1}`,
    subject,
    task: tasks[idx] ?? '',
    extraValues: {},
  }));
}

export function createDefaultMadrasaWeeklyList(): MadrasaWeeklyListConfig {
  return {
    id: `wl-${Date.now()}`,
    design: 'classic-exact',
    pageSize: 'a4',
    institutionName: 'আল-আকসা মডেল মাদরাসা',
    address: 'পদমশ্রী সিমেরহাটি, মদন, নেত্রকোনা ।',
    classLabel: 'শ্রেণি : প্লে/২০২৬ইং',
    listTitle: 'সাপ্তাহিক পরিক্ষার তালিকা',
    sheetNoLabel: 'শিট নং :- ০৯',
    dateRangeText: 'তারিখ: ২০/০৬/২৬ ইং হইতে ২৫/০৬/২৬ ইং পর্যন্ত ।',
    colDayLabel: 'দিন',
    colSubjectLabel: 'বিষয়',
    colTaskLabel: 'পড়া / বাড়ির কাজ',
    extraColumns: [],
    showDottedLines: false,
    logoDataUrl: '',
    showWatermark: false,
    days: [
      {
        id: 'day-sat',
        dayName: 'শনিবার',
        rows: makeRows('sat', ['বোর্ড কর্তৃক আয়োজিত জোড় উপলক্ষে মাদরাসা বন্ধ', '', '', '', '', '']),
      },
      {
        id: 'day-sun',
        dayName: 'রবিবার',
        rows: makeRows('sun', [
          '“ ن ” লিখা ও শিখা। ছন্দ ছাড়া',
          '“ণ” লিখা ও শিখা। ছন্দ ছাড়া',
          '২ নং ভাগের letter লিখা ও শিখা।',
          '১৮ লিখা ও শিখা ও ১ যোগের নামতা।',
          '',
          '',
        ]),
      },
      {
        id: 'day-mon',
        dayName: 'সোমবার',
        rows: makeRows('mon', [
          '“ , ” লিখা ও শিখা। ছন্দ ছাড়া',
          '“ণ” লিখা ও শিখা। ছন্দ ছাড়া',
          'Capital letters লিখা ও শিখা। শব্দার্থ',
          '১৮ লিখা ও শিখা ও ১ যোগের নামতা।',
          '',
          '',
        ]),
      },
      {
        id: 'day-tue',
        dayName: 'মঙ্গলবার',
        rows: makeRows('tue', [
          '“ , ” লিখা ও শিখা। ছন্দ ছাড়া',
          '“ণ” লিখা ও শিখা। ছন্দ ছাড়া',
          '২ নং ভাগের letter লিখা ও শিখা।',
          '১৯ লিখা ও শিখা ও ১ যোগের নামতা।',
          '',
          '',
        ]),
      },
      {
        id: 'day-wed',
        dayName: 'বুধবার',
        rows: makeRows('wed', [
          '“ , ” লিখা ও শিখা। ছন্দ ছাড়া',
          '“ ত ” লিখা ও শিখা। ছন্দ ছাড়া',
          '২ নং ভাগের letter লিখা ও শিখা।',
          '১৯ লিখা ও শিখা ও ১ যোগের নামতা।',
          '',
          '',
        ]),
      },
      {
        id: 'day-thu',
        dayName: 'বৃহস্পতিবার',
        rows: makeRows('thu', [
          '“ , ” লিখা ও শিখা। ছন্দ ছাড়া',
          '“ ত ” লিখা ও শিখা। ছন্দ ছাড়া',
          '*********',
          '২০ লিখা ও শিখা ও ১ যোগের নামতা।',
          '',
          '',
        ]),
      },
    ],
    instructionsHeading: 'অভিভাবকদের করণীয় :',
    instructions: [
      'প্রতিদিন ড্রেস পরিধান করিয়ে যথাসময়ে মাদ্রাসায় পাঠানো।',
      'প্রতিদিন হাতের লেখার খাতাগুলো চেক দেওয়া।',
      'শীট অনুযায়ী প্রতিদিনের পড়া বাসায় পড়ানো।',
      'প্রত্যেক মাসের মাসিক বেতন ৫ তারিখের মধ্যে পরিশোধ করা।',
    ],
    teacherTitle: 'শ্রেণি শিক্ষক',
    teacherNameAndPhone: 'মুফতি রিয়াজুল ইসলাম - ০১৩৪১-৯৭৪০৮৪',
    teacherSignatureDataUrl: '',
    secondarySignTitle: '',
    secondarySignName: '',
    secondarySignatureDataUrl: '',
    footerNote: '',
  };
}

export function createBlankMadrasaWeeklyList(): MadrasaWeeklyListConfig {
  const ts = Date.now();
  return {
    id: `wl-${ts}`,
    design: 'classic-exact',
    pageSize: 'a4',
    institutionName: 'মাদরাসার নাম লিখুন',
    address: 'ঠিকানা লিখুন',
    classLabel: 'শ্রেণি : ',
    listTitle: 'সাপ্তাহিক পরিক্ষার তালিকা',
    sheetNoLabel: 'শিট নং :- ০১',
    dateRangeText: 'তারিখ: __/__/__ ইং হইতে __/__/__ ইং পর্যন্ত ।',
    colDayLabel: 'দিন',
    colSubjectLabel: 'বিষয়',
    colTaskLabel: 'পড়া / বাড়ির কাজ',
    extraColumns: [],
    showDottedLines: false,
    logoDataUrl: '',
    showWatermark: false,
    days: ['শনিবার', 'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার'].map(
      (dayName, idx) => ({
        id: `day-blank-${idx}-${ts}`,
        dayName,
        rows: makeRows(`blk-${idx}-${ts}`, ['', '', '', '', '', '']),
      })
    ),
    instructionsHeading: 'অভিভাবকদের করণীয় :',
    instructions: [
      'প্রতিদিন যথাসময়ে মাদ্রাসায় পাঠানো।',
      'প্রতিদিনের পড়া ও খাতা চেক করা।',
    ],
    teacherTitle: 'শ্রেণি শিক্ষক',
    teacherNameAndPhone: '',
    teacherSignatureDataUrl: '',
    secondarySignTitle: '',
    secondarySignName: '',
    secondarySignatureDataUrl: '',
    footerNote: '',
  };
}

function safeKey(uid: string, suffix: string): string {
  const safe = (uid || 'guest').replace(/[^a-zA-Z0-9_\-]/g, '_');
  return `hos_madrasa_weekly_${suffix}_${safe}`;
}

export function loadDraftWeeklyList(uid: string): MadrasaWeeklyListConfig {
  try {
    const raw = localStorage.getItem(safeKey(uid, 'draft'));
    if (!raw) return createDefaultMadrasaWeeklyList();
    const parsed = JSON.parse(raw) as Partial<MadrasaWeeklyListConfig>;
    if (!parsed || !Array.isArray(parsed.days) || parsed.days.length === 0) {
      return createDefaultMadrasaWeeklyList();
    }
    return {
      ...createDefaultMadrasaWeeklyList(),
      ...parsed,
      pageSize: resolvePageSize(parsed.pageSize),
      showDottedLines: false,
      extraColumns: Array.isArray(parsed.extraColumns) ? parsed.extraColumns : [],
      instructions: Array.isArray(parsed.instructions) ? parsed.instructions : [],
    };
  } catch {
    return createDefaultMadrasaWeeklyList();
  }
}

export function persistDraftWeeklyList(config: MadrasaWeeklyListConfig, uid: string): void {
  try {
    localStorage.setItem(safeKey(uid, 'draft'), JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
}

export function loadSavedWeeklyLists(uid: string): MadrasaWeeklyListConfig[] {
  try {
    const raw = localStorage.getItem(safeKey(uid, 'saved'));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedWeeklyLists(list: MadrasaWeeklyListConfig[], uid: string): void {
  try {
    localStorage.setItem(safeKey(uid, 'saved'), JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}
