import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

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
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export interface FirestoreWhitelistClient {
  id: string;
  fullName: string;
  email: string;
  company: string;
  role: string;
  useCase: string;
  serverSetup: string;
  aiAgents: string[];
  notes: string;
  status: 'pending' | 'approved' | 'waitlisted' | 'archived';
  adminNotes: string;
  source: 'landing_inline' | 'modal_dialog' | 'admin_manual';
  submittedAt: string;
  updatedAt: string;
}

function toIsoDate(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function signInAdminWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutAdminFirebase() {
  return signOut(auth);
}

export async function createWhitelistRequestInFirestore(input: {
  id: string;
  fullName: string;
  email: string;
  company: string;
  role: string;
  useCase: string;
  serverSetup: string;
  aiAgents: string[];
  notes: string;
  source: 'landing_inline' | 'modal_dialog';
}): Promise<void> {
  const path = `whitelist_requests/${input.id}`;
  try {
    await setDoc(doc(db, 'whitelist_requests', input.id), {
      fullName: input.fullName.trim().slice(0, 120),
      email: input.email.trim().toLowerCase().slice(0, 180),
      company: input.company.trim().slice(0, 140),
      role: input.role,
      useCase: input.useCase,
      serverSetup: input.serverSetup,
      aiAgents: input.aiAgents.slice(0, 5),
      notes: input.notes.trim().slice(0, 2000),
      status: 'pending',
      adminNotes: '',
      source: input.source,
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listWhitelistClientsFromFirestore(
  maxRows = 100
): Promise<FirestoreWhitelistClient[]> {
  const path = 'whitelist_requests';
  try {
    const q = query(
      collection(db, path),
      orderBy('submittedAt', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fullName: String(data.fullName ?? ''),
        email: String(data.email ?? ''),
        company: String(data.company ?? ''),
        role: String(data.role ?? ''),
        useCase: String(data.useCase ?? ''),
        serverSetup: String(data.serverSetup ?? ''),
        aiAgents: Array.isArray(data.aiAgents) ? data.aiAgents.map(String) : [],
        notes: String(data.notes ?? ''),
        status: (data.status ?? 'pending') as FirestoreWhitelistClient['status'],
        adminNotes: String(data.adminNotes ?? ''),
        source: (data.source ?? 'landing_inline') as FirestoreWhitelistClient['source'],
        submittedAt: toIsoDate(data.submittedAt),
        updatedAt: toIsoDate(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateWhitelistClientInFirestore(
  id: string,
  patch: { status?: FirestoreWhitelistClient['status']; adminNotes?: string }
): Promise<void> {
  const path = `whitelist_requests/${id}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.adminNotes !== undefined) payload.adminNotes = patch.adminNotes.slice(0, 2000);
    await updateDoc(doc(db, 'whitelist_requests', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWhitelistClientInFirestore(id: string): Promise<void> {
  const path = `whitelist_requests/${id}`;
  try {
    await deleteDoc(doc(db, 'whitelist_requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
