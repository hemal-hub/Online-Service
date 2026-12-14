import {
  AdmissionDesignId,
  AdmissionFormData,
  ExamRoutineData,
  ExamRoutineDesignId,
  FeeLineItem,
  FeeReceiptData,
  FeeReceiptDesignId,
  InstVoucherData,
  InstVoucherDesignId,
  InstVoucherLine,
} from '../types';
import { getLocalIsoDate } from './documentLogic';

export interface DesignMeta<T extends string> {
  id: T;
  name: string;
  subtitle: string;
  accentHex: string;
}

export const ADMISSION_DESIGNS: Array<DesignMeta<AdmissionDesignId>> = [
  {
    id: 'butterfly-classic',
    name: 'ডিজাইন ১ · বাটারফ্লাই ক্লাসিক',
    subtitle: 'আপনার দেওয়া ডিজাইন (ওয়েভ হেডার ও Student Copy)',
    accentHex: '#0EA5E9',
  },
  {
    id: 'royal-board',
    name: 'ডিজাইন ২ · রয়েল একাডেমি',
    subtitle: 'গাঢ় নেভি হেডার, ছবি ও অভিভাবকের অঙ্গীকারনামা',
    accentHex: '#1E3A8A',
  },
  {
    id: 'modern-school',
    name: 'ডিজাইন ৩ · মডার্ন টিল প্রো',
    subtitle: '২-কলাম গ্রিড ও অফিস এন্ট্রি স্লিপ',
    accentHex: '#0F766E',
  },
  {
    id: 'madrasah-heritage',
    name: 'ডিজাইন ৪ · মাদ্রাসা হেরিটেজ',
    subtitle: 'এমেরাল্ড বর্ডার ও সম্পূর্ণ বাংলা ফরম',
    accentHex: '#065F46',
  },
  {
    id: 'coaching-compact',
    name: 'ডিজাইন ৫ · কোচিং ও আইটি কার্ড',
    subtitle: 'ইন্ডিগো কার্ড লেআউট ও স্টুডেন্ট আইডি অংশ',
    accentHex: '#4338CA',
  },
];

export const FEE_RECEIPT_DESIGNS: Array<DesignMeta<FeeReceiptDesignId>> = [
  {
    id: 'dual-sky-wave',
    name: 'ডিজাইন ১ · ২-কপি আকাশী ওয়েভ',
    subtitle: 'অফিস ও শিক্ষার্থী ২ কপি (১টি A4 পাতায়)',
    accentHex: '#0EA5E9',
  },
  {
    id: 'bank-booklet',
    name: 'ডিজাইন ২ · একাডেমিক লেজার রশিদ',
    subtitle: 'নেভি বর্ডার ও সুশৃঙ্খল ফি টেবিল',
    accentHex: '#1E3A8A',
  },
  {
    id: 'emerald-madrasah',
    name: 'ডিজাইন ৩ · সবুজ একাডেমি রশিদ',
    subtitle: 'এমেরাল্ড ফ্রেম ও পেইড সিল ব্যাজ',
    accentHex: '#065F46',
  },
  {
    id: 'burgundy-prestige',
    name: 'ডিজাইন ৪ · বারগান্ডি কলেজ স্লিপ',
    subtitle: 'ক্লাসিক সেরিফ ও ২-কপি পেমেন্ট স্লিপ',
    accentHex: '#881337',
  },
  {
    id: 'slate-minimal',
    name: 'ডিজাইন ৫ · মডার্ন লেজার প্রিন্ট',
    subtitle: 'কালি সাশ্রয়ী দ্রুত প্রিন্ট ২-কপি',
    accentHex: '#0F172A',
  },
];

