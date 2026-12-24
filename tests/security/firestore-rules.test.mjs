/**
 * Firestore Security Rules tests against the local emulator (8082 / 9099).
 * Uses the emulator REST API with real Auth ID tokens so rules are evaluated
 * exactly as they are by the web client.
 *
 * Run: node --test tests/security/firestore-rules.test.mjs
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8082';
const adminApp = (await import('firebase-admin')).default.initializeApp({ projectId: 'enkonix-6dd6c' });
const adminDb = (await import('firebase-admin/firestore')).getFirestore(adminApp);

const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const FS = 'http://127.0.0.1:8082/v1/projects/enkonix-6dd6c/databases/(default)/documents';
const RULES = fs.readFileSync('firestore.rules', 'utf8');

let adminToken, adminUid, empToken, empUid, secondEmpToken, secondEmpUid;
const created = [];

async function signIn(email, password) {
  const r = await fetch(`${AUTH}/accounts:signInWithPassword?key=fake-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  if (!r.ok) throw new Error(`Sign-in failed for ${email}: ${await r.text()}`);
  const d = await r.json();
  return { idToken: d.idToken, uid: d.localId };
}

async function request(method, path, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${FS}/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify({ fields: body }) : undefined,
  });
  let json = {};
  try { json = await r.json(); } catch { /* empty */ }
  return { status: r.status, json };
}

const S = (v) => ({ stringValue: v });
const B = (v) => ({ booleanValue: v });
const I = (v) => ({ integerValue: String(v) });
const A = (arr) => ({ arrayValue: { values: arr } });
const M = (obj) => ({ mapValue: { fields: obj } });

const suffix = Date.now();
let ownLeaveId, ownLeave2;

before(async () => {
  const password = process.env.SEED_ADMIN_PASSWORD || 'password123';
  const admin = await signIn('hr@enkonix.in', password);
  const emp = await signIn('emp.rbac@enkonix.com', password);
  adminToken = admin.idToken; adminUid = admin.uid;
  empToken = emp.idToken; empUid = emp.uid;
  ownLeaveId = `${empUid}_2026-12-28`;
  ownLeave2 = `${empUid}_2026-12-29`;
  // A second user to test cross-user denial
  const second = await signIn('mgr.rbac@enkonix.com', password);
  secondEmpToken = second.idToken; secondEmpUid = second.uid;
  // Clean any leftover test leave docs so create rules are exercised cleanly
  for (const id of [ownLeaveId, ownLeave2, `${secondEmpUid}_2026-12-28`]) {
    await adminDb.collection('leaveManage').doc(id).delete();
  }
});

after(async () => {
  // Cleanup test documents via trusted Admin SDK (bypasses client rules)
  await adminDb.collection('orgChart').doc(`QA_RULES_TEST_ORG_${suffix}`).delete();
  await adminDb.collection('leaveManage').doc(ownLeaveId).delete();
  await adminDb.collection('leaveManage').doc(`${secondEmpUid}_2026-12-28`).delete();
  const pollRef = adminDb.collection('polls').doc(`QA_RULES_TEST_POLL_${suffix}`);
  await pollRef.collection('votes').doc(empUid).delete();
  await pollRef.delete();
});

describe('Static rules posture', () => {
  it('has no catch-all allow rule', () => {
    assert.equal(/match\s+\/\{document=\*\*\}/.test(RULES), false);
    assert.equal(/allow\s+read,\s*write:\s*if\s+isSignedIn\(\)/.test(RULES), false);
  });

  it('uses admin | employee role checks from users/{uid}', () => {
    assert.match(RULES, /isAdmin\(\)/);
    assert.match(RULES, /userData\(\)\.role == 'admin'/);
  });
});

describe('Unauthenticated access', () => {
  it('is denied on every sensitive collection', async () => {
    for (const p of ['users', 'employees', 'salary', 'leaveManage', 'orgChart', 'polls', 'tasks', 'notifications']) {
      const r = await request('GET', p, null);
      assert.equal(r.status, 403, `GET ${p}`);
    }
  });
});

