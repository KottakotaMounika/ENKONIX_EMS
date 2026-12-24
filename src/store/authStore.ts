import { create } from 'zustand';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { getPermissionsForRole, normalizeRole, CanonicalRole } from '../lib/rbac';

export interface UserData {
  uid: string;
  email: string | null;
  role: CanonicalRole;
  fullName: string;
  department?: string;
  status?: string;
  permissions: string[];
}

interface AuthState {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  setUser: (user: User | null) => void;
  setUserData: (userData: UserData | null) => void;
}

const INACTIVE = new Set(['inactive', 'deactivated', 'terminated']);

async function resolveUserData(user: User): Promise<UserData> {
  const email = user.email || '';
  const emailKey = email.toLowerCase();

  // Primary source: role document keyed by Auth UID (never trust client-supplied roles).
  const userSnap = await getDoc(doc(db, 'users', user.uid));
  if (userSnap.exists()) {
    const raw = userSnap.data();
    const role = normalizeRole(raw.role, email);
    const status = String(raw.status || 'active');
    return {
      uid: user.uid,
      email,
      role,
      fullName: raw.fullName || email.split('@')[0] || 'User',
      department: raw.department || '',
      status,
      permissions: getPermissionsForRole(role, email),
    };
  }

  // Legacy fallback: employee record keyed by UID or email, read-only doc lookups.
  let empData: Record<string, any> | null = null;
  const uidSnap = await getDoc(doc(db, 'employees', user.uid));
  if (uidSnap.exists()) empData = uidSnap.data();
  else if (email) {
    const emailSnap = await getDoc(doc(db, 'employees', email));
    if (emailSnap.exists()) empData = emailSnap.data();
  }

  if (empData) {
    const status = String(empData.status || 'Active');
    const role = normalizeRole(empData.role || 'employee', email);
    return {
      uid: user.uid,
      email,
      role,
      fullName: empData.name || 'Employee',
      department: empData.department || '',
      status: INACTIVE.has(status.toLowerCase()) ? 'inactive' : 'active',
      permissions: getPermissionsForRole(role, email),
    };
  }

  // New account with no profile yet: default to the least-privileged role.
  return {
    uid: user.uid,
    email,
    role: 'employee',
    fullName: emailKey.split('@')[0] || 'User',
    status: 'active',
    permissions: getPermissionsForRole('employee', email),
  };
}

async function recordLogin(user: User) {
  try {
    await setDoc(doc(db, 'loginLogs', `${user.uid}_${Date.now()}`), {
      userId: user.uid,
      email: user.email || '',
      timestamp: serverTimestamp(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    });
    await setDoc(doc(db, 'activeUsers', user.uid), {
      uid: user.uid,
      email: user.email || '',
      lastLoginAt: serverTimestamp(),
    }, { merge: true });
  } catch {
    // Telemetry must never block authentication.
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  userData: null,
  loading: true,
  signIn: async (email: string, password: string) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const userData = await resolveUserData(cred.user);
      if (INACTIVE.has(String(userData.status || '').toLowerCase())) {
        await firebaseSignOut(auth);
        throw new Error('This account has been deactivated. Contact your administrator.');
      }
      set({ user: cred.user, userData });
      await recordLogin(cred.user);
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  },
  signOut: async () => {
    try {
      await firebaseSignOut(auth);
      set({ user: null, userData: null });
    } catch (error: any) {
      console.error('Sign out error:', error);
      throw error;
    }
  },
  refreshUserData: async () => {
    const user = get().user;
    if (!user) return;
    const userData = await resolveUserData(user);
    set({ userData });
  },
  setUser: (user) => set({ user, loading: false }),
  setUserData: (userData) => set({ userData }),
}));

onAuthStateChanged(auth, async (user) => {
  const state = useAuthStore.getState();
  if (user) {
    try {
      const userData = await resolveUserData(user);
      if (INACTIVE.has(String(userData.status || '').toLowerCase())) {
        await firebaseSignOut(auth);
        state.setUserData(null);
      } else {
        state.setUserData(userData);
      }
    } catch {
      state.setUserData(null);
    }
  } else {
    state.setUserData(null);
  }
  state.setUser(user);
});
