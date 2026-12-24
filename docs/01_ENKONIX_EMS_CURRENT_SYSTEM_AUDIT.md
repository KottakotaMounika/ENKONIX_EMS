# 01 - ENKONIX EMS Current System Audit

**Audit date:** 2026-12-24  
**Workspace audited:** `D:\ENKONIX_EMS` (React + Vite + TypeScript + Firebase/Firestore SPA)  
**Audit method:** Source inspection of routes, RBAC, auth, Firestore usage, rules, key modules, AI components, and existing test/report artifacts. No application code/config/database/functionality was changed during this audit.  
**Evidence baseline:** `npm run test:unit` (11/11 pass) and Playwright RBAC e2e (18/18 pass) were previously executed in this workspace after local emulator setup (see `EMS_Bug_Fix_Report.pdf`). Live module-by-module UI re-verification was **not fully repeated** in this audit pass; statuses below are evidence-based from code/tests and marked where runtime confirmation is still needed.

## 1. Project Overview

| Area | Evidence | Assessment |
|---|---|---|
| App type | `src/main.tsx`, `package.json` | Single-page web app (React 18, React Router 6, Vite 5, TypeScript). No separate backend service in repo. |
| Data/auth platform | `src/lib/firebase.ts`, `package.json` (firebase) | Firebase Auth + Firestore client SDK; Firebase Analytics initialized. Firebase Storage rules/file not present. |
| State/data fetching | `src/main.tsx`, `package.json` | Zustand (`authStore`, `themeStore`) + React Query provider present; many pages use Firestore directly. |
| Hosting/config | `vercel.json`, `firebase.json`, `.firebaserc` | Vercel rewrite present; Firebase emulator config present (Auth 9099, Firestore 8082, UI 4000). `.firebaserc` default project `demo-ems`. |
| Environments | `src/lib/firebase.ts` | Firebase web config is hardcoded in source (no `.env`/`.env.example`). Localhost/dev-tunnel emulator switching exists. **Risk:** config/secrets management and environment separation are weak. |

## 2. Architecture / Stack

- **Frontend:** React + TypeScript + Tailwind + Lucide icons + Recharts/Chart.js + FullCalendar/react-calendar + jsPDF/xlsx utilities.
- **Auth:** Firebase email/password (`signInWithEmailAndPassword`), `onAuthStateChanged` session resolution in `src/store/authStore.ts`.
- **Authorization:** Client-side RBAC in `src/lib/rbac.ts` (`normalizeRole`, `getPermissionsForRole`, `canAccessRoute`) enforced by `ProtectedRoute` in `src/App.tsx` and nav filtering in `src/components/Layout.tsx`.
- **Data model (observed collections):** `users`, `employees`, `attendance`, `attendanceSummary`, `leaveManage`/`leaveRequests` (mixed naming in code/rules), `salary`, `salaryDetails`, `shiftAssignments`, `geoAssignments`, `officeNetwork`, `faq`, `orgChart`, `polls` (+ `votes` subcollection), `complaints`, `bugReports`, `notifications`, `projects`, `tasks`, `activity_logs`, `globalChats/privateChats/groupChats*`, `groupChatsMeta`, `device login entries` (collectionGroup `entries`).
- **Backend/business logic:** Mostly client-side. No Cloud Functions/workflows found. Payroll/attendance summaries/AI insights are computed in browser.

## 3. Module Inventory (Route / Component / Actual Behavior)

