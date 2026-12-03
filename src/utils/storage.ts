import { CvData, PremiumVoucher, ShopProfile, ServicePreset } from '../types';
import { DEFAULT_CV_DATA, DEFAULT_SERVICE_PRESETS, DEFAULT_SHOP_PROFILE } from './documentLogic';

const KEYS = {
  VOUCHERS: 'mb_studio_vouchers_v3',
  CVS: 'mb_studio_cvs_v3',
  SHOP: 'mb_studio_shop_v3',
  PRESETS: 'mb_studio_presets_v3',
};

const SEED_VOUCHERS: PremiumVoucher[] = [
  {
    id: 'pv-seed-1',
    voucherNo: 'MBC-261202-1042',
    date: '2026-12-02',
    customerName: 'মো: জহিরুল ইসলাম',
    customerPhone: '01603371498',
    customerAddress: 'সুখারী, আটপাড়া, নেত্রকোনা',
    paymentMethod: 'নগদ (Cash)',
    items: [
      { id: 'i1', name: 'প্রফেশনাল সিভি তৈরি ও প্রিন্ট (২ পাতা)', qty: 2, unitPrice: 80, total: 160 },
      { id: 'i2', name: 'পাসপোর্ট সাইজ ছবি প্রিন্ট (৪ কপি)', qty: 1, unitPrice: 50, total: 50 },
      { id: 'i3', name: 'জাতীয় পরিচয়পত্র (NID) লেমিনেটিং', qty: 1, unitPrice: 20, total: 20 },
    ],
    subtotal: 230,
    discount: 10,
    grandTotal: 220,
    note: 'উচ্চমানের লেজার প্রিন্ট ও ডেলিভারি সম্পন্ন',
    layoutMode: 'dual',
    theme: 'executive',
    createdAt: '2026-12-02T10:15:00.000Z',
  },
];

const SEED_CVS: CvData[] = [
  {
    ...DEFAULT_CV_DATA,
    id: 'cv-seed-1',
    pageMode: '2-page',
    savedAt: '2026-12-02T09:30:00.000Z',
  },
];

export function loadSavedVouchers(): PremiumVoucher[] {
  try {
    const raw = localStorage.getItem(KEYS.VOUCHERS);
    if (!raw) {
      localStorage.setItem(KEYS.VOUCHERS, JSON.stringify(SEED_VOUCHERS));
      return SEED_VOUCHERS;
    }
    return JSON.parse(raw);
  } catch {
    return SEED_VOUCHERS;
  }
}

export function persistSavedVouchers(list: PremiumVoucher[]): void {
  try {
    localStorage.setItem(KEYS.VOUCHERS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedCvs(): CvData[] {
  try {
    const raw = localStorage.getItem(KEYS.CVS);
    if (!raw) {
      localStorage.setItem(KEYS.CVS, JSON.stringify(SEED_CVS));
      return SEED_CVS;
    }
    return JSON.parse(raw);
  } catch {
    return SEED_CVS;
  }
}

export function persistSavedCvs(list: CvData[]): void {
  try {
    localStorage.setItem(KEYS.CVS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadShopProfile(): ShopProfile {
  try {
    const raw = localStorage.getItem(KEYS.SHOP);
    if (!raw) return DEFAULT_SHOP_PROFILE;
    return { ...DEFAULT_SHOP_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SHOP_PROFILE;
  }
}

export function persistShopProfile(profile: ShopProfile): void {
  try {
    localStorage.setItem(KEYS.SHOP, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadServicePresets(): ServicePreset[] {
  try {
    const raw = localStorage.getItem(KEYS.PRESETS);
    if (!raw) return DEFAULT_SERVICE_PRESETS;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_SERVICE_PRESETS;
  }
}

export function persistServicePresets(presets: ServicePreset[]): void {
  try {
    localStorage.setItem(KEYS.PRESETS, JSON.stringify(presets));
  } catch {
    // ignore
  }
}
