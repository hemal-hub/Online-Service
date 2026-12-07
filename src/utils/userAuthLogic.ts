import { ShopProfile, UserAccountProfile, UserAccountStatus } from '../types';

export const USER_SCHEMA_LIMITS = {
  UID_MAX: 128,
  UID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 100,
  SHOP_NAME_MIN: 2,
  SHOP_NAME_MAX: 120,
  PHOTO_URL_MAX: 65000,
  MOBILE_MIN: 6,
  MOBILE_MAX: 25,
  ADDRESS_MIN: 2,
  ADDRESS_MAX: 250,
  EMAIL_MIN: 5,
  EMAIL_MAX: 150,
  ADMIN_NOTE_MAX: 300,
  PASSWORD_MIN: 6,
} as const;

export interface RegistrationFormInput {
  fullName: string;
  shopName: string;
  mobile: string;
  address: string;
  email: string;
  password: string;
  photoUrl: string;
}

/**
 * Validates registration input strictly against firebase-blueprint.json boundaries.
 */
export function validateRegistrationInput(
  input: RegistrationFormInput,
  requirePassword = true
): string | null {
  const fullName = input.fullName.trim();
  const shopName = input.shopName.trim();
  const mobile = input.mobile.trim();
  const address = input.address.trim();
  const email = input.email.trim();

  if (fullName.length < USER_SCHEMA_LIMITS.FULL_NAME_MIN) {
    return 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।';
  }
  if (shopName.length < USER_SCHEMA_LIMITS.SHOP_NAME_MIN) {
    return 'অনুগ্রহ করে আপনার দোকান বা প্রতিষ্ঠানের নাম লিখুন।';
  }
  if (mobile.length < USER_SCHEMA_LIMITS.MOBILE_MIN) {
    return 'অনুগ্রহ করে সঠিক মোবাইল নম্বর লিখুন।';
  }
  if (address.length < USER_SCHEMA_LIMITS.ADDRESS_MIN) {
    return 'অনুগ্রহ করে আপনার পূর্ণ ঠিকানা লিখুন।';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।';
  }
  if (requirePassword && input.password.trim().length < USER_SCHEMA_LIMITS.PASSWORD_MIN) {
    return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
  }
  if (input.photoUrl.length > USER_SCHEMA_LIMITS.PHOTO_URL_MAX) {
    return 'ছবির ফাইল সাইজ অনেক বড়, অনুগ্রহ করে ছোট ছবি নির্বাচন করুন।';
  }
  return null;
}

/**
 * Sanitizes and truncates a user profile payload to guaranteed blueprint schema limits.
 */
export function sanitizeUserProfilePayload(
  profile: Omit<UserAccountProfile, 'createdAt' | 'updatedAt' | 'authSource'>
): Omit<UserAccountProfile, 'createdAt' | 'updatedAt' | 'authSource'> {
  const cleanUid = profile.uid
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, USER_SCHEMA_LIMITS.UID_MAX);

  return {
    uid: cleanUid || `user-${Date.now()}`,
    fullName: profile.fullName.trim().slice(0, USER_SCHEMA_LIMITS.FULL_NAME_MAX),
    shopName: profile.shopName.trim().slice(0, USER_SCHEMA_LIMITS.SHOP_NAME_MAX),
    photoUrl: (profile.photoUrl || '').slice(0, USER_SCHEMA_LIMITS.PHOTO_URL_MAX),
    mobile: profile.mobile.trim().slice(0, USER_SCHEMA_LIMITS.MOBILE_MAX),
    address: profile.address.trim().slice(0, USER_SCHEMA_LIMITS.ADDRESS_MAX),
    email: profile.email.trim().toLowerCase().slice(0, USER_SCHEMA_LIMITS.EMAIL_MAX),
    role: 'user',
    status: profile.status === 'suspended' || profile.status === 'pending' ? profile.status : 'active',
    voucherCount: Math.max(0, Math.floor(Number(profile.voucherCount) || 0)),
    cvCount: Math.max(0, Math.floor(Number(profile.cvCount) || 0)),
    adminNote: (profile.adminNote || '').trim().slice(0, USER_SCHEMA_LIMITS.ADMIN_NOTE_MAX),
  };
}

/**
 * Builds a personalized shop header profile for a tenant user.
 */
export function buildShopProfileFromUser(
  user: UserAccountProfile,
  existingShop?: ShopProfile
): ShopProfile {
  return {
    name: existingShop?.name || user.shopName || user.fullName,
    englishName: existingShop?.englishName || user.shopName.toUpperCase(),
    tagline:
      existingShop?.tagline ||
      'ফটোকপি, কম্পিউটার কম্পোজ, প্রফেশনাল সিভি, ছবি প্রিন্ট ও সকল অনলাইন সেবা',
    address: existingShop?.address || user.address,
    phone: existingShop?.phone || user.mobile,
    email: existingShop?.email || user.email,
    footerNote:
      existingShop?.footerNote ||
      `ধন্যবাদ! আবার আসবেন — ${user.shopName || user.fullName} (Hemal Online Service)`,
  };
}

