import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, initializeFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { ADMIN_ROLE, EMPLOYEE_ROLE } from './rbac';

/**
 * Client configuration is environment-driven. The local defaults point at the
 * `enkonix-6dd6c` emulator project; see `.env.example` for deployment overrides.
 * No secrets or service-account credentials belong in frontend environment variables.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-enkonix-local-api-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'enkonix-6dd6c.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'enkonix-6dd6c',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'enkonix-6dd6c.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '405826936322',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:405826936322:web:44da022c7dded72408511b',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS !== 'false';

export const db =
  !isLocalhost && import.meta.env.DEV
    ? initializeFirestore(app, {
        host: window.location.host,
        ssl: window.location.protocol === 'https:',
        experimentalForceLongPolling: true,
      })
    : getFirestore(app);

if (useEmulators && isLocalhost) {
  const authPort = import.meta.env.VITE_AUTH_EMULATOR_PORT || '9099';
  const firestorePort = import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || '8082';
  connectAuthEmulator(auth, `http://localhost:${authPort}`, { disableWarnings: true });
  connectFirestoreEmulator(db, 'localhost', Number(firestorePort));
} else if (useEmulators && import.meta.env.DEV && hostname !== 'localhost') {
  connectAuthEmulator(auth, window.location.origin, { disableWarnings: true });
}

export const ROLES = {
  ADMIN: ADMIN_ROLE,
  EMPLOYEE: EMPLOYEE_ROLE,
} as const;

export const DEPARTMENTS = {
  ENGINEERING: 'Engineering',
  DESIGN: 'Design',
  PRODUCT: 'Product',
  MARKETING: 'Marketing',
  SALES: 'Sales',
  HR: 'Human Resources',
  OPERATIONS: 'Operations',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
export type Department = (typeof DEPARTMENTS)[keyof typeof DEPARTMENTS];
