import {
  AdmissionFormData,
  CvData,
  ExamRoutineData,
  FeeReceiptData,
  InstVoucherData,
  OmrSheetConfig,
  PremiumVoucher,
  ServicePreset,
  ShopProfile,
} from '../types';
import { DEFAULT_SERVICE_PRESETS, DEFAULT_SHOP_PROFILE } from './documentLogic';

function keysForUser(uid: string) {
  const safe = (uid || 'guest').replace(/[^a-zA-Z0-9_\-]/g, '_');
  return {
    VOUCHERS: `hos_vouchers_${safe}`,
    CVS: `hos_cvs_${safe}`,
    OMRS: `hos_omrs_${safe}`,
    ADMISSIONS: `hos_admissions_${safe}`,
    RECEIPTS: `hos_receipts_${safe}`,
    INST_VOUCHERS: `hos_inst_vouchers_${safe}`,
    EXAM_ROUTINES: `hos_exam_routines_${safe}`,
    SHOP: `hos_shop_${safe}`,
    PRESETS: `hos_presets_${safe}`,
  };
}

export function clearLegacyMaBabaStorage(): void {
  try {
    localStorage.removeItem('mb_studio_vouchers_v3');
    localStorage.removeItem('mb_studio_cvs_v3');
    localStorage.removeItem('mb_studio_shop_v3');
    localStorage.removeItem('mb_studio_presets_v3');
  } catch {
    // ignore storage errors
  }
}

function normalizeVoucher(raw: Partial<PremiumVoucher>): PremiumVoucher {
  const grandTotal = Math.max(0, Number(raw.grandTotal) || 0);
  const paidAmount =
    typeof raw.paidAmount === 'number' && Number.isFinite(raw.paidAmount)
      ? Math.min(grandTotal, Math.max(0, raw.paidAmount))
      : grandTotal;
  const dueAmount =
    typeof raw.dueAmount === 'number' && Number.isFinite(raw.dueAmount)
      ? Math.max(0, raw.dueAmount)
      : Math.max(0, Math.round((grandTotal - paidAmount) * 100) / 100);

  return {
    ...(raw as PremiumVoucher),
    grandTotal,
    paidAmount,
    dueAmount,
  };
}

export function loadSavedVouchers(uid: string): PremiumVoucher[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.VOUCHERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeVoucher) : [];
  } catch {
    return [];
  }
}

export function persistSavedVouchers(list: PremiumVoucher[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.VOUCHERS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedCvs(uid: string): CvData[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.CVS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedCvs(list: CvData[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.CVS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadShopProfile(
  uid: string,
  fallback: ShopProfile = DEFAULT_SHOP_PROFILE
): ShopProfile {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.SHOP);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function persistShopProfile(profile: ShopProfile, uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.SHOP, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadServicePresets(uid: string): ServicePreset[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.PRESETS);
    if (!raw) return DEFAULT_SERVICE_PRESETS;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_SERVICE_PRESETS;
  }
}

export function persistServicePresets(presets: ServicePreset[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.PRESETS, JSON.stringify(presets));
  } catch {
    // ignore
  }
}

export function loadSavedOmrSheets(uid: string): OmrSheetConfig[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.OMRS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedOmrSheets(list: OmrSheetConfig[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.OMRS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedAdmissions(uid: string): AdmissionFormData[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.ADMISSIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedAdmissions(list: AdmissionFormData[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.ADMISSIONS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedReceipts(uid: string): FeeReceiptData[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.RECEIPTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedReceipts(list: FeeReceiptData[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.RECEIPTS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedInstVouchers(uid: string): InstVoucherData[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.INST_VOUCHERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedInstVouchers(list: InstVoucherData[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.INST_VOUCHERS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedExamRoutines(uid: string): ExamRoutineData[] {
  const KEYS = keysForUser(uid);
  try {
    const raw = localStorage.getItem(KEYS.EXAM_ROUTINES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedExamRoutines(list: ExamRoutineData[], uid: string): void {
  const KEYS = keysForUser(uid);
  try {
    localStorage.setItem(KEYS.EXAM_ROUTINES, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}
