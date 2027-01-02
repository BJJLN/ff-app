import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, OAuthProvider, getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createFirestoreInstance() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        ignoreUndefinedProperties: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    try {
      return initializeFirestore(
        app,
        {
          experimentalAutoDetectLongPolling: true,
          ignoreUndefinedProperties: true,
          localCache: memoryLocalCache(),
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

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

let lastQuotaEventAt = 0;

export function isQuotaExceededError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code || '').toLowerCase();
    if (code === 'resource-exhausted' || code.includes('resource-exhausted')) {
      return true;
    }
  }
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes('quota exceeded') ||
    msg.includes('resource-exhausted') ||
    msg.includes('resource_exhausted') ||
    msg.includes('free daily')
  );
}

export function notifyQuotaExceeded(): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastQuotaEventAt < 5000) return;
  lastQuotaEventAt = now;
  window.dispatchEvent(new CustomEvent('fff:firestore-quota-exceeded'));
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  if (isQuotaExceededError(error)) {
    notifyQuotaExceeded();
  }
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

/**
 * Safe listener error handler: handles Firestore quota exhaustion gracefully
 * (notifies the UI banner without crashing the React tree).
 * Returns true if the error was a quota error and was handled cleanly.
 */
export function handleListenerErrorGracefully(
  error: unknown,
  operationType: OperationType,
  path: string | null
): boolean {
  if (isQuotaExceededError(error)) {
    notifyQuotaExceeded();
    console.warn(`Firestore quota exceeded on ${operationType} ${path ?? ''}`.trim());
    return true;
  }
  handleFirestoreError(error, operationType, path);
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (firstErr) {
    if (isQuotaExceededError(firstErr)) {
      notifyQuotaExceeded();
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    await new Promise<void>((resolve) => window.setTimeout(resolve, 2200));
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (isQuotaExceededError(error)) {
        notifyQuotaExceeded();
        return;
      }
      if (
        error instanceof Error &&
        error.message.includes('the client is offline') &&
        (typeof navigator === 'undefined' || navigator.onLine !== false)
      ) {
        console.warn('Firestore backend unreachable on startup check.', firstErr);
      }
    }
  }
}

void testConnection();
