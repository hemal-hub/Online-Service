import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  IS_FIREBASE_CONFIGURED,
  OperationType,
} from '../firebase';
import {
  AdminChatMessage,
  AdminChatThread,
  AdminProfileConfig,
  NoticeItem,
  PromptItem,
  SiteBannerConfig,
  UserAccountProfile,
} from '../types';
import {
  CHAT_SCHEMA_LIMITS,
  createDefaultAdminProfile,
  createDefaultSiteBanner,
  sanitizeAdminProfilePayload,
  sanitizeBannerPayload,
  sanitizeChatMessageText,
  sanitizeNoticePayload,
  sanitizePromptPayload,
  sortChatThreadsByRecent,
  sortNoticesByRecent,
} from './communityLogic';

const LS_BANNER_KEY = 'hos_site_banner_v1';
const LS_ADMIN_PROFILE_KEY = 'hos_admin_profile_v1';
const LS_NOTICES_KEY = 'hos_notices_v1';
const LS_PROMPTS_KEY = 'hos_prompts_v1';
const LS_CHAT_THREADS_KEY = 'hos_chat_threads_v1';
const LS_CHAT_MESSAGES_PREFIX = 'hos_chat_messages_v1_';

const EVENT_ADMIN_PROFILE = 'hos-admin-profile-updated';
const EVENT_NOTICES = 'hos-notices-updated';
const EVENT_CHAT = 'hos-chat-updated';

function emitCommunityEvent(name: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(name));
  }
}