/**
 * Detects whether the current browser URL targets the separate Admin Panel route (/admin).
 */
export function isAdminRoutePath(pathname: string, hash = ''): boolean {
  const normalizedPath = pathname.toLowerCase().replace(/\/+$/, '');
  const normalizedHash = hash.toLowerCase();
  return (
    normalizedPath === '/admin' ||
    normalizedPath.startsWith('/admin/') ||
    normalizedHash === '#/admin' ||
    normalizedHash.startsWith('#/admin/')
  );
}

export function filterAdminUsers(
  users: UserAccountProfile[],
  query: string,
  statusFilter: 'all' | UserAccountStatus
): UserAccountProfile[] {
  const q = query.trim().toLowerCase();
  return users.filter((u) => {
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.shopName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.mobile.toLowerCase().includes(q) ||
      u.address.toLowerCase().includes(q)
    );
  });
}

export interface AdminUserStats {
  total: number;
  active: number;
  suspended: number;
  pending: number;
  totalVouchers: number;
  totalCvs: number;
}

export function computeAdminStats(users: UserAccountProfile[]): AdminUserStats {
  return users.reduce<AdminUserStats>(
    (acc, u) => {
      acc.total += 1;
      if (u.status === 'active') acc.active += 1;
      else if (u.status === 'suspended') acc.suspended += 1;
      else acc.pending += 1;
      acc.totalVouchers += Math.max(0, Number(u.voucherCount) || 0);
      acc.totalCvs += Math.max(0, Number(u.cvCount) || 0);
      return acc;
    },
    { total: 0, active: 0, suspended: 0, pending: 0, totalVouchers: 0, totalCvs: 0 }
  );
}

export function extractInnerFirebaseErrorText(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error;
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return raw;
}

export function parseFirebaseAuthOrFirestoreError(
  error: unknown,
  isFirebaseConfigured: boolean,
  projectId: string
): {
  message: string;
  needsEmailProviderEnable?: boolean;
  needsFirestoreSetup?: boolean;
} {
  if (!isFirebaseConfigured) {
    return {
      message:
        'Vercel-এ Firebase Environment Variables (VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID) এখনো যুক্ত করা হয়নি। Vercel Project Settings → Environment Variables-এ এগুলো সেট করে রি-ডিপ্লয় করুন।',
    };
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const innerMessage = extractInnerFirebaseErrorText(error);
  const lowerMsg = innerMessage.toLowerCase();

  if (
    code === 'unavailable' ||
    lowerMsg.includes('client is offline') ||
    lowerMsg.includes('failed to get document') ||
    lowerMsg.includes('does not exist') ||
    lowerMsg.includes('not_found')
  ) {
    return {
      message: `Firestore Database-এর সাথে সংযোগ করা যাচ্ছে না (${projectId})। আপনার Firebase Console → Databases & Storage → Firestore Database-এ গিয়ে Database তৈরি করা আছে কিনা নিশ্চিত করুন।`,
      needsFirestoreSetup: true,
    };
  }

  if (
    code === 'permission-denied' ||
    lowerMsg.includes('missing or insufficient permissions') ||
    lowerMsg.includes('permission-denied')
  ) {
    return {
      message: `Firestore Security Rules অনুমতি দিচ্ছে না (${projectId})। Firebase Console → Firestore Database → Rules-এ গিয়ে প্রজেক্টের firestore.rules নিয়মগুলো Publish করুন।`,
      needsFirestoreSetup: true,
    };
  }

  if (code === 'auth/unauthorized-domain') {
    return {
      message:
        'এই ডোমেইনটি Firebase Console-এ অনুমোদিত নয়। Firebase Console → Authentication → Settings → Authorized domains-এ আপনার Vercel ডোমেইনটি যুক্ত করুন।',
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      message:
        'Firebase Console-এ Email/Password সাইন-ইন এখনো চালু করা হয়নি। নিচের লিংকে ক্লিক করে Email/Password চালু করুন, অথবা এখনই Google দিয়ে অ্যাকাউন্ট তৈরি/লগইন করুন।',
      needsEmailProviderEnable: true,
    };
  }
  if (code === 'auth/email-already-in-use') {
    return { message: 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। অনুগ্রহ করে লগইন করুন।' };
  }
  if (code === 'auth/invalid-email') {
    return { message: 'ইমেইল ঠিকানাটি সঠিক নয়।' };
  }
  if (code === 'auth/weak-password') {
    return { message: 'পাসওয়ার্ডটি দুর্বল—কমপক্ষে ৬ অক্ষরের শক্তিশালী পাসওয়ার্ড দিন।' };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return { message: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।' };
  }
  if (code === 'auth/popup-closed-by-user') {
    return { message: 'সাইন-ইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।' };
  }
  if (code === 'auth/popup-blocked') {
    return { message: 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।' };
  }
  return {
    message:
      innerMessage && !innerMessage.startsWith('{')
        ? innerMessage
        : 'লগইন বা রেজিস্ট্রেশনে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
  };
}
