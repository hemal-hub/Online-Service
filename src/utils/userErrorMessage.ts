export function isFirestorePermissionDeniedMessage(raw: string): boolean {
  const lower = raw.toLowerCase();
  return (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied') ||
    lower.includes('permission_denied')
  );
}

function extractErrorText(error: unknown): string {
  if (error instanceof Error) return error.message || '';
  if (typeof error === 'string') return error;
  return '';
}

function unwrapStructuredFirestoreMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return trimmed;
  try {
    const parsed = JSON.parse(trimmed) as { error?: unknown };
    return typeof parsed.error === 'string' ? parsed.error : '';
  } catch {
    return trimmed;
  }
}

export function formatUserSafeErrorMessage(error: unknown, fallback: string): string {
  const raw = extractErrorText(error).trim();
  if (!raw) return fallback;

  const isJsonPayload = raw.startsWith('{') && raw.endsWith('}');
  const inner = unwrapStructuredFirestoreMessage(raw);
  const check = (inner || raw).toLowerCase();

  if (isFirestorePermissionDeniedMessage(check)) {
    return 'তথ্যটি এই ডিভাইসে সংরক্ষিত হয়েছে, কিন্তু ক্লাউড ডেটাবেসে সেভ করতে অনুমতি পাওয়া যায়নি। দয়া করে Firebase Console-এ আপডেট করা Firestore Rules পাবলিশ করুন।';
  }

  if (check.includes('quota exceeded') || check.includes('resource-exhausted')) {
    return 'আজকের ক্লাউড ডেটাবেস লিমিট শেষ হয়েছে। তথ্যটি আপাতত এই ডিভাইসে সংরক্ষিত থাকবে এবং আগামীকাল পুনরায় সিঙ্ক করা যাবে।';
  }

  if (check.includes('offline') || check.includes('network') || check.includes('unavailable')) {
    return 'ইন্টারনেট সংযোগ না থাকায় তথ্যটি আপাতত এই ডিভাইসে সংরক্ষিত হয়েছে।';
  }

  // Never expose raw structured JSON diagnostics or internal Firebase error codes in UI boxes.
  if (isJsonPayload) {
    return fallback;
  }

  return raw;
}