| Module | Route(s) / Key files | Actual behavior (code evidence) | Status |
|---|---|---|---|
| Login/Auth | `/login`, `Login.tsx`, `authStore.ts` | Email/password login; password reset email; role resolved from `users` then `employees` then fallback. | **Working (code + prior e2e)** |
| Dashboard | `/`, `Dashboard.tsx` | Large dashboard with attendance/calendar/widgets, Firestore reads/writes; includes local holiday data and AI-like widgets. | **Partial / Complex** (very large, mixed concerns; runtime not fully re-audited) |
| User Management | `/users`, `UserManagement.tsx` | Lists `employees` collection; add/edit redirects to Manage Employees; delete removes `employees` doc only. | **Partial** |
| Employee Management | `/ManageEmployes`, `/ManageEmployees`, `ManageEmployes.tsx` | Employee CRUD in Firestore; uses secondary Firebase app for auth-user creation; generates temp password. | **Partial** (no full onboarding workflow; client-side admin ops) |
| Org Chart | `/org-chart`, `OrgChart.tsx` | Firestore-backed org nodes, add/edit/delete/reparent; visual tree. | **Working (UI/CRUD code)** |
| Work Location / Geo Assignment | `/WorkLocationAssignment` | Assigns lat/lng/radius/address/WFH by date range into `geoAssignments/{emp}/dates/*`; uses browser geolocation + Nominatim reverse geocode. | **Partial** |
| Shift Assignment | `/ShiftAssign` | Assigns shifts by date range to `shiftAssignments/{emp}/dates/*`; supports multi-employee assignment. | **Partial** |
| Salary Form | `/SalaryForm` | Salary structure capture/store (`salary`), monthly fields; uses employee search. | **Partial** |
| Generate Payslip | `/GeneratePayslip` | Generates payslip from salary + attendance summary; stores to `salaryDetails`; PDF via jsPDF/html2canvas. | **Partial** |
| My Payslip | `/UserPayslip` | Employee views own payslip/salary details (month-based). | **Partial** |
| Attendance | `/attendance` | Admin-style attendance log/summary view from `attendance` & `attendanceSummary`; charts/PDF/CSV export; AI attendance panel. | **Partial** (reporting view; no check-in/out capture flow found) |
| Leave Approval | `/LeaveApprovalPage` | Lists/updates leave requests (`leaveManage`), AI recommendation text, carry-forward handling. | **Partial** |
| Leave Request | `/leave-request` | Employee submits date-based leave request to `leaveManage`; lists own requests. | **Working (basic flow)** |
| Chat & Meetings | `/ChatMeetingPage` | Firestore chat (global/private/group), message edit/delete, group creation. "Meeting" naming present but no video/meeting scheduling integration found. | **Partial** |
| Office IP Config | `/OfficeIPConfig` | Stores allowed IPs in `officeNetwork/allowedIPs`; shows login/device logs. | **Partial** |
| Check Device | `/CheckDevice` | Views login/device logs (collectionGroup `entries`); AI device-log panel; employee-scoped filtering. | **Partial** |
| Chatbot / FAQ | `/Chatbot`, `/Faqadmin` | FAQ keyword-matching chatbot reads `faq`; admin can add FAQ entries. No LLM/RAG/integration. | **Partial (rule-based)** |
| Complaints | `/bug-report`, `/complaint-management` | Employees submit complaints/bug reports; admin view updates status/comment. | **Partial** |
| Voting/Polls | `/voting` | Poll create/delete/vote; uses private vote subcollection + aggregate counters. | **Working (code evidence)** |
| AI Dashboard | `/ai-dashboard` | UI shell with 9 AI feature panels; panels call `aiUtils` analyzers over Firestore data. | **Partial / Demo-grade** |
| Settings | `/settings` | Theme/password/role-department scaffolding; includes mock/default data and local invite/user management patterns. | **Partial / Risky** (contains mock/default structures) |
| Admin Setup | `/admin-setup` | Creates Firebase Auth user then Firestore admin record (`createAdminUser`). Route is permission-gated. | **Risky / Partial** |
| Calendar/Projects/Tasks | `/calendar`, `/projects`, `/tasks` | Basic project/task/calendar pages exist; projects/tasks CRUD in Firestore. Calendar page includes attendance-oriented calendar and AI panel. | **Partial** |

## 4. RBAC / Security Findings

| Finding | Evidence | Severity | Notes |
|---|---|---|---|
| Client-side route gating only | `App.tsx` `ProtectedRoute`, `Layout.tsx` nav filter | High | UI access is restricted, but security depends on Firestore rules and backend controls (none). |
| Broad Firestore catch-all rule | `firestore.rules` final rule: `match /{document=**} { allow read, write: if isSignedIn(); }` | **Critical** | Any signed-in user can read/write most data, effectively bypassing intended role restrictions. |
| Role source trust is weak | `authStore.ts` reads role from `users`/`employees`; `users` write allowed for self in rules | High | A signed-in user may be able to influence own role/profile depending on document shape/rules. |
| Hardcoded super-admin email | `rbac.ts`, `firestore.rules` (`hr@enkonix.in`) | Medium | Privileged bypass tied to email; environment-specific and hard to govern. |
| Hardcoded Firebase web config in source | `src/lib/firebase.ts` | Medium | Web config is not a secret like a private key, but environment management is poor and increases misconfiguration risk. |
| No Firebase Storage rules / file governance | no `storage.rules` | Medium (gap) | Document management/storage security cannot be verified. |
| No server-side audit logging / workflow engine | codebase-wide | Medium | Sensitive actions (payroll, role changes, approvals) lack tamper-evident server audit trail. |

