export type PosterColorKey = 'pink' | 'orange' | 'blue' | 'yellow' | 'purple' | 'green';
export type PosterSubjectIcon = 'math' | 'book' | 'science' | 'grid';
export type PosterLogoShape = 'free' | 'circle' | 'rounded';

export interface PosterSubjectItem {
  id: string;
  name: string;
  description: string;
  iconType: PosterSubjectIcon;
  colorKey: PosterColorKey;
}

export interface PosterTeacherItem {
  id: string;
  name: string;
  degree: string;
  institution: string;
  colorKey: PosterColorKey;
}

export interface PosterConfig {
  /* Logo */
  logoDataUrl: string;
  logoSizePx: number;
  logoShape: PosterLogoShape;
  showDefaultEmblem: boolean;

  /* Top Hero */
  leftSlogan: string;
  rightSlogan: string;
  brandLine1: string;
  brandLine2: string;
  highlightBanner: string;
  taglineLine1: string;
  taglineBrand: string;
  taglineLine2: string;
  bookSpines: [string, string, string, string];

  /* Left Column */
  subjectsHeading: string;
  subjects: PosterSubjectItem[];
  facilitiesHeading: string;
  facilities: string[];
  initiativeHeading: string;
  initiativeBody: string;

  /* Right Column */
  batchesHeading: string;
  batches: string[];
  teachersHeading: string;
  teachers: PosterTeacherItem[];
  classStartLabel: string;
  classStartDate: string;

  /* Footer & Memorial */
  addressLabel: string;
  addressText: string;
  contactLabel: string;
  contactPhone: string;
  footerRightSlogan: string;
  showMemorialRibbon: boolean;
  memorialText: string;
}

export const POSTER_STORAGE_KEY = 'hemal_poster_maker_v1';