export const INST_VOUCHER_DESIGNS: Array<DesignMeta<InstVoucherDesignId>> = [
  {
    id: 'debit-navy',
    name: 'ডিজাইন ১ · প্রাতিষ্ঠানিক ডেবিট ভাউচার',
    subtitle: 'অফিসিয়াল ৩ স্বাক্ষর ব্লক (প্রস্তুতকারী-হিসাবরক্ষক-অধ্যক্ষ)',
    accentHex: '#1E3A8A',
  },
  {
    id: 'credit-emerald',
    name: 'ডিজাইন ২ · আয় ও গ্রহণ ভাউচার',
    subtitle: 'এমেরাল্ড হেডার ও ফান্ড/খাত ব্যাজ',
    accentHex: '#065F46',
  },
  {
    id: 'dual-office-copy',
    name: 'ডিজাইন ৩ · ২-কপি অফিস ও প্রাপক',
    subtitle: 'একই A4 পাতায় অফিস ও প্রাপকের ২ কপি',
    accentHex: '#0EA5E9',
  },
  {
    id: 'audit-ledger',
    name: 'ডিজাইন ৪ · অডিট ও রেজিস্টার ভাউচার',
    subtitle: 'চেক/রেফারেন্স নম্বর ও অডিট অনুমোদন বক্স',
    accentHex: '#881337',
  },
  {
    id: 'laser-monochrome',
    name: 'ডিজাইন ৫ · ক্লিন লেজার প্রিন্ট',
    subtitle: 'সাদাকালো অফিশিয়াল অডিট ফরম্যাট',
    accentHex: '#0F172A',
  },
];

export function createDefaultAdmissionForm(): AdmissionFormData {
  return {
    id: `adm-${Date.now()}`,
    design: 'butterfly-classic',
    institutionName: 'Butterfly Study Point',
    institutionAddress: 'Kulshree, Atpara, Netrokona',
    institutionPhone: '01700-000000',
    logoDataUrl: '',
    studentPhotoDataUrl: '',
    formSerialNo: 'ADM-2026-001',
    studentNameBn: '',
    studentNameEn: '',
    dateOfBirth: '',
    religion: 'Islam',
    fatherName: '',
    motherName: '',
    guardianName: '',
    guardianRelation: '',
    presentVillage: 'Kulshree',
    presentPostOffice: 'Sukhari',
    presentUpazila: 'Atpara',
    presentDistrict: 'Netrokona',
    permanentVillage: 'Kulshree',
    permanentPostOffice: 'Sukhari',
    permanentUpazila: 'Atpara',
    permanentDistrict: 'Netrokona',
    parentMobile: '',
    desiredClass: '',
    previousSchool: '',
    admissionDate: getLocalIsoDate(),
    studentCopyRoll: '',
    blankMode: false,
  };
}

export const STANDARD_FEE_ITEM_LABELS = [
  'মাসিক বেতন / টিউশন ফি',
  'সেশন / উন্নয়ন ফি',
  'পরীক্ষা / নোট ফি',
  'ভর্তি / পুনঃভর্তি ফি',
  'অন্যান্য ফি',
];

export function createDefaultFeeReceipt(): FeeReceiptData {
  return {
    id: `rec-${Date.now()}`,
    design: 'dual-sky-wave',
    institutionName: 'Butterfly Study Point',
    institutionAddress: 'Kulshree, Atpara, Netrokona',
    institutionPhone: '01700-000000',
    logoDataUrl: '',
    receiptNo: '',
    date: '',
    academicMonth: '',
    studentName: '',
    fatherName: '',
    className: '',
    rollNo: '',
    studentMobile: '',
    paymentMethod: '',
    items: [
      { id: 'f1', label: '', amount: 0 },
      { id: 'f2', label: '', amount: 0 },
      { id: 'f3', label: '', amount: 0 },
      { id: 'f4', label: '', amount: 0 },
      { id: 'f5', label: '', amount: 0 },
    ],
    discount: 0,
    paidAmount: 0,
    note: '',
    receiverName: 'আদায়কারী / ক্যাশিয়ার',
    blankMode: true,
  };
}

export function createSampleFilledFeeReceipt(): FeeReceiptData {
  return {
    id: `rec-${Date.now()}`,
    design: 'dual-sky-wave',
    institutionName: 'Butterfly Study Point',
    institutionAddress: 'Kulshree, Atpara, Netrokona',
    institutionPhone: '01700-000000',
    logoDataUrl: '',
    receiptNo: `FEE-${String(Math.floor(1000 + Math.random() * 9000))}`,
    date: getLocalIsoDate(),
    academicMonth: 'জানুয়ারি - ২০২৬',
    studentName: 'মো: তানভীর আহমেদ',
    fatherName: 'মো: শফিকুল ইসলাম',
    className: 'অষ্টম শ্রেণি',
    rollNo: '০৫',
    studentMobile: '01711-000000',
    paymentMethod: 'নগদ (Cash)',
    items: [
      { id: 'f1', label: 'মাসিক বেতন / টিউশন ফি', amount: 800 },
      { id: 'f2', label: 'সেশন / উন্নয়ন ফি', amount: 300 },
      { id: 'f3', label: 'পরীক্ষা / নোট ফি', amount: 200 },
    ],
    discount: 0,
    paidAmount: 1300,
    note: 'সদয় পরিশোধিত',
    receiverName: 'হিসাবরক্ষক / পরিচালক',
    blankMode: false,
  };
}

