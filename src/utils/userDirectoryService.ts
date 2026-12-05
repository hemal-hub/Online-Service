import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_OWNER_EMAIL,
  auth,
  db,
  FIREBASE_PROJECT_ID,
  googleProvider,
  handleFirestoreError,
  IS_FIREBASE_CONFIGURED,
  OperationType,
} from '../firebase';
import { UserAccountProfile, UserAccountStatus } from '../types';
import { sanitizeUserProfilePayload } from './userAuthLogic';

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

function docToUserProfile(data: Record<string, unknown>, id: string): UserAccountProfile {
  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    shopName: typeof data.shopName === 'string' ? data.shopName : '',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    mobile: typeof data.mobile === 'string' ? data.mobile : '',
    address: typeof data.address === 'string' ? data.address : '',
    email: typeof data.email === 'string' ? data.email : '',
    role: 'user',
    status:
      data.status === 'suspended' || data.status === 'pending'
        ? (data.status as UserAccountStatus)
        : 'active',
    voucherCount: typeof data.voucherCount === 'number' ? data.voucherCount : 0,
    cvCount: typeof data.cvCount === 'number' ? data.cvCount : 0,
    adminNote: typeof data.adminNote === 'string' ? data.adminNote : '',
    createdAt: formatTimestamp(data.createdAt),
    updatedAt: formatTimestamp(data.updatedAt),
    authSource: 'firebase',
  };
}

export function getFirebaseAuthProvidersConsoleUrl(): string {
  return `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`;
}

/**
 * Checks whether the signed-in Firebase user is an authorized Hemal Online Service Admin.
 */
export async function checkIsFirebaseAdmin(fbUser: FirebaseUser | null): Promise<boolean> {
  if (!fbUser) return false;
  if (
    fbUser.email?.toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase() &&
    fbUser.emailVerified
  ) {
    return true;
  }
  const path = `admins/${fbUser.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', fbUser.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchUserProfile(uid: string): Promise<UserAccountProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return docToUserProfile(snap.data(), snap.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfileInFirestore(
  profile: Omit<UserAccountProfile, 'createdAt' | 'updatedAt' | 'authSource'>
): Promise<UserAccountProfile> {
  const clean = sanitizeUserProfilePayload(profile);
  const path = `users/${clean.uid}`;
  try {
    await setDoc(doc(db, 'users', clean.uid), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const nowIso = new Date().toISOString();
    return {
      ...clean,
      createdAt: nowIso,
      updatedAt: nowIso,
      authSource: 'firebase',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOwnUserProfileInFirestore(
  uid: string,
  updates: Partial<
    Pick<
      UserAccountProfile,
      'fullName' | 'shopName' | 'photoUrl' | 'mobile' | 'address' | 'voucherCount' | 'cvCount'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin: Lists up to 100 registered users from Firestore.
 */
export async function listAllUsersForAdmin(): Promise<UserAccountProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToUserProfile(d.data(), d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Admin: Updates any user's details, status (active/suspended/pending), or adminNote.
 */
export async function adminUpdateUserInFirestore(
  uid: string,
  updates: Partial<
    Pick<
      UserAccountProfile,
      | 'fullName'
      | 'shopName'
      | 'photoUrl'
      | 'mobile'
      | 'address'
      | 'email'
      | 'status'
      | 'voucherCount'
      | 'cvCount'
      | 'adminNote'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin: Permanently deletes a user record from Firestore.
 */
export async function adminDeleteUserFromFirestore(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------- Firebase Auth Actions ---------- */

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function registerWithEmailAndPassword(
  email: string,
  password: string
): Promise<{ user: FirebaseUser; verificationSent: boolean }> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  let verificationSent = false;
  try {
    await sendEmailVerification(cred.user);
    verificationSent = true;
  } catch {
    verificationSent = false;
  }
  return { user: cred.user, verificationSent };
}

export async function signInWithEmailAndPasswordAuth(
  email: string,
  password: string
): Promise<FirebaseUser> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signOutFirebaseAuth(): Promise<void> {
  await signOut(auth);
}

export function mapFirebaseAuthError(error: unknown): {
  message: string;
  needsEmailProviderEnable?: boolean;
} {
  if (!IS_FIREBASE_CONFIGURED) {
    return {
      message:
        'Vercel-এ Firebase Environment Variables (VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID, VITE_FIREBASE_DATABASE_ID) এখনো যুক্ত করা হয়নি। Vercel Project Settings → Environment Variables-এ এগুলো সেট করে রি-ডিপ্লয় করুন।',
    };
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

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
      error instanceof Error
        ? error.message
        : 'লগইন বা রেজিস্ট্রেশনে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
  };
}
