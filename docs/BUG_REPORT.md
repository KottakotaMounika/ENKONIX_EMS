# ENKONIX EMS – Bug Report (Live QA)

**Date:** 2026-12-24  
**Environment:** Local Firebase Emulators (`enkonix-6dd6c`: Auth 9099, Firestore 8082, UI 4000) + Vite frontend `http://localhost:5173/login`  
**Method:** Real Playwright browser interaction (HR Super Admin, Manager, Employee), read-only Firestore REST verification, screenshots in `docs/qa-evidence/`.  
**Note:** No application source, Firebase configuration, or real employee data was modified. QA dummy records were created via the UI and cleaned up where safe.

## Bug Summary

| ID | Severity | Module | Status |
|---|---|---|---|
| BUG-001 | Critical | Org Chart / RBAC | Confirmed (runtime) |
| BUG-002 | High | Voting / RBAC | Confirmed (runtime, UI bypass) |
| BUG-003 | Critical | Firebase Security Rules | Confirmed (source + runtime consequence) |
| BUG-004 | High | Employee Onboarding / Auth | Confirmed (runtime) |
| BUG-005 | High | Attendance | Confirmed (runtime + source) |
| BUG-006 | Medium | Leave Approval / Notifications | Confirmed (runtime) |
| BUG-007 | Medium | Leave Approval | Source-verified (weekend runtime not tested) |
| BUG-008 | Medium | My Payslip | Confirmed (runtime) |
| BUG-009 | Medium | Complaints / Bug Reports | Confirmed (runtime + source) |
| BUG-010 | Medium | Tasks | Confirmed (runtime) |
| BUG-011 | Medium | Chatbot | Confirmed (runtime) |
| BUG-012 | Medium | Settings / Access Control | Confirmed (runtime, partial) |
| BUG-013 | Low | Dashboard / Employee Home | Confirmed (runtime + source) |
| BUG-014 | Low | UI Text Encoding | Confirmed (runtime + source) |
| BUG-015 | Low | Console / Network Hygiene | Confirmed (runtime, benign) |
| BUG-016 | High | Projects / RBAC | Confirmed (runtime, UI bypass) |

---

## BUG-001 – Employee can create, edit, and delete Org Chart nodes (RBAC bypass)

- **Module / Page:** Org Chart (`/org-chart`)
- **Description:** The `/org-chart` route is configured with `orgchart:view` permission (read-only for employees), but the page renders unrestricted `Add Root`, `Add Child`, `Edit`, and `Delete` controls with no role check. Firestore rules additionally permit any signed-in user to write.
- **Steps to reproduce:**
  1. Log in as `emp.rbac@enkonix.com` (Employee).
  2. Open `/org-chart`.
  3. Enter `QA_TEST_ORG_NODE` / `QA Position` and click `Add Root`.
  4. Verify the new document in Firestore `orgChart`.
  5. Click `Delete` on any node and accept the confirm dialog.
- **Expected result:** Employee sees read-only org chart; add/edit/delete hidden and denied at route/data level.
- **Actual result:** Employee created `orgChart/vxKzcZqbLjZh5oxLo9dr` (`QA_TEST_ORG_NODE`). During the delete-permission check, the existing root node `abc` was also deleted by the employee session and its child `def` was promoted to root. **Recovery:** Immediately restored original tree state (`abc` as root with position `hr`; `def` re-parented under `abc`) and removed the QA test node. Original structure verified in Firestore.
- **Error message:** None (silent unauthorized success).
- **Severity:** **Critical**
- **Evidence:** `docs/qa-evidence/rbac-extra-results.json`, `docs/qa-evidence/103-emp-orgchart-result.png`, `docs/qa-evidence/102-emp-orgchart-add-form.png`
- **Suspected source:** `src/pages/OrgChart.tsx` (no permission guard on `handleSubmit`/`handleEdit`/`handleDelete`), `src/lib/rbac.ts` (`/org-chart` mapped to `orgchart:view`), `firestore.rules`

## BUG-002 – Employee can open Create Poll form via mobile floating action button

