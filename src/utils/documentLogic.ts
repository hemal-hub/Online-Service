import { CvData, ShopProfile, ServicePreset, VoucherItem } from '../types';

export const DEFAULT_SHOP_PROFILE: ShopProfile = {
  name: 'হেমাল অনলাইন সার্ভিস সেন্টার',
  englishName: 'HEMAL ONLINE SERVICE CENTER',
  tagline: 'ফটোকপি, কম্পিউটার কম্পোজ, প্রফেশনাল সিভি, ছবি প্রিন্ট, লেমিনেটিং ও সকল অনলাইন সেবা',
  address: 'আপনার দোকানের ঠিকানা লিখুন',
  phone: '01XXXXXXXXX',
  email: 'info@hemalonlineservice.com',
  footerNote: 'ধন্যবাদ! আবার আসবেন। সকল প্রকার অনলাইন আবেদন, প্রফেশনাল সিভি ও প্রিন্ট বিশ্বস্ততার সাথে করা হয়।',
};

export const DEFAULT_SERVICE_PRESETS: ServicePreset[] = [
  { id: 's1', name: 'প্রফেশনাল সিভি তৈরি ও প্রিন্ট (১ পাতা)', defaultPrice: 50 },
  { id: 's2', name: 'প্রফেশনাল সিভি তৈরি ও প্রিন্ট (২ পাতা)', defaultPrice: 80 },
  { id: 's3', name: 'ফটোকপি (A4 সাদা-কালো)', defaultPrice: 5 },
  { id: 's4', name: 'রঙিন প্রিন্ট (A4 কালার)', defaultPrice: 20 },
  { id: 's5', name: 'কম্পিউটার কম্পোজ (বাংলা/ইংরেজি)', defaultPrice: 30 },
  { id: 's6', name: 'পাসপোর্ট সাইজ ছবি প্রিন্ট (৪ কপি)', defaultPrice: 50 },
  { id: 's7', name: 'জাতীয় পরিচয়পত্র (NID) লেমিনেটিং', defaultPrice: 20 },
  { id: 's8', name: 'সরকারি চাকরির অনলাইন আবেদন ফি', defaultPrice: 100 },
  { id: 's9', name: 'জন্ম নিবন্ধন অনলাইন আবেদন ও প্রিন্ট', defaultPrice: 50 },
  { id: 's10', name: 'স্ক্যানিং ও ইমেইল / পিডিএফ প্রেরণ', defaultPrice: 20 },
];

export const DEFAULT_CV_DATA: CvData = {
  id: 'cv-default-johirul',
  pageMode: '1-page',
  theme: 'executive-royal',
  educationStyle: 'colon-list',
  showPhoto: true,
  photoDataUrl: '',

  mailingCareOf: 'Menu Mia',
  mailingVillage: 'Sukhari',
  mailingPostOffice: 'Sukhari',
  mailingUpazila: 'Atpara',
  mailingDistrict: 'Netrokona',
  mailingMobile: '01603371498',
  mailingEmail: '',

  fullName: 'Md Johirul Islam',
  careerObjective:
    'I am committed to be a perfect working hand of your institution according to my qualification. To strengthen your institution for the welfare of our country and to build up my career, I am ready to deliver all the bests of mine.',

  fatherName: 'Menu Mia',
  motherName: 'Mst Asma Akter',
  dateOfBirth: '02-04-2007',
  permanentAddress: 'Village: Sukhari, Post office: Sukhari, Upazila: Atpara, District: Netrokona.',
  presentAddress: 'Village: Sukhari, Post office: Sukhari, Upazila: Atpara, District: Netrokona.',
  homeDistrict: 'Netrokona',
  nationality: 'Bangladeshi',
  religion: 'Islam',
  maritalStatus: 'Single',
  height: "5'6''",
  weight: '60 kg',
  nidNumber: '9181963852',
  bloodGroup: '',

  educations: [
    {
      id: 'edu-ssc',
      examTitle: 'Secondary School Certificate (S.S.C)',
      institution: 'Dharmaroy Ramdhan High School',
      subject: 'Humanities',
      board: 'Mymensingh',
      result: 'GPA-3.33 (Out Of GPA-5.00)',
      passingYear: '2023',
    },
    {
      id: 'edu-hsc',
      examTitle: 'Higher Secondary Certificate (H.S.C)',
      institution: 'Teligati Government College',
      subject: 'Humanities',
      board: 'Mymensingh',
      result: 'GPA-3.17 (Out Of GPA-5.00)',
      passingYear: '2025',
    },
  ],

  languages: [
    { id: 'lang-1', label: 'First Language', proficiency: 'Bangla' },
    { id: 'lang-2', label: 'Second Language', proficiency: 'English with Spoken & Written.' },
  ],

  experiences: [
    'Time Keeper Supervisor, Orbit Processing Mills (PVT) LTD, 6 Years.',
  ],

  computerSkills: [],

  hobbies: [
    'Listening music,',
    'Reading book,',
    'Enjoy Traveling,',
    'Social and cultural activities.',
  ],

  declaration:
    'I hereby consciously ascertain that all the particulars mentioned above are true. I will be liable for any misinformation.',
  dateText: '',
  signatureDataUrl: '',
  signatureScale: 1,
};

