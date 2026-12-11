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
  PromptItem,
  SiteBannerConfig,
  UserAccountProfile,
} from '../types';
import {
  CHAT_SCHEMA_LIMITS,
  createDefaultSiteBanner,
  sanitizeBannerPayload,
  sanitizeChatMessageText,
  sanitizePromptPayload,
  sortChatThreadsByRecent,
} from './communityLogic';

const LS_BANNER_KEY = 'hos_site_banner_v1';
const LS_PROMPTS_KEY = 'hos_prompts_v1';
const LS_CHAT_THREADS_KEY = 'hos_chat_threads_v1';
const LS_CHAT_MESSAGES_PREFIX = 'hos_chat_messages_v1_';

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
  } catch {
    // ignore
  }
}

/* ---------- 1. Website Banner API ---------- */

export async function fetchSiteBanner(): Promise<SiteBannerConfig> {
  if (!IS_FIREBASE_CONFIGURED) {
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

  if (!IS_FIREBASE_CONFIGURED) {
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
  if (!IS_FIREBASE_CONFIGURED) {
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

  if (!IS_FIREBASE_CONFIGURED) {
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
  if (!IS_FIREBASE_CONFIGURED) {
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
    const existing = loadLocalThreads().find((t) => t.userId === userId) || null;
    onData(existing);
    return () => {};
  }

  const path = `chats/${userId}`;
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
    onData(loadLocalMessages(userId));
    return () => {};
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
  if (!IS_FIREBASE_CONFIGURED) {
    onData(loadLocalThreads());
    return () => {};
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
  if (!IS_FIREBASE_CONFIGURED) {
    onData(loadLocalMessages(userId));
    return () => {};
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

export async function sendAdminChatReply(
  thread: AdminChatThread,
  adminUid: string,
  rawText: string
): Promise<AdminChatMessage> {
  const text = sanitizeChatMessageText(rawText);
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  const senderName = 'Hemal Online Service Admin';

  if (!IS_FIREBASE_CONFIGURED) {
    const newMsg: AdminChatMessage = {
      id: msgId,
      threadUserId: thread.userId,
      senderId: adminUid || 'admin',
      senderRole: 'admin',
      senderName,
      text,
      createdAt: nowIso,
    };
    saveLocalMessages(thread.userId, [...loadLocalMessages(thread.userId), newMsg]);
    const threads = loadLocalThreads().map((t) =>
      t.userId === thread.userId
        ? {
            ...t,
            lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
            lastSenderRole: 'admin' as const,
            unreadByAdmin: 0,
            unreadByUser: (t.unreadByUser || 0) + 1,
            updatedAt: nowIso,
          }
        : t
    );
    saveLocalThreads(threads);
    return newMsg;
  }

  const path = `chats/${thread.userId}/messages/${msgId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'chats', thread.userId), {
      lastMessage: text.slice(0, CHAT_SCHEMA_LIMITS.LAST_MESSAGE_MAX),
      lastSenderRole: 'admin',
      unreadByAdmin: 0,
      unreadByUser: Math.min(9999, (thread.unreadByUser || 0) + 1),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'chats', thread.userId, 'messages', msgId), {
      id: msgId,
      threadUserId: thread.userId,
      senderId: adminUid,
      senderRole: 'admin',
      senderName,
      text,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      id: msgId,
      threadUserId: thread.userId,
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

export async function markChatReadByAdmin(userId: string): Promise<void> {
  if (!IS_FIREBASE_CONFIGURED) {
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