- **Module / Page:** Voting (`/voting`, mobile viewport)
- **Description:** Desktop `Create Voting` button is HR/Admin-only, but an unconditional mobile floating `Create Voting` button (`sm:hidden`) is rendered for all roles. Combined with the permissive Firestore rule, this permits poll creation by employees.
- **Steps to reproduce:**
  1. Log in as Employee and set viewport to 390×844.
  2. Open `/voting` and click the floating `Create Voting` (aria-label) button.
- **Expected result:** Button absent or blocked for Employee; poll creation denied.
- **Actual result:** "Create Voting / Question / Options / Add Option / Create Poll" form opened for Employee. Form submission was **not executed** to avoid creating extra data; data-layer write capability follows from BUG-003.
- **Error message:** None.
- **Severity:** **High**
- **Evidence:** `docs/qa-evidence/rbac-extra-results.json` (`EMP-MOBILE-CREATE-POLL-FORM`), `docs/qa-evidence/104-emp-mobile-voting-create.png`
- **Suspected source:** `src/pages/Voting.tsx` (mobile FAB block, `handleCreateVotingClick`)

## BUG-003 – Firestore catch-all rule allows any signed-in user read/write to all collections

- **Module / Page:** Platform security (`firestore.rules`)
- **Description:** The final rule `match /{document=**} { allow read, write: if isSignedIn(); }` overrides collection-level intent, so client-side route protection does not protect data. Any authenticated user can read or modify salary, users, leave approvals, attendance, logs, etc.
- **Steps to reproduce:** Inspect `firestore.rules`; corroborated by BUG-001 (employee UI writing `orgChart`).
- **Expected result:** Collection-level least-privilege rules aligned with RBAC permissions; server-enforced role claims.
- **Actual result:** Broad signed-in read/write fallback present.
- **Error message:** None.
- **Severity:** **Critical**
- **Evidence:** `firestore.rules`, BUG-001 runtime proof.
- **Suspected source:** `firestore.rules`

## BUG-004 – HR "Add Employee" does not produce usable login credentials or a `users/{uid}` role document

- **Module / Page:** Employee Management (`/ManageEmployes`)
- **Description:** Adding an employee creates a Firebase Auth account with an internal random UUID password and sends a password-reset email (ignored on failure), writes `employees/{uid}`, but never creates the `users/{uid}` document that `authStore.resolveUserData()` uses for role resolution. No UI displays or sets an initial password.
- **Steps to reproduce:**
  1. HR opens `/ManageEmployes`, fills all required fields (`Full Name`, `Employee ID`, `Email`, `Date of Birth*`) and clicks `Add Employee`.
  2. Verify Auth user and Firestore documents.
  3. Attempt to log in as the newly created employee with any known password.
- **Expected result:** Auth account + `employees` record + `users/{uid}` role document created; HR can provide or employee can set credentials via normal workflow.
- **Actual result:** Auth account created (sign-in returns `INVALID_PASSWORD`, not `EMAIL_NOT_FOUND`), `employees/hQHvESuTBWOEBUwtPHAFW0YO17Pi` created with `id = hQHvESuTBWOEBUwtPHAFW0YO17Pi`, but `users/hQHvESuTBWOEBUwtPHAFW0YO17Pi` returned **404**. New employee cannot log in.
- **Error message:** None shown; `sendPasswordResetEmail` errors swallowed.
- **Severity:** **High**
- **Evidence:** `docs/qa-evidence/hr-interactive-results.json` (`HR-ADD-EMPLOYEE`), `docs/qa-evidence/63-hr-add-employee-form.png`, `64-hr-add-employee-result.png`, `65-hr-employee-list.png`
- **Suspected source:** `src/pages/ManageEmployes.tsx` (`createAuthUser`, `saveToDatabase`), `src/store/authStore.ts` (`resolveUserData`)

## BUG-005 – No employee check-in / check-out functionality anywhere in the application

