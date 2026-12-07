import {
  AdmissionDesignId,
  AdmissionFormData,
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
