# ENKONIX EMS – Role & Permission Audit (Live QA)

**Date:** 2026-12-24  
**Test accounts (from `scripts/seed-emulator.mjs`, credentials not reproduced here):** Super Admin (`hr@enkonix.in`), Manager (`mgr.rbac@enkonix.com`), Employee (`emp.rbac@enkonix.com`).  
**Method:** Real browser login per role, navigation enumeration, direct URL access checks, mobile-viewport UI check, and Firestore verification of unauthorized writes.

## 1. Role Configuration (Source)

`src/lib/rbac.ts` defines normalized roles (`super_admin`, `admin`, `hr`, `manager`, `employee`) with permission sets and a route→permission map. `src/App.tsx` wraps sensitive routes in `ProtectedRoute`; `src/components/Layout.tsx` filters navigation links by role.

## 2. Navigation & Direct URL Results

| Role | Logged in | Visible nav links | Direct URL enforcement |
|---|---:|---:|---|
| Super Admin (`hr@enkonix.in`) | PASS (`/`) | 23 links (all modules incl. `/users`, `/ManageEmployes`, `/SalaryForm`, `/GeneratePayslip`, `/OfficeIPConfig`, `/settings`, `/LeaveApprovalPage`, `/ai-dashboard`, `/Faqadmin` route exists) | Authorized routes load |
| Manager (`mgr.rbac@enkonix.com`) | PASS (`/`) | 15 links (Dashboard, Projects, Tasks, Org Chart, My Payslip, Attendance, Leave Approvals, Leave Request, Chat, Check Device, Chatbot, Complaints, Submit Complaint, Voting, AI Analytics) | `/SalaryForm`, `/GeneratePayslip`, `/ManageEmployes`, `/OfficeIPConfig`, `/settings`, `/users`, `/admin-setup`, `/Faqadmin` → redirected to `/` (PASS); `/LeaveApprovalPage` → allowed (PASS) |
| Employee (`emp.rbac@enkonix.com`) | PASS (`/`) | 12 links (Dashboard, Projects, Tasks, Org Chart, My Payslip, Attendance, Leave Request, Chat, Check Device, Chatbot, Submit Complaint, Voting) | `/SalaryForm`, `/GeneratePayslip`, `/ManageEmployes`, `/OfficeIPConfig`, `/settings`, `/users`, `/LeaveApprovalPage`, `/admin-setup`, `/WorkLocationAssignment`, `/ShiftAssign`, `/Faqadmin` → redirected to `/` (PASS) |

**Logout / session:** Clicking `Sign out` redirected to `/login` for all tested roles. Browser refresh on `/login` stayed on `/login`; refresh while authenticated preserved the session and rendered the role dashboard. **PASS**

## 3. Critical Data-Layer RBAC Failures

Route-level UI protection works, but **data-level authorization is broken**. `firestore.rules` ends with:

```
match /{document=**} { allow read, write: if isSignedIn(); }
```

This allows any authenticated user to read/write any Firestore document, bypassing the permission model. Verified with live browser interactions:

| Test | Expected | Actual | Status |
|---|---|---|---|
| Employee opens `/org-chart` and uses `Add Root` | Read-only; creation denied | Created `orgChart/vxKzcZqbLjZh5oxLo9dr` (`QA_TEST_ORG_NODE`) as Employee | **FAIL (Critical)** |
| Employee clicks `Delete` in `/org-chart` | Delete denied | Deleted existing root node `abc` and promoted child `def`; **restored immediately** to original structure (`abc` root/hr, `def` child) and QA node removed | **FAIL (Critical)** |
| Employee opens `/voting` on mobile viewport (390×844) and clicks floating `Create Voting` | No poll-creation form | Form opened (`Create Voting / Question / Options / Create Poll`) — submission not executed to avoid extra dummy data | **FAIL (High)** |
| Employee opens `/projects` and clicks `New Project` | Creation control hidden | Create Project form opened with all fields — submission not executed to avoid extra dummy data | **FAIL (High)** |
| Employee direct URL `/LeaveApprovalPage` | Redirect to `/` | Redirected to `/` | **PASS (route only)** |

## 4. Permission Matrix (Observed vs Intended)

| Capability | Super Admin | Manager | Employee | Observed data-layer reality |
|---|---|---|---|---|
| Dashboard | Yes | Yes | Yes | Reads broad Firestore collections |
| Employee Management CRUD | Yes (UI) | No (UI) | No (UI) | Any signed-in user can write via rules |
| User Management / Settings | Yes (UI) | No (UI) | No (UI) | Any signed-in user can write via rules |
| Salary Form / Payslip Generate | Yes (UI) | No (UI) | No (UI) | Any signed-in user can write via rules |
| Leave Approvals (approve/reject) | Yes | Yes | No (UI) | Any signed-in user can write `leaveManage` via rules |
| Leave Request (own) | Yes | Yes | Yes | `setDoc(leaveManage/{uid}_{date})` works; employee cannot self-approve via UI |
| Attendance (reporting) | Yes | Yes | Yes | Read-only for all roles; no check-in/out |
| Org Chart (view / edit) | Yes / Yes | Yes / Unintended | Yes / **Unintended (verified)** | Edit controls shown to all; no role check in page or rules |
| Voting (vote / create) | Yes / Yes | Yes / No (desktop) | Yes / **Unintended (mobile FAB)** | Create form exposed to all on mobile; rules allow writes |
| Projects (view / create) | Yes / Yes | Yes / Unverified | Yes / **Unintended (verified)** | `New Project` form exposed to Employee; rules allow writes |
| Complaints (submit / manage) | Yes / Yes | Yes / Yes | Yes / No (UI) | Rules allow any signed-in user to write `complaints` |
| Chat (send / clear history) | Yes / Yes | Yes / No | Yes / No | Clear history checks `isAdmin` client-side only |

## 5. Additional RBAC / Security Notes

- **Privileged email hardcode:** `hr@enkonix.in` is treated as super admin in `src/lib/rbac.ts`, `firestore.rules`, and multiple pages; not environment-configurable.
- **Role source trust:** `src/store/authStore.ts` resolves roles from `users` then `employees`; any signed-in user can write `users` under the catch-all rule, creating a privilege-escalation path.
- **Settings Access Control:** displayed blank role values and static-looking role dropdowns; role/department mutation was intentionally not exercised to avoid modifying existing roles. See `BUG-012`.
- **Unverified:** Direct REST write attempts (outside the UI) against restricted collections were **not** performed; the catch-all rule conclusion is based on source review plus confirmed UI-level unauthorized writes to `orgChart`.

## 6. Verdict

**UI route gating: PASS** for Super Admin, Manager, and Employee (hidden navigation and direct URL redirects work).  
**Role-based data security: FAIL (Critical)** — client-side RBAC cannot be relied upon; least-privilege Firestore rules and server-side authorization are required before production or multi-user rollout.
