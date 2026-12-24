import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  deleteUser,
  connectAuthEmulator,
} from 'firebase/auth';
import {
  collection,
  doc,
  query,
  where,
  getDocs,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { EMPLOYEE_ROLE } from './rbac';

export interface NewEmployeeInput {
  name: string;
  email: string;
  employeeId: string;
  phone?: string;
  gender?: string;
  dob?: string;
  photo?: string;
  title?: string;
  department?: string;
  type?: string;
  joiningDate?: string;
  manager?: string; // reporting-to name (legacy field name preserved in data model)
  location?: string;
  status?: string;
}

export interface EmployeeCreationResult {
  uid: string;
  activationStatus: 'password_setup_requested' | 'email_not_configured';
  activationMessage: string;
}

function secureRandomPassword(): string {
  // Used only to create the account; never logged, displayed, or persisted.
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function getSecondaryAuth() {
  const app = getApps().find((a) => a.name === 'EmployeeProvisioning')
    || initializeApp(auth.app.options, 'EmployeeProvisioning');
  const secondary = getAuth(app);
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    try {
      connectAuthEmulator(secondary, `http://localhost:${import.meta.env.VITE_AUTH_EMULATOR_PORT || '9099'}`, {
        disableWarnings: true,
      });
    } catch {
      // Already connected.
    }
  }
  return secondary;
}

export async function findExistingEmployeeEmail(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const [usersSnap, empSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), where('email', '==', normalized))),
    getDocs(query(collection(db, 'employees'), where('email', '==', normalized))),
  ]);
  return !usersSnap.empty || !empSnap.empty;
}

/**
 * Provisions an employee consistently:
 * 1. Firebase Auth account with an ephemeral random password (never exposed).
 * 2. `employees/{uid}`, `users/{uid}` (role=employee), `onboarding/{uid}` in one batch.
 * 3. Password-setup email via Firebase Auth; honest delivery status returned.
 * On any Firestore failure, the newly created Auth account is deleted (rollback).
 */
export async function createEmployeeAccount(
  input: NewEmployeeInput,
  actorUid: string
): Promise<EmployeeCreationResult> {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim() || !input.employeeId.trim() || !email) {
    throw new Error('Full name, employee ID, and email are required.');
  }
  if (await findExistingEmployeeEmail(email)) {
    throw new Error('An account with this email already exists.');
  }

  const secondaryAuth = getSecondaryAuth();
  const cred = await createUserWithEmailAndPassword(
    secondaryAuth,
    email,
    secureRandomPassword()
  );
  const uid = cred.user.uid;

  let activationStatus: EmployeeCreationResult['activationStatus'] = 'password_setup_requested';
  let activationMessage =
    'Password setup email requested. Delivery requires a configured email provider (the local emulator does not send email).';

  try {
    try {
      await sendPasswordResetEmail(secondaryAuth, email);
    } catch {
      activationStatus = 'email_not_configured';
      activationMessage =
        'Employee account created, but password setup email could not be sent. Configure an email provider or have an administrator use the Firebase Auth console.';
    }
    await secondaryAuth.signOut();

    const employeeDoc = {
      id: uid,
      employeeId: input.employeeId.trim(),
      name: input.name.trim(),
      email,
      phone: input.phone || '',
      gender: input.gender || '',
      dob: input.dob || '',
      photo: input.photo || '',
      title: input.title || '',
      department: input.department || '',
      type: input.type || 'Full-time',
      joiningDate: input.joiningDate || new Date().toISOString().slice(0, 10),
      manager: input.manager || '',
      location: input.location || '',
      status: 'Active',
      activationStatus,
      createdAt: serverTimestamp(),
      createdBy: actorUid,
    };
    const batch = writeBatch(db);
    batch.set(doc(db, 'employees', uid), employeeDoc);
    batch.set(doc(db, 'users', uid), {
      uid,
      email,
      role: EMPLOYEE_ROLE,
      fullName: input.name.trim(),
      department: input.department || '',
      status: 'active',
      activationStatus,
      createdAt: serverTimestamp(),
      createdBy: actorUid,
    });
    batch.set(doc(db, 'chatDirectory', uid), {
      uid,
      name: input.name.trim(),
      email,
      online: false,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'onboarding', uid), {
      employeeId: uid,
      name: input.name.trim(),
      email,
      joiningDate: employeeDoc.joiningDate,
      department: input.department || '',
      designation: input.title || '',
      documents: [],
      checklist: [
        { label: 'Identity verification', done: false },
        { label: 'Offer letter signed', done: false },
        { label: 'IT account & device issued', done: false },
        { label: 'Policy acknowledgement', done: false },
      ],
      status: 'in_progress',
      createdAt: serverTimestamp(),
      createdBy: actorUid,
    });
    batch.set(doc(collection(db, 'auditLogs')), {
      actorUid,
      action: 'employee.create',
      targetUid: uid,
      targetEmail: email,
      timestamp: serverTimestamp(),
    });
    await batch.commit();
    return { uid, activationStatus, activationMessage };
  } catch (error) {
    // Roll back Auth account to avoid orphaned/inconsistent records.
    try {
      await deleteUser(cred.user);
    } catch (rollbackError) {
      console.error('Auth rollback failed:', rollbackError);
    }
    throw error;
  }
}