## 5. Data / Integration / Operational Findings

- **No real integrations detected:** No ATS, payroll provider, SSO/SCIM, calendar sync, email/SMS provider, accounting, biometric vendor SDK, or government compliance integration in source.
- **External calls observed:** Nominatim reverse geocoding (WorkLocationAssignment), Dicebear avatar images, remote notification sound URL, Firebase/Google APIs.
- **No background jobs/schedulers:** `src` has no scheduler; no Cloud Functions. Automation is manual/user-driven.
- **Reports/exports:** CSV/PDF/XLSX utilities exist in some modules (attendance/payslip/export libs), but no enterprise report builder.
- **Testing:** Unit tests (RBAC/attendance math) and Playwright RBAC smoke/e2e exist; no integration tests for Firestore rules/data integrity/business workflows.

## 6. AI Capability Audit

| AI feature | Evidence | Reality check |
|---|---|---|
| AI Dashboard (9 panels) | `src/components/ai/*`, `AIDashboard.tsx` | **Present as UI + heuristic analytics**; not LLM-backed. |
| Attendance/Performance/Engagement/Retention/Workload/Salary insights | `src/lib/aiUtils.ts` | Deterministic heuristics over Firestore data; includes random/simulated values (`Math.random`) for market average/project participation/feedback/replacement cost. |
| Chatbot | `Chatbot.tsx`, `FaqAdmin.tsx` | Rule-based FAQ keyword matching + static responses; no NLP model. |
| "AI" panels in operational pages | Attendance/Leave/Device/Tasks/Projects/Complaints panels | Lightweight rule-based insights; useful as prototypes, not production AI. |

**AI maturity:** **Basic / prototype analytics**. No model governance, explainability logs, consent flows, PII minimization layer, prompt safety, or evaluation harness.

## 7. UI / UX / Responsiveness (Evidence-Based)

- Tailwind responsive classes are used widely; layout includes mobile sidebar behavior (`Layout.tsx`).
- UI is functional/admin-oriented but inconsistent (some pages use "Bug Report" naming for complaints, mixed terminology, some mock/default settings data).
- No accessibility audit tooling/results found; keyboard/screen-reader compliance **Unverified**.
- Mobile-responsive web UI exists; no native mobile app.

## 8. Verification Status

| Check | Result | Evidence |
|---|---|---|
| Unit tests | Pass (prior run) | 11/11 via `npm run test:unit` (conversation evidence) |
| RBAC Playwright e2e | Pass (prior run) | 18/18 via `npx playwright test` (conversation evidence) |
| Build/lint/typecheck in this audit pass | **Unverified** | Not rerun (audit-only; avoid unnecessary changes/side effects) |
| Full functional UAT by module | **Unverified / Partial** | Code + prior smoke evidence only |
| Firestore rules security test | **Not passed by design** | Manual review shows signed-in catch-all allow rule |

## 9. Key Risks / Bugs (Priority)

1. **Critical:** Firestore rules allow any signed-in user read/write to all documents (`firestore.rules` catch-all).
2. **High:** Role/permission enforcement is client-side; sensitive modules rely on UI gating.
3. **High:** No real attendance capture (clock-in/out/biometric/device trust enforcement) despite attendance reporting screens.
4. **High:** Payroll is calculator/PDF workflow, not a compliant payroll engine (no statutory/tax filing/payrun/approval/audit controls evident).
5. **Medium:** AI insights include simulated/random factors; can mislead HR decisions if treated as real.
6. **Medium:** Hardcoded Firebase config / weak environment separation / no storage rules.
7. **Medium:** Data model naming inconsistencies (`leaveManage` vs `leaveRequests`) and mixed collection usage create maintenance/reporting risk.
8. **Low/Medium:** Settings/admin setup contain scaffolding/mock patterns; production hardening needed.

## 10. Overall Assessment

ENKONIX EMS is a **promising early-stage HRMS prototype/MVP** with broad module coverage (employee, attendance views, leave, shifts/geo assignment, payroll form/payslip, chat, complaints, polls, basic AI analytics). It is **not yet Zoho People-equivalent** for production HR operations due to critical security-rule gaps, limited workflow automation, absent enterprise integrations/compliance, and several modules being partial or reporting-only.
