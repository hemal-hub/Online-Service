import {
  AdminChatThread,
  AdminProfileConfig,
  NoticeItem,
  PromptItem,
  SiteBannerConfig,
  UserAccountProfile,
} from '../types';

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

export const ADMIN_PROFILE_SCHEMA_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 100,
  DESIGNATION_MIN: 1,
  DESIGNATION_MAX: 100,
  PHOTO_URL_MAX: 65000,
} as const;

export const NOTICE_SCHEMA_LIMITS = {
  ID_MAX: 128,
  TITLE_MIN: 2,
  TITLE_MAX: 160,
  BODY_MIN: 2,
  BODY_MAX: 4000,
  IMAGE_URL_MAX: 250000,
  ATTACHMENT_URL_MAX: 400,
  AUTHOR_NAME_MIN: 1,
  AUTHOR_NAME_MAX: 100,
  AUTHOR_PHOTO_MAX: 65000,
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

export function createDefaultAdminProfile(): AdminProfileConfig {
  return {
    id: 'adminProfile',
    displayName: 'Niloy Ahmed Hemal',
    designation: 'প্রতিষ্ঠাতা ও অ্যাডমিন · Hemal Online Service',
    photoUrl: DEFAULT_BANNER_IMAGE_PATH,
  };
}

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

export function validateSafeExternalLink(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  return /^https?:\/\/.+/i.test(trimmed);
}

export function validateAdminProfileInput(input: {
  displayName: string;
  designation: string;
  photoUrl: string;
}): string | null {
  if (input.displayName.trim().length < ADMIN_PROFILE_SCHEMA_LIMITS.NAME_MIN) {
    return 'অনুগ্রহ করে অ্যাডমিনের নাম লিখুন (কমপক্ষে ২ অক্ষর)।';
  }
  if (input.designation.trim().length < ADMIN_PROFILE_SCHEMA_LIMITS.DESIGNATION_MIN) {
    return 'অনুগ্রহ করে পদবি বা পরিচিতি লিখুন।';
  }
  if (!validateSafeImageSource(input.photoUrl)) {
    return 'ছবির ফরম্যাট বা লিংক সঠিক নয়।';
  }
  if (input.photoUrl.length > ADMIN_PROFILE_SCHEMA_LIMITS.PHOTO_URL_MAX) {
    return 'অ্যাডমিন ছবির সাইজ বড়, অনুগ্রহ করে নতুন করে আপলোড করুন।';
  }
  return null;
}

export function sanitizeAdminProfilePayload(
  input: Omit<AdminProfileConfig, 'updatedAt'>
): Omit<AdminProfileConfig, 'updatedAt'> {
  const cleanPhoto = input.photoUrl.trim();
  return {
    id: 'adminProfile',
    displayName:
      input.displayName.trim().slice(0, ADMIN_PROFILE_SCHEMA_LIMITS.NAME_MAX) || 'Admin',
    designation:
      input.designation.trim().slice(0, ADMIN_PROFILE_SCHEMA_LIMITS.DESIGNATION_MAX) ||
      'অ্যাডমিন',
    photoUrl: validateSafeImageSource(cleanPhoto)
      ? cleanPhoto.slice(0, ADMIN_PROFILE_SCHEMA_LIMITS.PHOTO_URL_MAX)
      : '',
  };
}

export function validateNoticeInput(input: {
  title: string;
  body: string;
  imageUrl: string;
  attachmentUrl: string;
}): string | null {
  if (input.title.trim().length < NOTICE_SCHEMA_LIMITS.TITLE_MIN) {
    return 'অনুগ্রহ করে নোটিশের শিরোনাম লিখুন (কমপক্ষে ২ অক্ষর)।';
  }
  if (input.body.trim().length < NOTICE_SCHEMA_LIMITS.BODY_MIN) {
    return 'অনুগ্রহ করে নোটিশের বিস্তারিত বিবরণ লিখুন।';
  }
  if (!validateSafeImageSource(input.imageUrl)) {
    return 'নোটিশের ছবির ফরম্যাট সঠিক নয়।';
  }
  if (input.imageUrl.length > NOTICE_SCHEMA_LIMITS.IMAGE_URL_MAX) {
    return 'নোটিশের ছবির সাইজ অনেক বড়, অনুগ্রহ করে ছোট ছবি নির্বাচন করুন।';
  }
  if (!validateSafeExternalLink(input.attachmentUrl)) {
    return 'সংযুক্ত লিংকটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।';
  }
  return null;
}

export function sanitizeNoticePayload(
  input: Omit<NoticeItem, 'createdAt' | 'updatedAt'>
): Omit<NoticeItem, 'createdAt' | 'updatedAt'> {
  const cleanId =
    input.id
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '-')
      .slice(0, NOTICE_SCHEMA_LIMITS.ID_MAX) || `notice-${Date.now()}`;
  const cleanImg = input.imageUrl.trim();
  const cleanAttachment = input.attachmentUrl.trim();
  const cleanAuthorPhoto = input.authorPhotoUrl.trim();

  return {
    id: cleanId,
    title: input.title.trim().slice(0, NOTICE_SCHEMA_LIMITS.TITLE_MAX),
    body: input.body.trim().slice(0, NOTICE_SCHEMA_LIMITS.BODY_MAX),
    imageUrl: validateSafeImageSource(cleanImg)
      ? cleanImg.slice(0, NOTICE_SCHEMA_LIMITS.IMAGE_URL_MAX)
      : '',
    attachmentUrl: validateSafeExternalLink(cleanAttachment)
      ? cleanAttachment.slice(0, NOTICE_SCHEMA_LIMITS.ATTACHMENT_URL_MAX)
      : '',
    priority: input.priority === 'important' ? 'important' : 'normal',
    isPublished: Boolean(input.isPublished),
    authorName:
      input.authorName.trim().slice(0, NOTICE_SCHEMA_LIMITS.AUTHOR_NAME_MAX) || 'Admin',
    authorPhotoUrl: validateSafeImageSource(cleanAuthorPhoto)
      ? cleanAuthorPhoto.slice(0, NOTICE_SCHEMA_LIMITS.AUTHOR_PHOTO_MAX)
      : '',
  };
}