export function createDefaultInstVoucher(): InstVoucherData {
  return {
    id: `iv-${Date.now()}`,
    design: 'debit-navy',
    voucherType: 'debit',
    institutionName: 'আদর্শ উচ্চ বিদ্যালয় ও কলেজ',
    institutionAddress: 'উপজেলা সদর, নেত্রকোনা',
    institutionPhone: '01700-000000',
    logoDataUrl: '',
    voucherNo: `IV-${String(Math.floor(1000 + Math.random() * 9000))}`,
    date: getLocalIsoDate(),
    departmentHead: 'প্রতিষ্ঠান অফিস ও স্টেশনারি খাত',
    payeeName: 'মো: রফিকুল ইসলাম',
    payeeDesignation: 'অফিস সহকারী / সরবরাহকারী',
    payeeMobile: '01711-000000',
    paymentMethod: 'নগদ (Cash)',
    referenceNo: 'REF-01',
    items: [
      { id: 'v1', description: 'পরীক্ষার খাতা, A4 কাগজ ও প্রিন্টার কালি ক্রয়', qty: 1, rate: 2500 },
      { id: 'v2', description: 'হোয়াইটবোর্ড মার্কার ও অফিস স্টেশনারি', qty: 2, rate: 350 },
    ],
    note: 'অধ্যক্ষ মহোদয়ের অনুমোদনক্রমে পরিশোধিত।',
    preparedByLabel: 'প্রস্তুতকারী',
    accountantLabel: 'হিসাবরক্ষক',
    approvedByLabel: 'অধ্যক্ষ / পরিচালক',
  };
}

export function computeFeeReceiptTotals(
  items: FeeLineItem[],
  rawDiscount: number,
  rawPaidAmount?: number
): { subtotal: number; discount: number; grandTotal: number; paidAmount: number; dueAmount: number } {
  const subtotal = Math.max(
    0,
    items.reduce((sum, item) => sum + Math.max(0, Number(item.amount) || 0), 0)
  );
  const discount = Math.min(subtotal, Math.max(0, Number(rawDiscount) || 0));
  const grandTotal = Math.max(0, subtotal - discount);
  const paidAmount =
    rawPaidAmount === undefined
      ? grandTotal
      : Math.min(grandTotal, Math.max(0, Number(rawPaidAmount) || 0));
  const dueAmount = Math.max(0, grandTotal - paidAmount);
  return { subtotal, discount, grandTotal, paidAmount, dueAmount };
}

export function computeInstVoucherTotal(items: InstVoucherLine[]): number {
  return Math.max(
    0,
    items.reduce(
      (sum, item) =>
        sum + Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0),
      0
    )
  );
}

export function validateAdmissionForm(data: AdmissionFormData): string | null {
  if (!data.institutionName.trim()) {
    return 'অনুগ্রহ করে প্রতিষ্ঠানের নাম লিখুন।';
  }
  return null;
}

export function validateFeeReceipt(data: FeeReceiptData): string | null {
  if (!data.institutionName.trim()) {
    return 'অনুগ্রহ করে প্রতিষ্ঠানের নাম লিখুন।';
  }
  if (!data.blankMode) {
    if (!data.studentName.trim()) {
      return 'অনুগ্রহ করে শিক্ষার্থীর নাম লিখুন।';
    }
    if (data.items.length === 0) {
      return 'কমপক্ষে একটি ফি আইটেম যুক্ত করুন।';
    }
  }
  return null;
}

