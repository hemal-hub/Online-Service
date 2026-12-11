import { AdminChatThread, PromptItem, SiteBannerConfig } from '../types';

export const DEFAULT_BANNER_IMAGE_PATH =
  '/assets/aistudio/file_000000006c448208b3c843fb8607178f_520a956c.png';

export const BANNER_SCHEMA_LIMITS = {
  BADGE_MAX: 100,
  HEADLINE_MIN: 2,
  HEADLINE_MAX: 160,
  SUBTITLE_MAX: 400,
  CTA_MAX: 60,
  IMAGE_URL_MAX: 450000,
} as const;

export const PROMPT_SCHEMA_LIMITS = {
  ID_MAX: 128,
  SUBJECT_MIN: 1,
  SUBJECT_MAX: 80,
  TITLE_MIN: 2,
  TITLE_MAX: 160,
  TEXT_MIN: 2,
  TEXT_MAX: 8000,
  IMAGE_URL_MAX: 250000,
  EMAIL_MAX: 150,
} as const;

export const CHAT_SCHEMA_LIMITS = {
  ID_MAX: 128,
  USER_NAME_MAX: 100,
  SHOP_NAME_MAX: 120,
  SENDER_NAME_MAX: 120,
  LAST_MESSAGE_MAX: 500,
  MESSAGE_TEXT_MAX: 2000,
} as const;

export const SUGGESTED_PROMPT_SUBJECTS = [
  'ফটো এডিটিং ও ব্যাকগ্রাউন্ড',
  'ভিজিটিং কার্ড ও ব্যানার ডিজাইন',
  'সিভি ও বায়োডাটা রাইটিং',
  'ফেসবুক ও মার্কেটিং পোস্ট',
  'দাপ্তরিক আবেদন ও চিঠি',
  'গ্রাফিক ও লোগো আইডিয়া',
] as const;

export function createDefaultSiteBanner(): SiteBannerConfig {
  return {
    id: 'banner',
    badgeText: 'Niloy Ahmed Hemal · Official Digital Studio',
    headline: 'ডিজিটাল প্রিন্ট, ডকুমেন্ট ও এআই প্রম্পট স্টুডিও',
    subtitle:
      'কম্পিউটার ও অনলাইন সার্ভিস সেন্টারের জন্য A4 ভাউচার, প্রফেশনাল সিভি, ভর্তি ফরম, বেতন রশিদ, OMR Sheet এবং রেডিমেড Prompts—সবকিছু এক প্ল্যাটফর্মে।',
    ctaLabel: 'অ্যাকাউন্ট খুলুন ও কাজ শুরু করুন',
    imageUrl: DEFAULT_BANNER_IMAGE_PATH,
    enabled: true,
  };
}

/**
 * Validates that an image URL or data URI uses a safe scheme (blocks javascript:, data:text/html, etc.).
 */