- **Module / Page:** Attendance (`/attendance`), Employee Dashboard
- **Description:** Attendance page is a read-only reporting view over `attendance` and `attendanceSummary`. Global source search found no check-in/check-out/clock-in/clock-out implementation. Attendance sessions appear to be generated externally or from login/device logs.
- **Steps to reproduce:**
  1. Log in as Employee, open `/attendance`, click `View Attendance`, select a date.
  2. Look for check-in / check-out controls.
- **Expected result:** Employee can check in and check out; HR sees the same records.
- **Actual result:** Only `Export CSV`, `Export PDF`, date selector, and `AI Attendance Insights`; message "Please select a date to view the attendance details" / "No attendance records found for this date". No punch controls.
- **Error message:** None.
- **Severity:** **High** (blocks End-to-End Workflow 2)
- **Evidence:** `docs/qa-evidence/workflow-results.json` (`EMP-ATTENDANCE-VIEW`), `docs/qa-evidence/90-emp-attendance-view.png`, `docs/qa-evidence/67-hr-attendance.png`; source `src/pages/Attendance.tsx` (no Firestore writes)
- **Suspected source:** `src/pages/Attendance.tsx` (feature absent)

## BUG-006 – Leave approval reports "No email sent – employee email not found"

- **Module / Page:** Leave Approvals (`/LeaveApprovalPage`)
- **Description:** After approving a leave request, the app shows an alert stating the employee email was not found, even though the employee record in `employees` contains `emp.rbac@enkonix.com`. Employees receive no notification of approval/rejection.
- **Steps to reproduce:**
  1. Employee submits leave `QA_TEST_LEAVE_001` for `2026-12-29`.
  2. HR opens `/LeaveApprovalPage`, enters a comment, clicks `Accept`.
- **Expected result:** Status updates and employee is notified.
- **Actual result:** Firestore `leaveManage/{uid}_2026-12-29` status became `accepted` with `hrComment: "QA approved comment"`, `attendanceSummary/{uid}_2026-12` `leavesTaken: 1`, `carryForwardLeaves: 0`; alert: `"Leave approved for RBAC Employee as paid leave. Note: No email sent - employee email not found."`
- **Error message:** `No email sent - employee email not found`
- **Severity:** **Medium**
- **Evidence:** `docs/qa-evidence/workflow-results.json` (`HR-APPROVE-LEAVE`, `DIALOGS`), `docs/qa-evidence/91-hr-leave-pending.png`, `92-hr-leave-approved.png`
- **Suspected source:** `src/pages/LeaveApprovalPage.tsx` (email lookup logic)

## BUG-007 – Leave approval persists `status: accepted` before validating working day

- **Module / Page:** Leave Approvals (`/LeaveApprovalPage`)
- **Description:** `handleDecision` calls `updateDoc(leaveRef, { status, hrComment })` before checking `isWorkingDay(date)`. If HR approves a weekend leave, the status is already persisted as `accepted`, then an alert aborts the carry-forward/summary update, leaving inconsistent data.
- **Steps to reproduce (source-derived; weekend runtime not executed):** Submit a leave request on a Saturday/Sunday, then click `Accept` with a comment.
- **Expected result:** Validation occurs before any status write; weekend approval rejected cleanly.
- **Actual result:** Status written as `accepted` before the weekend check returns.
- **Error message:** `Cannot approve leave for a non-working day (weekend).`
- **Severity:** **Medium**
- **Evidence:** Source `src/pages/LeaveApprovalPage.tsx` lines ~300–330 (marked **not runtime-tested**)
- **Suspected source:** `src/pages/LeaveApprovalPage.tsx`

## BUG-008 – "My Payslip" shows "Employee Record Not Found" for the HR Super Admin account

- **Module / Page:** My Payslip (`/UserPayslip`)
- **Description:** The page resolves an `employees` document by email; `hr@enkonix.in` has a `users` document but no `employees` document, so the page renders "Employee Record Not Found" with no controls.
- **Steps to reproduce:** Log in as `hr@enkonix.in`, open `/UserPayslip`.
- **Expected result:** Either an appropriate empty state for non-employee accounts or a working payslip view.
- **Actual result:** Two "Employee record not found" messages, empty page.
- **Error message:** `Employee Record Not Found`
- **Severity:** **Medium**
- **Evidence:** `docs/qa-evidence/results.json` (hr-page `/UserPayslip`), `docs/qa-evidence/10-hr-my-payslip.png`
- **Suspected source:** `src/pages/UserPayslip.tsx`