export function validateInstVoucher(data: InstVoucherData): string | null {
  if (!data.institutionName.trim()) {
    return 'অনুগ্রহ করে প্রতিষ্ঠানের নাম লিখুন।';
  }
  if (!data.payeeName.trim()) {
    return 'অনুগ্রহ করে প্রাপক / ব্যক্তির নাম লিখুন।';
  }
  if (data.items.length === 0) {
    return 'কমপক্ষে একটি বিবরণ আইটেম যুক্ত করুন।';
  }
  return null;
}

export const EXAM_ROUTINE_DESIGNS: Array<DesignMeta<ExamRoutineDesignId>> = [
  {
    id: 'noorani-board',
    name: 'ডিজাইন ১ · নূরানী বোর্ড (PDF)',
    subtitle: 'জ্যামিতিক বর্ডার, আরবী ও বাংলা-ইংরেজি হেডার (হুবহু রুটিন)',
    accentHex: '#0F172A',
  },
  {
    id: 'royal-academy',
    name: 'ডিজাইন ২ · রয়েল বোর্ড ও কলেজ',
    subtitle: 'গাঢ় নেভি ও সোনালী হেডার এবং স্ট্রাইপড রুটিন টেবিল',
    accentHex: '#1E3A8A',
  },
  {
    id: 'madrasah-emerald',
    name: 'ডিজাইন ৩ · মাদ্রাসা হেরিটেজ',
    subtitle: 'এমেরাল্ড ফিলিগ্রি ফ্রেম ও আরবী-বাংলা দ্বিভাষিক শিরোনাম',
    accentHex: '#065F46',
  },
  {
    id: 'modern-teal',
    name: 'ডিজাইন ৪ · মডার্ন স্কুল ও কোচিং',
    subtitle: 'টিল ওয়েভ ব্যানার, আধুনিক কার্ড টেবিল ও নির্দেশনা বক্স',
    accentHex: '#0F766E',
  },
  {
    id: 'classic-ledger',
    name: 'ডিজাইন ৫ · ক্লিন সাদাকালো প্রিন্ট',
    subtitle: 'ফটোকপি ও দ্রুত প্রিন্টের জন্য হাই-কনট্রাস্ট ফরম্যাট',
    accentHex: '#334155',
  },
];

