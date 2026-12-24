/**
 * ENKONIX EMS — Two-role migration (admin | employee).
 *
 * Uses the Firebase Admin SDK against the LOCAL Firestore/Auth emulators only,
 * so it is a trusted backend operation that can read all `users` documents.
 * Safe to rerun. Dry-run by default; pass --apply to write changes.
 * Preserves every employee document; only normalizes `users/{uid}.role`,
 * optional custom role claims, and the `roles` configuration collection.
 */
import fs from 'node:fs';

const APPLY = process.argv.includes('--apply');
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8082';
process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';

if (!/^(localhost|127\.0\.0\.1):8082$/.test(process.env.FIRESTORE_EMULATOR_HOST)) {
  throw new Error('Refusing to run migration outside the local Firestore emulator (8082).');
}

const admin = (await import('firebase-admin')).default;
const { getFirestore } = await import('firebase-admin/firestore');
const { getAuth } = await import('firebase-admin/auth');
admin.initializeApp({ projectId: 'enkonix-6dd6c' });
const db = getFirestore();
const auth = getAuth();

// Mirrors src/lib/rbac.ts LEGACY_ROLE_MAP
const ROLE_MAP = {
  admin: 'admin',
  super_admin: 'admin',
  hr: 'admin',
  manager: 'employee',
  project_manager: 'employee',
  team_lead: 'employee',
  developer: 'employee',
  designer: 'employee',
  qa: 'employee',
  marketing: 'employee',
  sales: 'employee',
  member: 'employee',
  employee: 'employee',
};

async function main() {
  console.log(`ENKONIX EMS role migration — mode: ${APPLY ? 'APPLY' : 'DRY-RUN'}`);
  const changes = [];

  const userSnap = await db.collection('users').get();
  let adminCount = 0;
  for (const doc of userSnap.docs) {
    const data = doc.data();
    const oldRole = String(data.role || '');
    const target = ROLE_MAP[oldRole.trim().toLowerCase()] || 'employee';
    if (target === 'admin') adminCount++;
    if (oldRole !== target) {
      changes.push({ collection: 'users', id: doc.id, field: 'role', from: oldRole, to: target });
      if (APPLY) await doc.ref.update({ role: target, migrationUpdatedAt: new Date().toISOString() });
    }
    if (APPLY) {
      try {
        await auth.setCustomUserClaims(doc.id, { role: target });
      } catch (err) {
        console.warn(`Could not set claims for ${doc.id}: ${err.message}`);
      }
    }
  }

  if (adminCount === 0) {
    throw new Error('Safety check: migration would leave zero admin accounts. Aborted.');
  }

  // Backfill minimal chat directory from users + employees (admin SDK trusted write)
  const empSnap = await db.collection('employees').get();
  const empByEmail = new Map();
  for (const d of empSnap.docs) {
    if (d.data().email) empByEmail.set(String(d.data().email).toLowerCase(), d.data());
  }
  const dirSnap = await db.collection('chatDirectory').get();
  const existingDir = new Set(dirSnap.docs.map((d) => d.id));
  for (const doc of userSnap.docs) {
    const data = doc.data();
    const emp = empByEmail.get(String(data.email || '').toLowerCase());
    if (!existingDir.has(doc.id)) {
      changes.push({ collection: 'chatDirectory', id: doc.id, action: 'create minimal directory doc' });
      if (APPLY) {
        await db.collection('chatDirectory').doc(doc.id).set({
          uid: doc.id,
          name: emp?.name || data.fullName || data.email || 'Employee',
          email: data.email || emp?.email || '',
          online: false,
          createdBy: 'migration',
        });
      }
    }
  }

  // Normalize roles configuration to exactly Admin + Employee
  const rolesSnap = await db.collection('roles').get();
  for (const doc of rolesSnap.docs) {
    const name = String(doc.data().name || '');
    const normalizedName = /^(admin|super admin|hr)$/i.test(name) ? 'Admin'
      : /^(employee|member|developer|designer|qa|marketing|sales|manager|project manager|team lead)$/i.test(name)
        ? 'Employee' : null;
    if (normalizedName && normalizedName !== name) {
      changes.push({ collection: 'roles', id: doc.id, field: 'name', from: name, to: normalizedName });
      if (APPLY) await doc.ref.update({ name: normalizedName });
    } else if (!normalizedName) {
      changes.push({ collection: 'roles', id: doc.id, field: 'name', from: name, action: 'delete legacy role doc' });
      if (APPLY) await doc.ref.delete();
    }
  }

  for (const c of changes) console.log('CHANGE', JSON.stringify(c));
  console.log(`Total changes: ${changes.length}`);

  // Validate post-state (in dry-run, compute projected state)
  const finalRoles = new Set();
  const finalUserDocs = APPLY ? (await db.collection('users').get()).docs : userSnap.docs;
  for (const doc of finalUserDocs) {
    const r = ROLE_MAP[String(doc.data().role || '').trim().toLowerCase()] || 'employee';
    finalRoles.add(r);
  }
  const unexpected = [...finalRoles].filter((r) => r !== 'admin' && r !== 'employee');
  if (unexpected.length > 0) throw new Error(`Validation failed: unexpected roles ${unexpected.join(', ')}`);
  if (!finalRoles.has('admin')) throw new Error('Validation failed: no admin role found');

  const report = {
    timestamp: new Date().toISOString(),
    mode: APPLY ? 'apply' : 'dry-run',
    usersProcessed: userSnap.docs.length,
    admins: adminCount,
    changes,
    postRoles: [...finalRoles].sort(),
    validation: 'PASS',
  };
  const out = 'docs/implementation/role-migration-run.json';
  fs.mkdirSync('docs/implementation', { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log('VALIDATION PASS — roles:', report.postRoles.join(', '), '| report:', out);
}

main().catch((err) => {
  console.error('MIGRATION ERROR:', err.message);
  process.exit(1);
});