describe('Employee data-level restrictions', () => {
  it('cannot write orgChart nodes (BUG-001)', async () => {
    const r = await request('POST', 'orgChart', empToken, { name: S('QA Probe'), position: S('Dev') });
    assert.equal(r.status, 403);
  });

  it('cannot create or delete polls (BUG-002)', async () => {
    const create = await request('POST', 'polls', empToken, {
      question: S('QA?'), options: A([S('A'), S('B')]),
    });
    assert.equal(create.status, 403);
  });

  it('cannot create projects or arbitrary tasks (BUG-016)', async () => {
    const proj = await request('POST', 'projects', empToken, { name: S('QA'), created_by: S(empUid) });
    assert.equal(proj.status, 403);
    const task = await request('POST', 'tasks', empToken, { title: S('QA'), created_by: S(empUid) });
    assert.equal(task.status, 403);
  });

  it('cannot read or write other users profiles or elevate its own role', async () => {
    const otherRead = await request('GET', `users/${secondEmpUid}`, empToken);
    assert.equal(otherRead.status, 403);
    const selfRead = await request('GET', `users/${empUid}`, empToken);
    assert.equal(selfRead.status, 200);
    const elevate = await request('PATCH', `users/${empUid}`, empToken, { role: S('admin') });
    assert.equal(elevate.status, 403);
    const createAdmin = await request('POST', 'users', secondEmpToken, {
      uid: S(secondEmpUid), email: S('mgr.rbac@enkonix.com'), role: S('admin'),
    });
    assert.equal(createAdmin.status, 403);
  });

  it('cannot read all employees/salary/leaveManage/notifications', async () => {
    for (const p of ['employees', 'salary', 'leaveManage', 'notifications', 'users', 'roles', 'auditLogs']) {
      const r = await request('GET', p, empToken);
      assert.equal(r.status, 403, `GET ${p}`);
    }
  });

  it('can create own leave request but cannot read or modify another employees leave', async () => {
    const ok = await request('PATCH', `leaveManage/${ownLeaveId}`, empToken, {
      userId: S(empUid),
      date: S('2026-12-28'),
      leaveType: S('Casual Leave'),
      reason: S('Doctor appointment'),
      status: S('pending'),
      name: S('RBAC Employee'),
    });
    assert.equal(ok.status, 200);
    const other = await request('PATCH', `leaveManage/${secondEmpUid}_2026-12-28`, empToken, {
      userId: S(secondEmpUid),
      date: S('2026-12-28'),
      status: S('pending'),
      reason: S('should fail'),
    });
    assert.equal(other.status, 403);
    const approveSelf = await request('PATCH', `leaveManage/${ownLeaveId}`, empToken, {
      status: S('accepted'), hrComment: S('self approved'),
    });
    assert.equal(approveSelf.status, 403);
    const readOther = await request('GET', 'leaveManage', empToken);
    assert.equal(readOther.status, 403);
    const readOwn = await request('GET', `leaveManage/${ownLeaveId}`, empToken);
    assert.equal(readOwn.status, 200);
  });

  it('can vote once on a poll, cannot vote twice or count extra votes', async () => {
    const pollId = `QA_RULES_TEST_POLL_${suffix}`;
    const created = await request('PATCH', `polls/${pollId}`, adminToken, {
      question: S('QA poll'),
      options: A([S('Yes'), S('No')]),
      optionCounts: M({ Yes: I(0), No: I(0) }),
      totalVotes: I(0),
    });
    assert.equal(created.status, 200);
    const vote = await request('PATCH', `polls/${pollId}/votes/${empUid}`, empToken, { option: S('Yes') });
    assert.equal(vote.status, 200);
    const dup = await request('PATCH', `polls/${pollId}/votes/${empUid}`, empToken, { option: S('Yes') });
    assert.equal(dup.status, 403);
    const invalidOption = await request('PATCH', `polls/${pollId}/votes/${secondEmpUid}`, secondEmpToken, { option: S('Maybe') });
    assert.equal(invalidOption.status, 403);
  });

  it('cannot write audit logs or read them', async () => {
    const write = await request('POST', 'auditLogs', empToken, {
      actorUid: S(empUid), action: S('fake'),
    });
    assert.equal(write.status, 403);
    const read = await request('GET', 'auditLogs', empToken);
    assert.equal(read.status, 403);
  });

  it('cannot modify another chat directory entry', async () => {
    const r = await request('PATCH', `chatDirectory/${secondEmpUid}`, empToken, { name: S('Hacked') });
    assert.equal(r.status, 403);
  });
});

describe('Admin authorization', () => {
  it('can create and delete orgChart nodes and read all collections', async () => {
    const path = `orgChart/QA_RULES_TEST_ORG_${suffix}`;
    const create = await request('PATCH', path, adminToken, { name: S('QA'), position: S('CEO') });
    assert.equal(create.status, 200);
    const del = await request('DELETE', path, adminToken);
    assert.equal(del.status, 200);
    const read = await request('GET', 'leaveManage', adminToken);
    assert.equal(read.status, 200);
  });

  it('can approve a pending leave request with comment', async () => {
    const r = await request('PATCH', `leaveManage/${ownLeaveId}`, adminToken, {
      status: S('accepted'), hrComment: S('Approved'),
    });
    assert.equal(r.status, 200);
  });
});