export function createDefaultExamRoutine(): ExamRoutineData {
  return {
    id: `er-${Date.now()}`,
    design: 'noorani-board',
    arabicHeader: 'المجلس النوراني لتعليم القرآن بشيتاغونغ بنغلاديش',
    institutionNameBn: "নূরানী তা'লীমুল কুরআন বোর্ড চট্টগ্রাম বাংলাদেশ",
    addressBn: 'প্রধান কার্যালয়: আল্ জামিয়াতুল আহলিয়া দারুল উলূম মুঈনুল ইসলাম হাটহাজারী চট্টগ্রাম, বাংলাদেশ।',
    institutionNameEn: 'NOORANI TALIMUL QURAN BOARD CHITTAGONG BANGLADESH',
    addressEn:
      'Head Office: Al Jamiatul Ahlia Darul Uloom Moinul Islam Hathazari, Chittagong, Bangladesh.',
    websiteOrPhone: 'www.nooraniboardctg.com',
    logoDataUrl: '',
    showWatermark: true,
    examTitle: 'কেন্দ্রীয় সনদ পরীক্ষা: (৩য় শ্রেণি) ১৪৪৮ হিজরী',
    routineBadgeText: 'পরীক্ষার রুটিন',
    showAfternoonColumn: true,
    colDateLabel: 'তারিখ',
    colDayLabel: 'বার',
    colMorningLabel: 'সকাল (লিখিত)',
    colAfternoonLabel: 'বিকাল (মৌখিক)',
    rows: [
      {
        id: 'er-row-1',
        dateText: '৩১/০১/২০২৭ইং',
        dayName: 'রবিবার',
        morningSubject: 'আরবী লিখা',
        afternoonSubject: 'কুরআন মাজীদ ও তাজবীদ',
        afternoonTag: '(মৌখিক)',
      },
      {
        id: 'er-row-2',
        dateText: '০১/০২/২০২৭ইং',
        dayName: 'সোমবার',
        morningSubject: 'বাংলা',
        afternoonSubject: 'হাদীস শরীফ ও আসমাউল হুসনা',
        afternoonTag: '(মৌখিক)',
      },
      {
        id: 'er-row-3',
        dateText: '০২/০২/২০২৭ইং',
        dayName: 'মঙ্গলবার',
        morningSubject: 'গণিত',
        afternoonSubject: 'কালিমা ও মাসায়িল',
        afternoonTag: '(মৌখিক)',
      },
      {
        id: 'er-row-4',
        dateText: '০৩/০২/২০২৭ইং',
        dayName: 'বুধবার',
        morningSubject: 'ইংরেজি',
        afternoonSubject: 'আদইয়ায়ে সালাত ও আদইয়ায়ে মাসনূনাহ',
        afternoonTag: '(মৌখিক)',
      },
      {
        id: 'er-row-5',
        dateText: '০৪/০২/২০২৭ইং',
        dayName: 'বৃহস্পতিবার',
        morningSubject: 'সমাজ-বিজ্ঞান ও সাধারণ জ্ঞান',
        afternoonSubject: '*',
        afternoonTag: '',
      },
    ],
    instructionsHeading: 'পরীক্ষার্থীদের জন্য বিশেষ নির্দেশিকা:',
    instructions: [
      'লিখিত পরীক্ষা সকাল ৯.০০ ঘটিকা এবং মৌখিক পরীক্ষা বেলা ২.০০ ঘটিকায় আরম্ভ হবে ইনশাআল্লাহ। লিখিত পরীক্ষা শুরু হওয়ার ৩০ মিনিট পূর্বে নিজ আসন গ্রহণ করতে হবে।',
      'প্রতিদিন প্রবেশপত্র সঙ্গে আনতে হবে।',
      'পরীক্ষার হলে প্রয়োজনীয় উপকরণ (কলম, পেন্সিল, রাবার, জ্যামিতিবক্স, প্রবেশপত্র ও ক্লিপবোর্ড) ব্যতিত অন্যকোন কিছু সাথে রাখা যাবে না।',
      'উত্তরপত্রের প্রথম পৃষ্ঠার নির্ধারিত স্থানে নিজ নাম, পরীক্ষার বিষয়, শ্রেণি, রোল নং, রেজি. নং, মাদ্রাসা নিবন্ধন নম্বর ও তারিখ স্পষ্টভাবে (ওভার রাইটিং ব্যতিত) লিখতে হবে।',
      'উত্তরপত্র বিতরণের পর একঘন্টা অতিবাহিত না হওয়া পর্যন্ত কোন পরীক্ষার্থী বাহিরে যেতে পারবে না।',
      'পরীক্ষার্থীকে প্রতিদিন স্বাক্ষরপত্রে অবশ্যই স্বাক্ষর করতে হবে। স্বাক্ষর ব্যতিত পরীক্ষার্থীকে অনুপস্থিত বলে গণ্য করা হবে।',
      'প্রশ্নপত্র হস্তগত হওয়ার পর প্রথমে ভালোভাবে প্রশ্নপত্র পড়ে নিবে। কোনো প্রশ্ন বুঝে না আসলে পরীক্ষকের শরনাপন্ন হবে।',
      'অনিবার্য কারণ বশতঃ পরীক্ষার কোন বিষয় স্থগিত হলে সকল পরীক্ষা সমাপ্ত হওয়ার পর পর্যায়ক্রমে স্থগিতকৃত বিষয় সমূহের পরীক্ষা অনুষ্ঠিত হবে।',
      'পরীক্ষার্থীদের পরিস্কার পরিচ্ছন্নতার দিকে লক্ষ্য রাখা আবশ্যক।',
    ],
    controllerTitle: 'পরীক্ষা নিয়ন্ত্রক-',
    controllerName: 'মুফতী মুহাম্মদ আলী',
    signatureDataUrl: '',
  };
}