export function validateSafeImageSource(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/assets/')) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

export function validateBannerInput(input: {
  badgeText: string;
  headline: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl: string;
}): string | null {
  const headline = input.headline.trim();
  const imageUrl = input.imageUrl.trim();

  if (headline.length < BANNER_SCHEMA_LIMITS.HEADLINE_MIN) {
    return 'অনুগ্রহ করে ব্যানারের শিরোনাম লিখুন (কমপক্ষে ২ অক্ষর)।';
  }
  if (!validateSafeImageSource(imageUrl)) {
    return 'ব্যানারের ছবির লিংক বা ফাইল ফরম্যাট সঠিক নয় (PNG, JPG, WebP বা https:// লিংক দিন)।';
  }
  if (imageUrl.length > BANNER_SCHEMA_LIMITS.IMAGE_URL_MAX) {
    return 'ব্যানার ছবির সাইজ অনেক বড়, অনুগ্রহ করে ছোট ছবি নির্বাচন করুন।';
  }
  return null;
}

export function sanitizeBannerPayload(
  input: Omit<SiteBannerConfig, 'updatedAt'>
): Omit<SiteBannerConfig, 'updatedAt'> {
  const cleanImg = input.imageUrl.trim();
  return {
    id: 'banner',
    badgeText: input.badgeText.trim().slice(0, BANNER_SCHEMA_LIMITS.BADGE_MAX),
    headline: input.headline.trim().slice(0, BANNER_SCHEMA_LIMITS.HEADLINE_MAX),
    subtitle: input.subtitle.trim().slice(0, BANNER_SCHEMA_LIMITS.SUBTITLE_MAX),
    ctaLabel: input.ctaLabel.trim().slice(0, BANNER_SCHEMA_LIMITS.CTA_MAX),
    imageUrl: validateSafeImageSource(cleanImg)
      ? cleanImg.slice(0, BANNER_SCHEMA_LIMITS.IMAGE_URL_MAX)
      : DEFAULT_BANNER_IMAGE_PATH,
    enabled: Boolean(input.enabled),
  };
}

export function validatePromptInput(input: {
  subject: string;
  title: string;
  promptText: string;
  previewImageUrl: string;
}): string | null {
  if (input.subject.trim().length < PROMPT_SCHEMA_LIMITS.SUBJECT_MIN) {
    return 'অনুগ্রহ করে প্রম্পটের বিষয় (Subject) লিখুন।';
  }
  if (input.title.trim().length < PROMPT_SCHEMA_LIMITS.TITLE_MIN) {
    return 'অনুগ্রহ করে প্রম্পটের শিরোনাম লিখুন (কমপক্ষে ২ অক্ষর)।';
  }
  if (input.promptText.trim().length < PROMPT_SCHEMA_LIMITS.TEXT_MIN) {
    return 'অনুগ্রহ করে সম্পূর্ণ প্রম্পট টেক্সট লিখুন।';
  }
  if (!validateSafeImageSource(input.previewImageUrl)) {
    return 'নমুনা ছবির ফরম্যাট সঠিক নয়।';
  }
  if (input.previewImageUrl.length > PROMPT_SCHEMA_LIMITS.IMAGE_URL_MAX) {
    return 'নমুনা ছবির সাইজ অনেক বড়, অনুগ্রহ করে ছোট ছবি নির্বাচন করুন।';
  }
  return null;
}

export function sanitizePromptPayload(
  input: Omit<PromptItem, 'createdAt' | 'updatedAt'>
): Omit<PromptItem, 'createdAt' | 'updatedAt'> {
  const cleanId =
    input.id
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '-')
      .slice(0, PROMPT_SCHEMA_LIMITS.ID_MAX) || `prompt-${Date.now()}`;
  const cleanImg = input.previewImageUrl.trim();

  return {
    id: cleanId,
    subject: input.subject.trim().slice(0, PROMPT_SCHEMA_LIMITS.SUBJECT_MAX),
    title: input.title.trim().slice(0, PROMPT_SCHEMA_LIMITS.TITLE_MAX),
    promptText: input.promptText.trim().slice(0, PROMPT_SCHEMA_LIMITS.TEXT_MAX),
    previewImageUrl: validateSafeImageSource(cleanImg)
      ? cleanImg.slice(0, PROMPT_SCHEMA_LIMITS.IMAGE_URL_MAX)
      : '',
    isPublished: Boolean(input.isPublished),
    createdByEmail: input.createdByEmail.trim().slice(0, PROMPT_SCHEMA_LIMITS.EMAIL_MAX),
  };
}

export function extractPromptSubjects(prompts: PromptItem[]): string[] {
  const set = new Set<string>();
  for (const item of prompts) {
    const subj = item.subject.trim();
    if (subj) set.add(subj);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'bn'));
}

export function filterPrompts(
  prompts: PromptItem[],
  searchQuery: string,
  selectedSubject: string
): PromptItem[] {
  const q = searchQuery.trim().toLowerCase();
  const subj = selectedSubject.trim();

  return prompts.filter((p) => {
    if (subj && subj !== 'all' && p.subject.trim() !== subj) {
      return false;
    }
    if (!q) return true;
    return (
      p.subject.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.promptText.toLowerCase().includes(q)
    );
  });
}

export function validateChatMessageText(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) {
    return 'অনুগ্রহ করে বার্তা লিখুন।';
  }
  if (trimmed.length > CHAT_SCHEMA_LIMITS.MESSAGE_TEXT_MAX) {
    return `বার্তাটি সর্বোচ্চ ${CHAT_SCHEMA_LIMITS.MESSAGE_TEXT_MAX} অক্ষরের মধ্যে রাখুন।`;
  }
  return null;
}

export function sanitizeChatMessageText(text: string): string {
  return text.trim().slice(0, CHAT_SCHEMA_LIMITS.MESSAGE_TEXT_MAX);
}

export function sortChatThreadsByRecent(threads: AdminChatThread[]): AdminChatThread[] {
  return [...threads].sort((a, b) => {
    const tA = a.updatedAt ? Date.parse(a.updatedAt) || 0 : 0;
    const tB = b.updatedAt ? Date.parse(b.updatedAt) || 0 : 0;
    return tB - tA;
  });
}
