import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { ChatMessage } from '../types';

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

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const MAX_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 254;
const MAX_TEXT_LENGTH = 8000;
const MAX_TIME_LABEL_LENGTH = 40;

function assertValidId(id: string): string {
  const cleaned = id.trim();
  if (!cleaned || cleaned.length > 128 || !VALID_ID_PATTERN.test(cleaned)) {
    throw new Error('유효하지 않은 식별자 형식입니다.');
  }
  return cleaned;
}

function clampString(val: string, maxLen: number, fallback: string): string {
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function resolveProvider(user: User): 'google' | 'password' {
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google' : 'password';
}

// Serialize profile syncs per UID so concurrent auth callbacks never race setDoc -> allow update
const profileSyncQueue = new Map<string, Promise<void>>();

export function ensureUserProfile(user: User, overrideName?: string): Promise<void> {
  if (!user.emailVerified) return Promise.resolve();

  const uid = assertValidId(user.uid);
  const previous = profileSyncQueue.get(uid) || Promise.resolve();

  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const path = `users/${uid}`;
      const ref = doc(db, 'users', uid);

      const safeName = clampString(
        overrideName || user.displayName || user.email?.split('@')[0] || '학습자',
        MAX_NAME_LENGTH,
        '학습자'
      );
      const safeEmail = clampString(
        user.email || `${uid}@catbot.kr`,
        MAX_EMAIL_LENGTH,
        `${uid}@catbot.kr`
      );

      let snap;
      try {
        snap = await getDoc(ref);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }

      if (!snap.exists()) {
        try {
          await setDoc(ref, {
            uid,
            name: safeName,
            email: safeEmail,
            provider: resolveProvider(user),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        const existingData = snap.data();
        if (existingData.name !== safeName || existingData.email !== safeEmail) {
          try {
            await updateDoc(ref, {
              name: safeName,
              email: safeEmail,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, path);
          }
        }
      }
    });

  profileSyncQueue.set(uid, next);
  next.finally(() => {
    if (profileSyncQueue.get(uid) === next) {
      profileSyncQueue.delete(uid);
    }
  });

  return next;
}

export function updateUserProfileDoc(
  uidInput: string,
  nameInput: string,
  emailInput: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return Promise.resolve();

  const uid = assertValidId(uidInput);
  const previous = profileSyncQueue.get(uid) || Promise.resolve();

  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const path = `users/${uid}`;
      const ref = doc(db, 'users', uid);

      const safeName = clampString(nameInput, MAX_NAME_LENGTH, '학습자');
      const safeEmail = clampString(emailInput, MAX_EMAIL_LENGTH, `${uid}@catbot.kr`);

      let snap;
      try {
        snap = await getDoc(ref);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }

      if (!snap.exists()) {
        try {
          await setDoc(ref, {
            uid,
            name: safeName,
            email: safeEmail,
            provider: resolveProvider(currentUser),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        try {
          await updateDoc(ref, {
            name: safeName,
            email: safeEmail,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    });

  profileSyncQueue.set(uid, next);
  next.finally(() => {
    if (profileSyncQueue.get(uid) === next) {
      profileSyncQueue.delete(uid);
    }
  });

  return next;
}

export async function loadUserMessages(uidInput: string): Promise<ChatMessage[]> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return [];

  const uid = assertValidId(uidInput);
  const path = `users/${uid}/messages`;
  try {
    const q = query(
      collection(db, path),
      where('uid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const docsWithOrder = snap.docs.map((d) => {
      const data = d.data();
      return {
        orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : 0,
        message: {
          id: d.id,
          sender: (data.sender === 'user' ? 'user' : 'bot') as 'user' | 'bot',
          text: String(data.text || ''),
          time: String(data.timeLabel || ''),
        },
      };
    });
    docsWithOrder.sort((a, b) => a.orderIndex - b.orderIndex);
    return docsWithOrder.map((item) => item.message);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserChatMessage(
  uidInput: string,
  msg: ChatMessage,
  orderIndex: number
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  const uid = assertValidId(uidInput);
  const messageId = assertValidId(msg.id);
  const path = `users/${uid}/messages/${messageId}`;

  await ensureUserProfile(currentUser);
  try {
    await setDoc(doc(db, 'users', uid, 'messages', messageId), {
      uid,
      sender: msg.sender === 'user' ? 'user' : 'bot',
      text: clampString(msg.text, MAX_TEXT_LENGTH, '...'),
      timeLabel: clampString(msg.time, MAX_TIME_LABEL_LENGTH, '방금 전'),
      orderIndex,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearUserChatMessages(uidInput: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  const uid = assertValidId(uidInput);
  const path = `users/${uid}/messages`;

  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteUserFirestoreData(uidInput: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  const uid = assertValidId(uidInput);
  await clearUserChatMessages(uid);

  const profilePath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, profilePath);
  }
}