export function createSchoolSampleExamRoutine(): ExamRoutineData {
  return {
    id: `er-${Date.now()}`,
    design: 'royal-academy',
    arabicHeader: '',
    institutionNameBn: 'আদর্শ উচ্চ বিদ্যালয় ও একাডেমি',
    addressBn: 'উপজেলা সদর, নেত্রকোনা, বাংলাদেশ।',
    institutionNameEn: 'ADARSHA HIGH SCHOOL & ACADEMY',
    addressEn: 'Upazila Sadar, Netrokona · Phone: 01700-000000',
    websiteOrPhone: 'মোবাইল: 01700-000000 · ইমেইল: info@adarshaschool.edu.bd',
    logoDataUrl: '',
    showWatermark: true,
    examTitle: 'বার্ষিক পরীক্ষা: (ষষ্ঠ - দশম শ্রেণি) ২০২৬ ইং',
    routineBadgeText: 'পরীক্ষার সময়সূচি / রুটিন',
    showAfternoonColumn: true,
    colDateLabel: 'তারিখ',
    colDayLabel: 'বার',
    colMorningLabel: 'প্রথম শিফট (সকাল ১০:০০)',
    colAfternoonLabel: 'দ্বিতীয় শিফট (দুপুর ২:০০)',
    rows: [
      {
        id: 'sc-row-1',
        dateText: '১৫/১১/২০২৬ইং',
        dayName: 'রবিবার',
        morningSubject: 'বাংলা ১ম পত্র',
        afternoonSubject: 'বাংলা ২য় পত্র',
        afternoonTag: '(ষষ্ঠ - নবম)',
      },
      {
        id: 'sc-row-2',
        dateText: '১৭/১১/২০২৬ইং',
        dayName: 'মঙ্গলবার',
        morningSubject: 'ইংরেজি ১ম পত্র',
        afternoonSubject: 'ইংরেজি ২য় পত্র',
        afternoonTag: '(ষষ্ঠ - নবম)',
      },
      {
        id: 'sc-row-3',
        dateText: '১৯/১১/২০২৬ইং',
        dayName: 'বৃহস্পতিবার',
        morningSubject: 'সাধারণ গণিত',
        afternoonSubject: 'তথ্য ও যোগাযোগ প্রযুক্তি',
        afternoonTag: '',
      },
      {
        id: 'sc-row-4',
        dateText: '২২/১১/২০২৬ইং',
        dayName: 'রবিবার',
        morningSubject: 'সাধারণ বিজ্ঞান',
        afternoonSubject: 'ধর্ম ও নৈতিক শিক্ষা',
        afternoonTag: '',
      },
      {
        id: 'sc-row-5',
        dateText: '২৪/১১/২০২৬ইং',
        dayName: 'মঙ্গলবার',
        morningSubject: 'বাংলাদেশ ও বিশ্বপরিচয়',
        afternoonSubject: 'কৃষি / গার্হস্থ্য বিজ্ঞান',
        afternoonTag: '',
      },
    ],
    instructionsHeading: 'পরীক্ষার্থীদের জন্য সাধারণ নির্দেশাবলি:',
    instructions: [
      'পরীক্ষা শুরুর অন্তত ২০ মিনিট পূর্বে পরীক্ষার হলে নিজ আসন গ্রহণ করতে হবে।',
      'প্রবেশপত্র ও বিদ্যালয়ের নির্ধারিত ইউনিফর্ম ব্যতীত পরীক্ষার হলে প্রবেশ করা যাবে না।',
      'পরীক্ষার হলে মোবাইল ফোন, স্মার্টওয়াচ বা যেকোনো ইলেকট্রনিক ডিভাইস সম্পূর্ণ নিষিদ্ধ।',
      'অনিবার্য কারণে কোনো পরীক্ষা স্থগিত হলে পরবর্তী নোটিশের মাধ্যমে নতুন তারিখ জানানো হবে।',
    ],
    controllerTitle: 'প্রধান শিক্ষক / পরীক্ষা নিয়ন্ত্রক-',
    controllerName: 'মোঃ সাইফুল ইসলাম',
    signatureDataUrl: '',
  };
}

export function validateExamRoutine(data: ExamRoutineData): string | null {
  if (!data.institutionNameBn.trim() && !data.institutionNameEn.trim()) {
    return 'অনুগ্রহ করে প্রতিষ্ঠানের নাম লিখুন।';
  }
  if (!data.examTitle.trim()) {
    return 'অনুগ্রহ করে পরীক্ষার শিরোনাম লিখুন।';
  }
  if (data.rows.length === 0) {
    return 'রুটিনে কমপক্ষে একটি তারিখ ও বিষয়ের সারি যুক্ত করুন।';
  }
  return null;
}