## BUG-009 – Employee-submitted "HR / Workplace Complaint" is not shown in "Your Bug Reports"

- **Module / Page:** Submit Complaint (`/bug-report`)
- **Description:** Selecting Category "HR / Workplace Complaint" writes to `complaints`, while the "Your Bug Reports" table on the same page reads only `bugReports`. The employee gets a success alert but cannot see the submitted complaint in that table. HR can see it in `/complaint-management`.
- **Steps to reproduce:**
  1. Employee opens `/bug-report`, keeps Category "HR / Workplace Complaint", enters `QA_TEST_COMPLAINT_001` and description, clicks `Submit Bug Report`.
  2. Inspect the "Your Bug Reports" table and Firestore `complaints`.
- **Expected result:** Submitted complaint appears in the employee's list.
- **Actual result:** `complaints/eowDpRvzbBLXkHdYUsfebTYzk9SR_1798094691514` created with `status: pending`, HR resolved it successfully, but employee's "Your Bug Reports" table only queries `bugReports`.
- **Error message:** None (`✅ Complaint submitted successfully!`)
- **Severity:** **Medium**
- **Evidence:** `docs/qa-evidence/workflow-results.json` (`EMP-SUBMIT-COMPLAINT`, `HR-RESOLVE-COMPLAINT`), `docs/qa-evidence/85-emp-complaint-result.png`; source `src/pages/BugReportPage.tsx` lines ~85 & ~103
- **Suspected source:** `src/pages/BugReportPage.tsx`

## BUG-010 – Employees cannot update assigned task status or add comments

- **Module / Page:** Tasks (`/tasks`)
- **Description:** Employee can view tasks assigned to them (e.g. `QA_TEST_TASK_001`) but there are no status-change controls, detail view, or comment controls. The only visible actionable button is `New Task`.
- **Steps to reproduce:**
  1. HR creates `QA_TEST_TASK_001` assigned to `RBAC Employee`.
  2. Employee opens `/tasks` and tries to change status or add a comment.
- **Expected result:** Employee can update status to In Progress / Completed and comment.
- **Actual result:** Task is displayed as `PENDING` with no update control.
- **Error message:** None.
- **Severity:** **Medium** (blocks End-to-End Workflow 6)
- **Evidence:** `docs/qa-evidence/workflow-results.json` (`EMP-TASKS-VISIBLE`, `EMP-TASK-BUTTONS`), `docs/qa-evidence/88-emp-tasks.png`
- **Suspected source:** `src/pages/Tasks.tsx`

## BUG-011 – Chatbot does not understand standard HR questions

- **Module / Page:** Chatbot (`/Chatbot`)
- **Description:** FAQ keyword-matching chatbot replied `"Sorry, I don't understand that yet."` to `"What is the leave policy?"` (no matching FAQ in emulator). It is not LLM/RAG-backed and provides no policy answers by default.
- **Steps to reproduce:** Employee/HR opens `/Chatbot`, asks "What is the leave policy?", clicks `Send`.
- **Expected result:** Helpful, source-grounded HR policy answer or clear fallback with escalation.
- **Actual result:** "Sorry, I don't understand that yet."
- **Error message:** None.
- **Severity:** **Medium**
- **Evidence:** `docs/qa-evidence/workflow-results.json` (`EMP-CHATBOT`), `docs/qa-evidence/73-hr-chatbot-reply.png`
- **Suspected source:** `src/pages/Chatbot.tsx`, `src/pages/FaqAdmin.tsx`

## BUG-012 – Settings > Access Control shows incomplete/unwired role management UI