export function sortNoticesByRecent(notices: NoticeItem[]): NoticeItem[] {
  return [...notices].sort((a, b) => {
    const tA = a.createdAt ? Date.parse(a.createdAt) || 0 : 0;
    const tB = b.createdAt ? Date.parse(b.createdAt) || 0 : 0;
    return tB - tA;
  });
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

export interface AdminChatContactItem {
  userId: string;
  userName: string;
  shopName: string;
  userEmail: string;
  userPhotoUrl: string;
  thread: AdminChatThread | null;
  userProfile: UserAccountProfile | null;
}

/**
 * Merges active chat threads with all registered users so Admin can reply to existing
 * conversations or initiate a direct message to ANY user seamlessly.
 */
export function mergeUsersAndChatThreads(
  users: UserAccountProfile[],
  threads: AdminChatThread[]
): AdminChatContactItem[] {
  const userMap = new Map<string, UserAccountProfile>();
  for (const u of users) {
    userMap.set(u.uid, u);
  }

  const seen = new Set<string>();
  const contacts: AdminChatContactItem[] = [];

  for (const thread of sortChatThreadsByRecent(threads)) {
    const user = userMap.get(thread.userId) || null;
    seen.add(thread.userId);
    contacts.push({
      userId: thread.userId,
      userName: user?.fullName || thread.userName,
      shopName: user?.shopName || thread.shopName,
      userEmail: user?.email || thread.userEmail,
      userPhotoUrl: user?.photoUrl || thread.userPhotoUrl,
      thread,
      userProfile: user,
    });
  }

  const remaining = users
    .filter((u) => !seen.has(u.uid))
    .sort((a, b) => (a.shopName || a.fullName).localeCompare(b.shopName || b.fullName, 'bn'));

  for (const u of remaining) {
    contacts.push({
      userId: u.uid,
      userName: u.fullName,
      shopName: u.shopName,
      userEmail: u.email,
      userPhotoUrl: u.photoUrl,
      thread: null,
      userProfile: u,
    });
  }

  return contacts;
}

export function filterAdminChatContacts(
  contacts: AdminChatContactItem[],
  searchQuery: string
): AdminChatContactItem[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return contacts;
  return contacts.filter(
    (c) =>
      c.userName.toLowerCase().includes(q) ||
      c.shopName.toLowerCase().includes(q) ||
      c.userEmail.toLowerCase().includes(q)
  );
}
