# ENKONIX EMS — Firestore Security Report

**Date:** December 24, 2026  
**Rules File:** `D:\ENKONIX_EMS\firestore.rules` (467 lines)

## Critical Fix Applied
- **Removed** `match /{document=**} { allow read, write: if isSignedIn(); }` catch-all rule (`BUG-003`).
- Switched to **explicit default-deny** with 40+ collection-level rules.

## Key Security Controls
- **Active-user check:** `isActiveUser()` blocks deactivated/terminated accounts.
- **Role enforcement:** `isAdmin()` checks `users/{uid}.role == 'admin'` (no hardcoded email override).
- **Self-profile protection:** Employees may update only `fullName`, `department`, `phone`, `photoURL`, `updatedAt`, `lastLoginAt` — never `role`, `email`, `uid`, or `status`.
- **Sensitive data:** `salary`, `salaryDetails`, `payslips`, `applicants`, and `auditLogs` are strictly protected.
- **Attendance integrity:** `checkedInAt` and `checkedOutAt` must equal `request.time`; immutable owner/date fields.
- **Canonical leave collection:** Rules explicitly secure `leaveManage` (matching app source).
- **Audit trail:** `auditLogs` is append-only (`allow update, delete: if false`).

## Recommended Next Verification
- Run `node tests/security/firestore-rules.test.mjs` with the local Firebase Emulator (`auth:9099`, `firestore:8082`) to verify negative access tests for unauthenticated, Employee, and cross-employee requests.