- **Module / Page:** Settings (`/settings` → `Access Control`)
- **Description:** Displays a Users table with blank role values, `"Never"` last login, and `Admin / Manager / Employee` selects; no verified save action or department management persistence. Mutating roles was intentionally not performed to avoid changing existing permissions.
- **Steps to reproduce:** HR opens `/settings`, clicks `Access Control`.
- **Expected result:** Accurate current roles, working role/department assignment with persistence and audit.
- **Actual result:** Blank role column in the table; static-looking controls; last login `Never`.
- **Error message:** None.
- **Severity:** **Medium**
- **Evidence:** `docs/qa-evidence/rbac-extra-results.json` (`SETTINGS-ACCESS-CONTROL`), `docs/qa-evidence/101-hr-settings-access.png`
- **Suspected source:** `src/pages/Settings.tsx`

## BUG-013 – Dashboard / Employee Home lacks requested summary cards and personal HR widgets

- **Module / Page:** Dashboard (`/`)
- **Description:** Dashboard shows Highlights Bar (events/birthdays/holidays), AI Insights Panel, 4 status panels (WFH/WFO/Online/Offline), and the attendance calendar with `Add Event`. It does **not** show Total Employees, Active Employees, Department Statistics, Leave Statistics, Recent Activities, employee Leave Balance, Pending Tasks, Assigned Projects, or Announcements cards.
- **Expected result:** Summary cards and counts matching stored data as listed in QA scope.
- **Actual result:** WFH (1) / WFO (0) / Online (0) / Offline (2) matched the 2 `employees` documents, but the other requested statistics cards are absent.
- **Severity:** **Low**
- **Evidence:** `docs/qa-evidence/rbac-extra-results.json` (`DASHBOARD-COUNTS`), `docs/qa-evidence/01-hr-dashboard.png`, `docs/qa-evidence/31-emp-dashboard.png`
- **Suspected source:** `src/pages/Dashboard.tsx`

## BUG-014 – Mojibake / corrupted characters in UI labels

- **Module / Page:** Multiple pages (Dashboard, Leave Approvals, Manage Employees, Org Chart, Voting, Bug Reports)
- **Description:** Several emoji/labels render as corrupted byte sequences (e.g. `�Y"...`, `�?O`, `�z`), indicating UTF-8 encoding damage in source files.
- **Severity:** **Low**
- **Evidence:** Source `src/pages/Dashboard.tsx`, `LeaveApprovalPage.tsx`, `ManageEmployes.tsx`; UI excerpts in `workflow-results.json` and screenshots.
- **Suspected source:** Multiple `src/pages/*.tsx`

## BUG-015 – Console warnings and aborted Firestore long-polling requests

- **Module / Page:** Global
- **Description:** React Router v7 future flag warnings appear consistently; navigation aborts Firestore `Listen/Write` long-polling channel requests (`net::ERR_ABORTED`). No uncaught page errors (`page-errors.json` empty) and no failed auth/Firestore permission errors during tested flows.
- **Severity:** **Low**
- **Evidence:** `docs/qa-evidence/console-errors.json`, `bad-requests.json`, `page-errors.json`

## BUG-016 – Employee can open the HR "New Project" creation form

- **Module / Page:** Projects (`/projects`)
- **Description:** The `New Project` button is rendered for Employee role even though project creation is an HR/Admin capability. Combined with BUG-003, this exposes project creation to employees at the data layer.
- **Steps to reproduce:**
  1. Log in as Employee (`emp.rbac@enkonix.com`).
  2. Open `/projects` and click `New Project`.
- **Expected result:** Button hidden or creation blocked for Employee.
- **Actual result:** Create Project form opened with all fields (Project Name, Description, Status, Deadline, Team Members). Form submission was **not executed** to avoid creating extra dummy data.
- **Error message:** None.
- **Severity:** **High**
- **Evidence:** `docs/qa-evidence/106-emp-project-create-form.png`, `docs/qa-evidence/probe-emp-extra.mjs` output
- **Suspected source:** `src/pages/Projects.tsx` (missing role check on `New Project` button/modal), `firestore.rules`