function subscribeLocalEvent(
  eventName: string,
  storageKeyPrefix: string,
  handler: () => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const onCustom = () => handler();
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith(storageKeyPrefix)) {
      handler();
    }
  };
  window.addEventListener(eventName, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(eventName, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}

function toIsoString(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

function docToBanner(data: Record<string, unknown>): SiteBannerConfig {
  const def = createDefaultSiteBanner();
  return {
    id: 'banner',
    badgeText: typeof data.badgeText === 'string' ? data.badgeText : def.badgeText,
    headline: typeof data.headline === 'string' && data.headline ? data.headline : def.headline,
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : def.subtitle,
    ctaLabel: typeof data.ctaLabel === 'string' ? data.ctaLabel : def.ctaLabel,
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : def.imageUrl,
    enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
    updatedAt: toIsoString(data.updatedAt),
  };
}

function docToPrompt(data: Record<string, unknown>, id: string): PromptItem {
  return {
    id: typeof data.id === 'string' ? data.id : id,
    subject: typeof data.subject === 'string' ? data.subject : 'সাধারণ',
    title: typeof data.title === 'string' ? data.title : '',
    promptText: typeof data.promptText === 'string' ? data.promptText : '',
    previewImageUrl: typeof data.previewImageUrl === 'string' ? data.previewImageUrl : '',
    isPublished: typeof data.isPublished === 'boolean' ? data.isPublished : true,
    createdByEmail: typeof data.createdByEmail === 'string' ? data.createdByEmail : '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function docToChatThread(data: Record<string, unknown>, id: string): AdminChatThread {
  return {
    userId: typeof data.userId === 'string' ? data.userId : id,
    userName: typeof data.userName === 'string' ? data.userName : 'ইউজার',
    shopName: typeof data.shopName === 'string' ? data.shopName : 'অনলাইন সার্ভিস',
    userEmail: typeof data.userEmail === 'string' ? data.userEmail : '',
    userPhotoUrl: typeof data.userPhotoUrl === 'string' ? data.userPhotoUrl : '',
    lastMessage: typeof data.lastMessage === 'string' ? data.lastMessage : '',
    lastSenderRole: data.lastSenderRole === 'admin' ? 'admin' : 'user',
    unreadByAdmin: typeof data.unreadByAdmin === 'number' ? data.unreadByAdmin : 0,
    unreadByUser: typeof data.unreadByUser === 'number' ? data.unreadByUser : 0,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function docToChatMessage(data: Record<string, unknown>, id: string): AdminChatMessage {
  return {
    id: typeof data.id === 'string' ? data.id : id,
    threadUserId: typeof data.threadUserId === 'string' ? data.threadUserId : '',
    senderId: typeof data.senderId === 'string' ? data.senderId : '',
    senderRole: data.senderRole === 'admin' ? 'admin' : 'user',
    senderName: typeof data.senderName === 'string' ? data.senderName : 'ইউজার',
    text: typeof data.text === 'string' ? data.text : '',
    createdAt: toIsoString(data.createdAt),
  };
}

/* ---------- Local Storage Fallback Helpers (for unconfigured local preview) ---------- */

function loadLocalBanner(): SiteBannerConfig {
  try {
    const raw = localStorage.getItem(LS_BANNER_KEY);
    if (raw) return { ...createDefaultSiteBanner(), ...JSON.parse(raw), id: 'banner' };
  } catch {
    // ignore
  }
  return createDefaultSiteBanner();
}

function saveLocalBanner(banner: SiteBannerConfig): void {
  try {
    localStorage.setItem(LS_BANNER_KEY, JSON.stringify(banner));
  } catch {
    // ignore
  }
}

function loadLocalPrompts(): PromptItem[] {
  try {
    const raw = localStorage.getItem(LS_PROMPTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalPrompts(list: PromptItem[]): void {
  try {
    localStorage.setItem(LS_PROMPTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function loadLocalThreads(): AdminChatThread[] {
  try {
    const raw = localStorage.getItem(LS_CHAT_THREADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? sortChatThreadsByRecent(parsed) : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalThreads(list: AdminChatThread[]): void {
  try {
    localStorage.setItem(LS_CHAT_THREADS_KEY, JSON.stringify(sortChatThreadsByRecent(list)));
    emitCommunityEvent(EVENT_CHAT);
  } catch {
    // ignore
  }
}

function docToAdminProfile(data: Record<string, unknown>): AdminProfileConfig {
  const def = createDefaultAdminProfile();
  return {
    id: 'adminProfile',
    displayName:
      typeof data.displayName === 'string' && data.displayName.trim()
        ? data.displayName
        : def.displayName,
    designation:
      typeof data.designation === 'string' && data.designation.trim()
        ? data.designation
        : def.designation,
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : def.photoUrl,
    updatedAt: toIsoString(data.updatedAt),
  };
}

function docToNotice(data: Record<string, unknown>, id: string): NoticeItem {
  return {
    id: typeof data.id === 'string' ? data.id : id,
    title: typeof data.title === 'string' ? data.title : '',
    body: typeof data.body === 'string' ? data.body : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    attachmentUrl: typeof data.attachmentUrl === 'string' ? data.attachmentUrl : '',
    priority: data.priority === 'important' ? 'important' : 'normal',
    isPublished: typeof data.isPublished === 'boolean' ? data.isPublished : true,
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Admin',
    authorPhotoUrl: typeof data.authorPhotoUrl === 'string' ? data.authorPhotoUrl : '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function loadLocalAdminProfile(): AdminProfileConfig {
  try {
    const raw = localStorage.getItem(LS_ADMIN_PROFILE_KEY);
    if (raw) return { ...createDefaultAdminProfile(), ...JSON.parse(raw), id: 'adminProfile' };
  } catch {
    // ignore
  }
  return createDefaultAdminProfile();
}

function saveLocalAdminProfile(profile: AdminProfileConfig): void {
  try {
    localStorage.setItem(LS_ADMIN_PROFILE_KEY, JSON.stringify(profile));
    emitCommunityEvent(EVENT_ADMIN_PROFILE);
  } catch {
    // ignore
  }
}

function loadLocalNotices(): NoticeItem[] {
  try {
    const raw = localStorage.getItem(LS_NOTICES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? sortNoticesByRecent(parsed) : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalNotices(list: NoticeItem[]): void {
  try {
    localStorage.setItem(LS_NOTICES_KEY, JSON.stringify(sortNoticesByRecent(list)));
    emitCommunityEvent(EVENT_NOTICES);
  } catch {
    // ignore
  }
}

function loadLocalMessages(userId: string): AdminChatMessage[] {
  try {
    const raw = localStorage.getItem(`${LS_CHAT_MESSAGES_PREFIX}${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalMessages(userId: string, list: AdminChatMessage[]): void {
  try {
    localStorage.setItem(`${LS_CHAT_MESSAGES_PREFIX}${userId}`, JSON.stringify(list));
    emitCommunityEvent(EVENT_CHAT);
  } catch {
    // ignore
  }
}

/* ---------- 1. Website Banner API ---------- */

export async function fetchSiteBanner(): Promise<SiteBannerConfig> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return loadLocalBanner();
  }
  try {
    const snap = await getDoc(doc(db, 'settings', 'banner'));
    if (!snap.exists()) {
      return loadLocalBanner();
    }
    const parsed = docToBanner(snap.data());
    saveLocalBanner(parsed);
    return parsed;
  } catch {
    return loadLocalBanner();
  }
}

export async function saveSiteBannerForAdmin(
  banner: Omit<SiteBannerConfig, 'updatedAt'>
): Promise<SiteBannerConfig> {
  const clean = sanitizeBannerPayload(banner);
  const nowIso = new Date().toISOString();
  const resolved: SiteBannerConfig = { ...clean, updatedAt: nowIso };
  saveLocalBanner(resolved);

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return resolved;
  }

  const path = 'settings/banner';
  try {
    await setDoc(doc(db, 'settings', 'banner'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    return resolved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ---------- 1B. Admin Profile Identity API ---------- */

export async function fetchAdminProfile(): Promise<AdminProfileConfig> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return loadLocalAdminProfile();
  }
  try {
    const snap = await getDoc(doc(db, 'settings', 'adminProfile'));
    if (!snap.exists()) {
      return loadLocalAdminProfile();
    }
    const parsed = docToAdminProfile(snap.data());
    saveLocalAdminProfile(parsed);
    return parsed;
  } catch {
    return loadLocalAdminProfile();
  }
}

export function subscribeAdminProfile(
  onData: (profile: AdminProfileConfig) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    onData(loadLocalAdminProfile());
    return subscribeLocalEvent(EVENT_ADMIN_PROFILE, LS_ADMIN_PROFILE_KEY, () => {
      onData(loadLocalAdminProfile());
    });
  }

  return onSnapshot(
    doc(db, 'settings', 'adminProfile'),
    (snap) => {
      if (snap.exists()) {
        const parsed = docToAdminProfile(snap.data());
        saveLocalAdminProfile(parsed);
        onData(parsed);
      } else {
        onData(loadLocalAdminProfile());
      }
    },
    (err) => {
      onData(loadLocalAdminProfile());
      if (onError) onError(err);
    }
  );
}

export async function saveAdminProfileForAdmin(
  profile: Omit<AdminProfileConfig, 'updatedAt'>
): Promise<AdminProfileConfig> {
  const clean = sanitizeAdminProfilePayload(profile);
  const nowIso = new Date().toISOString();
  const resolved: AdminProfileConfig = { ...clean, updatedAt: nowIso };
  saveLocalAdminProfile(resolved);

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return resolved;
  }

  const path = 'settings/adminProfile';
  try {
    await setDoc(doc(db, 'settings', 'adminProfile'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    return resolved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ---------- 1C. Global Notices Board API ---------- */

export function subscribePublishedNotices(
  onData: (notices: NoticeItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    onData(loadLocalNotices().filter((n) => n.isPublished));
    return subscribeLocalEvent(EVENT_NOTICES, LS_NOTICES_KEY, () => {
      onData(loadLocalNotices().filter((n) => n.isPublished));
    });
  }

  const path = 'notices';
  const q = query(collection(db, path), where('isPublished', '==', true), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items = sortNoticesByRecent(snap.docs.map((d) => docToNotice(d.data(), d.id)));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped);
      }
    }
  );
}

export async function listAllNoticesForAdmin(): Promise<NoticeItem[]> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return loadLocalNotices();
  }
  const path = 'notices';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return sortNoticesByRecent(snap.docs.map((d) => docToNotice(d.data(), d.id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveNoticeForAdmin(
  notice: Omit<NoticeItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<NoticeItem> {
  const clean = sanitizeNoticePayload(notice);
  const nowIso = new Date().toISOString();

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    const current = loadLocalNotices();
    const saved: NoticeItem = {
      ...clean,
      createdAt: isNew
        ? nowIso
        : current.find((n) => n.id === clean.id)?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const next = isNew
      ? [saved, ...current]
      : current.map((n) => (n.id === clean.id ? saved : n));
    saveLocalNotices(next);
    return saved;
  }

  const path = `notices/${clean.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'notices', clean.id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ...clean, createdAt: nowIso, updatedAt: nowIso };
    }
    await updateDoc(doc(db, 'notices', clean.id), {
      title: clean.title,
      body: clean.body,
      imageUrl: clean.imageUrl,
      attachmentUrl: clean.attachmentUrl,
      priority: clean.priority,
      isPublished: clean.isPublished,
      authorName: clean.authorName,
      authorPhotoUrl: clean.authorPhotoUrl,
      updatedAt: serverTimestamp(),
    });
    return { ...clean, updatedAt: nowIso };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteNoticeForAdmin(noticeId: string): Promise<void> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    saveLocalNotices(loadLocalNotices().filter((n) => n.id !== noticeId));
    return;
  }
  const path = `notices/${noticeId}`;
  try {
    await deleteDoc(doc(db, 'notices', noticeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------- 2. Prompts Library API ---------- */

export async function listPublishedPrompts(): Promise<PromptItem[]> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return loadLocalPrompts().filter((p) => p.isPublished);
  }
  const path = 'prompts';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => docToPrompt(d.data(), d.id));
    return items.sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllPromptsForAdmin(): Promise<PromptItem[]> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return loadLocalPrompts();
  }
  const path = 'prompts';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToPrompt(d.data(), d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePromptForAdmin(
  prompt: Omit<PromptItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<PromptItem> {
  const clean = sanitizePromptPayload(prompt);
  const nowIso = new Date().toISOString();

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    const current = loadLocalPrompts();
    const saved: PromptItem = {
      ...clean,
      createdAt: isNew
        ? nowIso
        : current.find((p) => p.id === clean.id)?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const next = isNew
      ? [saved, ...current]
      : current.map((p) => (p.id === clean.id ? saved : p));
    saveLocalPrompts(next);
    return saved;
  }

  const path = `prompts/${clean.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'prompts', clean.id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ...clean, createdAt: nowIso, updatedAt: nowIso };
    }
    await updateDoc(doc(db, 'prompts', clean.id), {
      subject: clean.subject,
      title: clean.title,
      promptText: clean.promptText,
      previewImageUrl: clean.previewImageUrl,
      isPublished: clean.isPublished,
      updatedAt: serverTimestamp(),
    });
    return { ...clean, updatedAt: nowIso };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePromptForAdmin(promptId: string): Promise<void> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    saveLocalPrompts(loadLocalPrompts().filter((p) => p.id !== promptId));
    return;
  }
  const path = `prompts/${promptId}`;
  try {
    await deleteDoc(doc(db, 'prompts', promptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------- 3. Chat With Admin API ---------- */

export function subscribeUserChatThread(
  userId: string,
  onData: (thread: AdminChatThread | null) => void,
  onError: (err: unknown) => void
): () => void {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser || auth.currentUser.uid !== userId) {
    const emitLocal = () => {
      const existing = loadLocalThreads().find((t) => t.userId === userId) || null;
      onData(existing);
    };
    emitLocal();
    return subscribeLocalEvent(EVENT_CHAT, LS_CHAT_THREADS_KEY, emitLocal);
  }

  return onSnapshot(
    doc(db, 'chats', userId),
    (snap) => {
      onData(snap.exists() ? docToChatThread(snap.data(), snap.id) : null);
    },
    (err) => {
      onError(err);
    }
  );
}

export function subscribeUserChatMessages(
  userId: string,
  onData: (messages: AdminChatMessage[]) => void,
  onError: (err: unknown) => void
): () => void {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser || auth.currentUser.uid !== userId) {
    const emitLocal = () => onData(loadLocalMessages(userId));
    emitLocal();
    return subscribeLocalEvent(EVENT_CHAT, `${LS_CHAT_MESSAGES_PREFIX}${userId}`, emitLocal);
  }

  const path = `chats/${userId}/messages`;
  const q = query(collection(db, 'chats', userId, 'messages'), orderBy('createdAt', 'asc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => docToChatMessage(d.data(), d.id)));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function sendUserChatMessage(
  user: UserAccountProfile,
  rawText: string,
  existingThread: AdminChatThread | null
): Promise<AdminChatMessage> {
  const text = sanitizeChatMessageText(rawText);
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  const userName = (user.fullName || 'ইউজার').trim().slice(0, CHAT_SCHEMA_LIMITS.USER_NAME_MAX);
  const shopName = (user.shopName || userName).trim().slice(0, CHAT_SCHEMA_LIMITS.SHOP_NAME_MAX);
  const senderName = shopName.slice(0, CHAT_SCHEMA_LIMITS.SENDER_NAME_MAX);

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser || auth.currentUser.uid !== user.uid) {
    const newMsg: AdminChatMessage = {
      id: msgId,
      threadUserId: user.uid,
      senderId: user.uid,
      senderRole: 'user',
      senderName,
      text,
      createdAt: nowIso,
    };
    const nextMsgs = [...loadLocalMessages(user.uid), newMsg];
    saveLocalMessages(user.uid, nextMsgs);

    const threads = loadLocalThreads();
    const updatedThread: AdminChatThread = {
      userId: user.uid,
      userName,
      shopName,
      userEmail: user.email,
      userPhotoUrl: user.photoUrl,
      lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
      lastSenderRole: 'user',
      unreadByAdmin: (existingThread?.unreadByAdmin || 0) + 1,
      unreadByUser: 0,
      createdAt: existingThread?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const idx = threads.findIndex((t) => t.userId === user.uid);
    const nextThreads =
      idx !== -1 ? threads.map((t, i) => (i === idx ? updatedThread : t)) : [updatedThread, ...threads];
    saveLocalThreads(nextThreads);
    return newMsg;
  }

  const path = `chats/${user.uid}/messages/${msgId}`;
  try {
    const batch = writeBatch(db);
    const threadRef = doc(db, 'chats', user.uid);
    const msgRef = doc(db, 'chats', user.uid, 'messages', msgId);

    if (!existingThread) {
      batch.set(threadRef, {
        userId: user.uid,
        userName,
        shopName,
        userEmail: (user.email || '').slice(0, 150),
        userPhotoUrl: (user.photoUrl || '').slice(0, 65000),
        lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
        lastSenderRole: 'user',
        unreadByAdmin: 1,
        unreadByUser: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(threadRef, {
        userName,
        shopName,
        userPhotoUrl: (user.photoUrl || '').slice(0, 65000),
        lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
        lastSenderRole: 'user',
        unreadByAdmin: Math.min(9999, (existingThread.unreadByAdmin || 0) + 1),
        unreadByUser: 0,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(msgRef, {
      id: msgId,
      threadUserId: user.uid,
      senderId: user.uid,
      senderRole: 'user',
      senderName,
      text,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      id: msgId,
      threadUserId: user.uid,
      senderId: user.uid,
      senderRole: 'user',
      senderName,
      text,
      createdAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markChatReadByUser(userId: string): Promise<void> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser || auth.currentUser.uid !== userId) {
    const threads = loadLocalThreads().map((t) =>
      t.userId === userId ? { ...t, unreadByUser: 0 } : t
    );
    saveLocalThreads(threads);
    return;
  }
  try {
    await updateDoc(doc(db, 'chats', userId), {
      unreadByUser: 0,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore silent read receipt update failures
  }
}

export function subscribeAdminChatThreads(
  onData: (threads: AdminChatThread[]) => void,
  onError: (err: unknown) => void
): () => void {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    const emitLocal = () => onData(loadLocalThreads());
    emitLocal();
    return subscribeLocalEvent(EVENT_CHAT, LS_CHAT_THREADS_KEY, emitLocal);
  }

  const path = 'chats';
  const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(sortChatThreadsByRecent(snap.docs.map((d) => docToChatThread(d.data(), d.id))));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeAdminThreadMessages(
  userId: string,
  onData: (messages: AdminChatMessage[]) => void,
  onError: (err: unknown) => void
): () => void {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    const emitLocal = () => onData(loadLocalMessages(userId));
    emitLocal();
    return subscribeLocalEvent(EVENT_CHAT, `${LS_CHAT_MESSAGES_PREFIX}${userId}`, emitLocal);
  }

  const path = `chats/${userId}/messages`;
  const q = query(collection(db, 'chats', userId, 'messages'), orderBy('createdAt', 'asc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => docToChatMessage(d.data(), d.id)));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export interface DirectMessageTargetUser {
  uid: string;
  fullName?: string;
  shopName?: string;
  email?: string;
  photoUrl?: string;
}

/**
 * Allows Admin to send a direct message to ANY registered user — updating an existing thread
 * or atomically creating a brand-new /chats/{userId} thread + initial message.
 */
export async function sendAdminDirectMessage(
  targetUser: DirectMessageTargetUser,
  existingThread: AdminChatThread | null,
  adminUid: string,
  rawText: string,
  senderDisplayName?: string
): Promise<AdminChatMessage> {
  const text = sanitizeChatMessageText(rawText);
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  const senderName =
    (senderDisplayName || 'Hemal Online Service Admin')
      .trim()
      .slice(0, CHAT_SCHEMA_LIMITS.SENDER_NAME_MAX) || 'Admin';

  const userName = (targetUser.fullName || existingThread?.userName || 'ইউজার')
    .trim()
    .slice(0, CHAT_SCHEMA_LIMITS.USER_NAME_MAX);
  const shopName = (targetUser.shopName || existingThread?.shopName || userName)
    .trim()
    .slice(0, CHAT_SCHEMA_LIMITS.SHOP_NAME_MAX);
  const userEmail = (targetUser.email || existingThread?.userEmail || '').slice(0, 150);
  const userPhotoUrl = (targetUser.photoUrl || existingThread?.userPhotoUrl || '').slice(0, 65000);

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    const newMsg: AdminChatMessage = {
      id: msgId,
      threadUserId: targetUser.uid,
      senderId: adminUid || 'admin',
      senderRole: 'admin',
      senderName,
      text,
      createdAt: nowIso,
    };
    const nextMsgs = [...loadLocalMessages(targetUser.uid), newMsg];
    const threads = loadLocalThreads();
    const updatedThread: AdminChatThread = {
      userId: targetUser.uid,
      userName,
      shopName,
      userEmail,
      userPhotoUrl,
      lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
      lastSenderRole: 'admin',
      unreadByAdmin: 0,
      unreadByUser: (existingThread?.unreadByUser || 0) + 1,
      createdAt: existingThread?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const idx = threads.findIndex((t) => t.userId === targetUser.uid);
    const nextThreads =
      idx !== -1
        ? threads.map((t, i) => (i === idx ? updatedThread : t))
        : [updatedThread, ...threads];
    saveLocalThreads(nextThreads);
    saveLocalMessages(targetUser.uid, nextMsgs);
    return newMsg;
  }

  const path = `chats/${targetUser.uid}/messages/${msgId}`;
  try {
    const batch = writeBatch(db);
    const threadRef = doc(db, 'chats', targetUser.uid);
    const msgRef = doc(db, 'chats', targetUser.uid, 'messages', msgId);

    if (!existingThread) {
      batch.set(threadRef, {
        userId: targetUser.uid,
        userName,
        shopName,
        userEmail,
        userPhotoUrl,
        lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
        lastSenderRole: 'admin',
        unreadByAdmin: 0,
        unreadByUser: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(threadRef, {
        lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
        lastSenderRole: 'admin',
        unreadByAdmin: 0,
        unreadByUser: Math.min(9999, (existingThread.unreadByUser || 0) + 1),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(msgRef, {
      id: msgId,
      threadUserId: targetUser.uid,
      senderId: adminUid,
      senderRole: 'admin',
      senderName,
      text,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      id: msgId,
      threadUserId: targetUser.uid,
      senderId: adminUid,
      senderRole: 'admin',
      senderName,
      text,
      createdAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function sendAdminChatReply(
  thread: AdminChatThread,
  adminUid: string,
  rawText: string,
  senderDisplayName?: string
): Promise<AdminChatMessage> {
  return sendAdminDirectMessage(
    {
      uid: thread.userId,
      fullName: thread.userName,
      shopName: thread.shopName,
      email: thread.userEmail,
      photoUrl: thread.userPhotoUrl,
    },
    thread,
    adminUid,
    rawText,
    senderDisplayName
  );
}

export async function markChatReadByAdmin(userId: string): Promise<void> {
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    const threads = loadLocalThreads().map((t) =>
      t.userId === userId ? { ...t, unreadByAdmin: 0 } : t
    );
    saveLocalThreads(threads);
    return;
  }
  try {
    await updateDoc(doc(db, 'chats', userId), {
      unreadByAdmin: 0,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore silent read receipt error
  }
}
