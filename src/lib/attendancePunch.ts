import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { calculateTotalSeconds, formatTime, getDayStatus } from '../utils/attendanceMath';

export interface PunchSession {
  login: string;
  logout: string | null;
  loginLocation?: { address: string };
  logoutLocation?: { address: string };
}

export interface PunchState {
  date: string;
  checkedIn: boolean;
  checkedOut: boolean;
  checkedInAt: any;
  checkedOutAt: any;
  sessions: PunchSession[];
  status: string;
  totalSeconds: number;
}

export function localDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function timeString(d = new Date()): string {
  return d.toLocaleTimeString('en-US', { hour12: true });
}

export async function getTodayPunch(uid: string): Promise<PunchState> {
  const date = localDateKey();
  const snap = await getDoc(doc(db, 'attendance', `${uid}_${date}`));
  const data = snap.exists() ? snap.data() : null;
  const sessions: PunchSession[] = Array.isArray(data?.sessions) ? data.sessions : [];
  const totalSeconds = Number(data?.totalSeconds || 0);
  return {
    date,
    checkedIn: Boolean(data?.checkedInAt),
    checkedOut: Boolean(data?.checkedOutAt),
    checkedInAt: data?.checkedInAt || null,
    checkedOutAt: data?.checkedOutAt || null,
    sessions,
    status: data?.status || 'Not Punched In',
    totalSeconds,
  };
}

/** Check in for today. Creates attendance/{uid}_{date} compliant with firestore.rules. */
export async function checkIn(uid: string, userEmail: string, location = 'Web'): Promise<PunchState> {
  const date = localDateKey();
  const ref = doc(db, 'attendance', `${uid}_${date}`);
  const existing = await getDoc(ref);
  if (existing.exists() && existing.data().checkedInAt && !existing.data().checkedOutAt) {
    throw new Error('You are already checked in today.');
  }
  const session: PunchSession = {
    login: timeString(),
    logout: null,
    loginLocation: { address: location },
  };
  // Rules require a fresh check-in document with serverTimestamp() === request.time.
  await setDoc(ref, {
    userId: uid,
    userEmail,
    date,
    checkedInAt: serverTimestamp(),
    checkedOutAt: null,
    sessions: [session],
    status: 'Punched In',
    totalSeconds: 0,
    totalHours: '0h 0m 0s',
    location,
    updatedAt: serverTimestamp(),
  });
  return getTodayPunch(uid);
}

/** Check out for today. Updates only fields permitted for self-owned attendance docs. */
export async function checkOut(uid: string, location = 'Web'): Promise<PunchState> {
  const date = localDateKey();
  const ref = doc(db, 'attendance', `${uid}_${date}`);
  const snap = await getDoc(ref);
  if (!snap.exists() || !snap.data().checkedInAt || snap.data().checkedOutAt) {
    throw new Error('No active check-in found for today.');
  }
  const sessions: PunchSession[] = Array.isArray(snap.data().sessions) ? [...snap.data().sessions] : [];
  const last = sessions[sessions.length - 1];
  if (last && !last.logout) {
    last.logout = timeString();
    last.logoutLocation = { address: location };
  }
  const totalSeconds = calculateTotalSeconds(sessions as { login: string; logout: string }[]);
  const status = getDayStatus(totalSeconds);
  // Rule checks checkedOutAt == request.time and restricts changed keys.
  await updateDoc(ref, {
    checkedOutAt: serverTimestamp(),
    sessions,
    totalSeconds,
    status,
    updatedAt: serverTimestamp(),
  });
  return { ...(await getTodayPunch(uid)), totalSeconds };
}

export const describeDuration = formatTime;