/**
 * Returns local calendar date as YYYY-MM-DD (avoids UTC midnight date shift)
 */
export function getLocalIsoDate(now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Formats YYYY-MM-DD into crisp DD-MM-YYYY for printed vouchers and CVs
 */
export function formatDisplayDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Generates a unique Voucher Number like MBC-261203-4821
 */
export function generateVoucherNumber(now: Date = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MBC-${yy}${mm}${dd}-${rand}`;
}

export interface VoucherComputation {
  subtotal: number;
  discount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  itemCount: number;
}

/**
 * Computes clean voucher totals including Grand Total (সর্বমোট), Paid (পরিশোধ), and Due (বকেয়া).
 * When rawPaidAmount is omitted, defaults to full payment (paidAmount = grandTotal, dueAmount = 0).
 */
export function computePremiumVoucherTotals(
  items: VoucherItem[],
  rawDiscount: number,
  rawPaidAmount?: number
): VoucherComputation {
  const subtotal = items.reduce((acc, item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    return acc + qty * price;
  }, 0);

  const safeSubtotal = Math.round(subtotal * 100) / 100;
  const safeDiscount = Math.min(
    safeSubtotal,
    Math.max(0, Math.round((Number(rawDiscount) || 0) * 100) / 100)
  );
  const grandTotal = Math.max(0, Math.round((safeSubtotal - safeDiscount) * 100) / 100);

  const paidAmount =
    rawPaidAmount === undefined
      ? grandTotal
      : Math.min(grandTotal, Math.max(0, Math.round((Number(rawPaidAmount) || 0) * 100) / 100));

  const dueAmount = Math.max(0, Math.round((grandTotal - paidAmount) * 100) / 100);
  const itemCount = items.filter((i) => i.name.trim().length > 0).length;

  return {
    subtotal: safeSubtotal,
    discount: safeDiscount,
    grandTotal,
    paidAmount,
    dueAmount,
    itemCount,
  };
}

/**
 * Smart recalculation when items or discount change:
 * - If paidAmount is explicitly passed, uses it (clamped to grandTotal).
 * - If the voucher was previously fully paid (paid === prevGrandTotal), keeps it fully paid automatically.
 * - Otherwise preserves the user's partial/zero paid amount and updates dueAmount accordingly.
 */
export function recalculateVoucherPayment(
  prevGrandTotal: number,
  prevPaidAmount: number,
  nextItems: VoucherItem[],
  nextDiscount: number,
  explicitPaidAmount?: number
): VoucherComputation {
  if (explicitPaidAmount !== undefined) {
    return computePremiumVoucherTotals(nextItems, nextDiscount, explicitPaidAmount);
  }
  const wasFullyPaid =
    prevGrandTotal === 0
      ? prevPaidAmount === 0
      : Math.abs(prevPaidAmount - prevGrandTotal) < 0.01;
  return computePremiumVoucherTotals(
    nextItems,
    nextDiscount,
    wasFullyPaid ? undefined : prevPaidAmount
  );
}

/**
 * Adds a new product/service preset or updates an existing one with validation.
 */
export function upsertServicePreset(
  presets: ServicePreset[],
  input: { id?: string; name: string; defaultPrice: number }
): { presets: ServicePreset[]; error: string | null } {
  const cleanName = input.name.trim();
  if (!cleanName) {
    return { presets, error: 'অনুগ্রহ করে পণ্য বা সেবার নাম লিখুন।' };
  }
  const numPrice = Number(input.defaultPrice);
  if (!Number.isFinite(numPrice) || numPrice < 0) {
    return { presets, error: 'অনুগ্রহ করে সঠিক দর (০ বা তার বেশি) লিখুন।' };
  }
  const safePrice = Math.round(numPrice * 100) / 100;

  if (input.id) {
    const updated = presets.map((p) =>
      p.id === input.id ? { ...p, name: cleanName, defaultPrice: safePrice } : p
    );
    return { presets: updated, error: null };
  }

  // If a preset with the exact same name exists (case-insensitive), update its rate cleanly
  const existingIdx = presets.findIndex(
    (p) => p.name.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (existingIdx !== -1) {
    const updated = presets.map((p, idx) =>
      idx === existingIdx ? { ...p, name: cleanName, defaultPrice: safePrice } : p
    );
    return { presets: updated, error: null };
  }

  const nextPreset: ServicePreset = {
    id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    defaultPrice: safePrice,
  };
  return { presets: [nextPreset, ...presets], error: null };
}

/**
 * Removes a preset by ID.
 */
export function deleteServicePreset(presets: ServicePreset[], id: string): ServicePreset[] {
  return presets.filter((p) => p.id !== id);
}

/**
 * Formats BDT currency cleanly with commas
 */
export function formatTaka(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const fixed = safe.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `৳ ${withCommas}.${decPart}`;
}

/**
 * Converts integer amount into clean English Taka words for premium cash memos
 */
export function amountToWords(amount: number): string {
  const n = Math.floor(Math.max(0, Number.isFinite(amount) ? amount : 0));
  if (n === 0) return 'Zero Taka Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (num: number): string => {
    if (num < 20) return ones[num];
    const t = Math.floor(num / 10);
    const o = num % 10;
    return o ? `${tens[t]} ${ones[o]}` : tens[t];
  };

  const threeDigits = (num: number): string => {
    const h = Math.floor(num / 100);
    const rem = num % 100;
    if (h && rem) return `${ones[h]} Hundred ${twoDigits(rem)}`;
    if (h) return `${ones[h]} Hundred`;
    return twoDigits(rem);
  };

  // South Asian numbering (Crore, Lakh, Thousand, Hundred)
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `${parts.join(' ')} Taka Only`;
}

/**
 * Formats a clean one-line address from mailing fields
 */
export function buildFormattedAddress(cv: CvData): string {
  const parts: string[] = [];
  if (cv.mailingVillage.trim()) parts.push(`Village: ${cv.mailingVillage.trim()}`);
  if (cv.mailingPostOffice.trim()) parts.push(`Post office: ${cv.mailingPostOffice.trim()}`);
  if (cv.mailingUpazila.trim()) parts.push(`Upazila: ${cv.mailingUpazila.trim()}`);
  if (cv.mailingDistrict.trim()) parts.push(`District: ${cv.mailingDistrict.trim()}`);
  return parts.length > 0 ? `${parts.join(', ')}.` : '';
}

/**
 * Returns non-empty personal profile rows in exact requested order
 */
export function getPersonalProfileRows(cv: CvData): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = [
    { label: 'Name', value: cv.fullName },
    { label: "Father's Name", value: cv.fatherName },
    { label: "Mother's Name", value: cv.motherName },
    { label: 'Date of Birth', value: cv.dateOfBirth },
    { label: 'Permanent Address', value: cv.permanentAddress },
    { label: 'Present Address', value: cv.presentAddress },
    { label: 'Home District', value: cv.homeDistrict },
    { label: 'Nationality', value: cv.nationality },
    { label: 'Religion', value: cv.religion },
    { label: 'Marital Status', value: cv.maritalStatus },
    { label: 'Height', value: cv.height },
    { label: 'Weight', value: cv.weight },
    { label: 'NID Number', value: cv.nidNumber },
    { label: 'Mobile', value: cv.mailingMobile },
  ];

  if (cv.bloodGroup.trim()) {
    rows.push({ label: 'Blood Group', value: cv.bloodGroup.trim() });
  }
  if (cv.mailingEmail.trim()) {
    rows.push({ label: 'Email', value: cv.mailingEmail.trim() });
  }

  return rows.filter((r) => r.value.trim().length > 0);
}

/**
 * Validates that a CV has the minimum required fields before saving
 */
export function validateCvData(cv: CvData): string | null {
  if (!cv.fullName.trim()) {
    return 'অনুগ্রহ করে প্রার্থীর পূর্ণ নাম (Name) লিখুন।';
  }
  return null;
}

/**
 * Validates a voucher before saving
 */
export function validatePremiumVoucher(customerName: string, items: VoucherItem[]): string | null {
  if (!customerName.trim()) {
    return 'অনুগ্রহ করে গ্রাহকের নাম লিখুন।';
  }
  const validItems = items.filter((i) => i.name.trim().length > 0);
  if (validItems.length === 0) {
    return 'কমপক্ষে একটি পণ্য বা সেবার বিবরণ লিখুন।';
  }
  return null;
}