export function createDefaultPosterConfig(): PosterConfig {
  return {
    logoDataUrl: '',
    logoSizePx: 120,
    logoShape: 'free',
    showDefaultEmblem: true,

    leftSlogan: 'শিক্ষা\nহোক\nসবার\nঅধিকার',
    rightSlogan: 'শিক্ষার পথই গড়ে\nসুন্দর ভবিষ্যতের\nনির্মাতা।',
    brandLine1: 'BUTTERFLY',
    brandLine2: 'STUDY POINT',
    highlightBanner: 'Class 5-10 | ভর্তি চলছে',
    taglineLine1: 'আপনার সন্তানের পড়ালেখাকে আরও সহজ, সুন্দর ও ফলপ্রসূ করতে',
    taglineBrand: 'Butterfly Study Point',
    taglineLine2: '-এর যাত্রা শুরু।',
    bookSpines: ['Dream', 'Study', 'Grow', 'Succeed'],

    subjectsHeading: 'বিশেষ গুরুত্ব দিয়ে পড়ানো হবে:',
    subjects: [
      {
        id: 'sub-1',
        name: 'গণিত',
        description: 'বেসিক থেকে পরীক্ষাভিত্তিক প্রস্তুতি',
        iconType: 'math',
        colorKey: 'pink',
      },
      {
        id: 'sub-2',
        name: 'ইংরেজি',
        description: 'Grammar, Reading, Writing ও পরীক্ষার প্রস্তুতি',
        iconType: 'book',
        colorKey: 'blue',
      },
      {
        id: 'sub-3',
        name: 'বিজ্ঞান',
        description: 'সহজভাবে বুঝিয়ে পাঠদান ও নিয়মিত অনুশীলন',
        iconType: 'science',
        colorKey: 'green',
      },
      {
        id: 'sub-4',
        name: 'প্রয়োজন অনুযায়ী',
        description: 'অন্যান্য বিষয়সমূহ নিয়মিত পাঠদান',
        iconType: 'grid',
        colorKey: 'purple',
      },
    ],

    facilitiesHeading: 'আমাদের বিশেষ সুবিধাসমূহ:',
    facilities: [
      'ফ্রি ডেমো ক্লাস',
      'ছোট ব্যাচে মনোযোগের পাঠদান',
      'দুর্বল শিক্ষার্থীদের জন্য বিশেষ যত্ন',
      'নিয়মিত ক্লাস টেস্ট ও মূল্যায়ন',
      'পরীক্ষাভিত্তিক বিশেষ প্রস্তুতি',
      'প্রতিটি শিক্ষার্থীর প্রতি বিশেষ নজর',
      'মেধাবী ও অসচ্ছল শিক্ষার্থীদের জন্য বৃত্তির সুযোগ',
      'শান্ত ও শিক্ষাবান্ধব পরিবেশ',
    ],

    initiativeHeading: 'গ্রামবাসীর জন্য আমাদের বিশেষ উদ্যোগ:',
    initiativeBody:
      'সম্মানিত সকল অভিভাবক এবং এলাকার মেধাবী ও অসচ্ছল শিক্ষার্থীদের পাশে থাকার আন্তরিক প্রচেষ্টা।',

    batchesHeading: 'বিশেষ ব্যাচ:',
    batches: ['SSC স্পেশাল ব্যাচ 2027', '৫ম শ্রেণির বৃত্তি ব্যাচ'],

    teachersHeading: 'দক্ষ ও যোগ্য শিক্ষকমণ্ডলী:',
    teachers: [
      {
        id: 't-1',
        name: 'Aklima Akter',
        degree: 'BA. (Honours, Complete), English Department',
        institution: 'National University',
        colorKey: 'pink',
      },
      {
        id: 't-2',
        name: 'Sajedul Islam Ony',
        degree: 'BSS (Honours), Sociology Department',
        institution: 'Jatiya Kabi Kazi Nazrul Islam University',
        colorKey: 'orange',
      },
      {
        id: 't-3',
        name: 'Shanjida Jahan Suchi',
        degree: 'BSS (Honours), Economics Department',
        institution: 'National University',
        colorKey: 'blue',
      },
      {
        id: 't-4',
        name: 'Rupa Akter',
        degree: 'BSS (Honours), Economics Department',
        institution: 'National University',
        colorKey: 'yellow',
      },
      {
        id: 't-5',
        name: 'Jannatul Ferdous',
        degree: 'BSC (Honours), Botany Department',
        institution: 'National University',
        colorKey: 'purple',
      },
      {
        id: 't-6',
        name: 'Pipul Hasan',
        degree: 'MSc of Chemistry Department',
        institution: 'Guest Teacher of Butterfly Study Point',
        colorKey: 'green',
      },
    ],

    classStartLabel: 'ক্লাস শুরু:',
    classStartDate: '২৩ অক্টোবর ২০২৬',

    addressLabel: 'ঠিকানা:',
    addressText: 'কুড়লী সরকারি প্রাথমিক বিদ্যালয় সংলগ্ন',
    contactLabel: 'যোগাযোগ:',
    contactPhone: '০১৬৫২-২১৬৬৪৬',
    footerRightSlogan: 'Better\nStudents\nBrighter\nFuture',
    showMemorialRibbon: true,
    memorialText: 'স্মরণে - সুইটি আক্তার',
  };
}

export function isSafePosterLogoUrl(url: string): boolean {
  if (!url) return true;
  return /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(url);
}

export function loadSavedPosterConfig(): PosterConfig {
  const defaults = createDefaultPosterConfig();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(POSTER_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PosterConfig>;
    return {
      ...defaults,
      ...parsed,
      logoDataUrl:
        typeof parsed.logoDataUrl === 'string' && isSafePosterLogoUrl(parsed.logoDataUrl)
          ? parsed.logoDataUrl
          : '',
      logoSizePx:
        typeof parsed.logoSizePx === 'number'
          ? Math.max(56, Math.min(200, parsed.logoSizePx))
          : defaults.logoSizePx,
      bookSpines:
        Array.isArray(parsed.bookSpines) && parsed.bookSpines.length === 4
          ? (parsed.bookSpines as [string, string, string, string])
          : defaults.bookSpines,
      subjects:
        Array.isArray(parsed.subjects) && parsed.subjects.length > 0
          ? parsed.subjects
          : defaults.subjects,
      facilities:
        Array.isArray(parsed.facilities) && parsed.facilities.length > 0
          ? parsed.facilities
          : defaults.facilities,
      batches:
        Array.isArray(parsed.batches) && parsed.batches.length > 0
          ? parsed.batches
          : defaults.batches,
      teachers:
        Array.isArray(parsed.teachers) && parsed.teachers.length > 0
          ? parsed.teachers
          : defaults.teachers,
    };
  } catch {
    return defaults;
  }
}

export function persistPosterConfig(config: PosterConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POSTER_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors on huge logos
  }
}
