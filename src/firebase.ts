import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, initializeFirestore } from 'firebase/firestore';

interface FirebaseAppletConfig {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

// Safely resolve local firebase-applet-config.json when present (AI Studio)
// without breaking external CI/Vercel builds if the file is excluded from Git.
const localConfigModules = import.meta.glob<
  { default?: FirebaseAppletConfig } & FirebaseAppletConfig
>('../firebase-applet-config.json', { eager: true });
const firstLocalModule = Object.values(localConfigModules)[0];
const localConfig: FirebaseAppletConfig = firstLocalModule?.default ?? firstLocalModule ?? {};

const rawProjectId = localConfig.projectId || import.meta.env.VITE_FIREBASE_PROJECT_ID || '';

const resolvedConfig = {
  apiKey: localConfig.apiKey || import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain:
    localConfig.authDomain ||
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    (rawProjectId ? `${rawProjectId}.firebaseapp.com` : ''),
  projectId: rawProjectId,
  storageBucket: localConfig.storageBucket || import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId:
    localConfig.messagingSenderId || import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: localConfig.appId || import.meta.env.VITE_FIREBASE_APP_ID || '',
  firestoreDatabaseId:
    localConfig.firestoreDatabaseId || import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)',
};

export const IS_FIREBASE_CONFIGURED = Boolean(
  resolvedConfig.apiKey && resolvedConfig.projectId && resolvedConfig.appId
);
export const FIREBASE_PROJECT_ID = resolvedConfig.projectId || 'direct-voltage-n5v9p';
export const ADMIN_OWNER_EMAIL = 'dark24dark24dark@gmail.com';

const app = initializeApp(
  IS_FIREBASE_CONFIGURED
    ? {
        apiKey: resolvedConfig.apiKey,
        authDomain: resolvedConfig.authDomain,
        projectId: resolvedConfig.projectId,
        storageBucket: resolvedConfig.storageBucket,
        messagingSenderId: resolvedConfig.messagingSenderId,
        appId: resolvedConfig.appId,
      }
    : {
        apiKey: 'unconfigured',
        authDomain: 'unconfigured.firebaseapp.com',
        projectId: 'unconfigured',
        appId: '1:000000000000:web:0000000000000000000000',
      }
);

export const db = (() => {
  const customDatabaseId =
    IS_FIREBASE_CONFIGURED && resolvedConfig.firestoreDatabaseId !== '(default)'
      ? resolvedConfig.firestoreDatabaseId
      : undefined;
  try {
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      customDatabaseId
    );
  } catch {
    return customDatabaseId ? getFirestore(app, customDatabaseId) : getFirestore(app);
  }
})();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!IS_FIREBASE_CONFIGURED) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
