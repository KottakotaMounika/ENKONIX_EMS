# ENKONIX EMS – Functional QA Audit Report

**Date:** 2026-12-24  
**Application:** ENKONIX EMS (`D:\ENKONIX_EMS`), frontend `http://localhost:5173/login`  
**Backend:** Local Firebase Emulator Suite only, project `enkonix-6dd6c` (Auth `9099`, Firestore `8082`, Emulator UI `4000`)  
**Method:** Real browser interaction via Playwright (Chromium), read-only Firestore REST verification (`http://127.0.0.1:8082/v1/projects/enkonix-6dd6c/databases/(default)/documents`), screenshots and structured result logs in `docs/qa-evidence/`  
**Scope constraint:** No application source, Firebase config, existing role definitions, or pre-existing data modified; no production access, real email delivery, or payroll disbursement. Only identifiable `QA_TEST_*` dummy records were created, then cleaned up after evidence capture.

---

## A. Executive Summary

ENKONIX EMS is a broad early-stage HRMS MVP: 23 HR/Super Admin navigation modules load without uncaught page errors, and several core workflows genuinely persist to Firestore and survive refresh (events, projects, tasks, leave request/approval, complaint resolution, global chat, polls/voting, salary calculation and payslip preview).

However, the application is **not production-ready and not Zoho-People-parity**. The dominant finding is **broken data-level authorization**: Firestore's catch-all rule (`match /{document=**} { allow read, write: if isSignedIn(); }`) nullifies the client-side RBAC model. This was proven at runtime when an Employee created and deleted Org Chart nodes (BUG-001) and opened the poll-creation form on mobile (BUG-002).

Other major functional gaps: **no employee check-in/check-out capture anywhere** (BUG-005), **HR "Add Employee" cannot yield a usable login** (BUG-004), leave approval email notification fails (BUG-006), employees cannot update assigned task status (BUG-010), and employee complaints do not appear in their own "Your Bug Reports" table (BUG-009).

**Overall QA verdict: PARTIAL – Partially Working** (UI breadth and multiple persistence flows work; security, onboarding, attendance capture, and several end-to-end loops are broken or absent).

**Status distribution across the main matrix below (49 evaluated feature rows):**

| Status | Count |
|---|---:|
| PASS – Fully Working | 20 |
| PARTIAL – Partially Working | 10 |
| FAIL – Broken | 8 |
| NOT IMPLEMENTED | 4 |
| BLOCKED / NOT VERIFIED | 7 |

---

## B. Environment, Accounts & Methodology

### B.1 Services verified running

| Service | Endpoint | Verification |
|---|---|---|
| Vite frontend | `http://localhost:5173` | Login and all role dashboards loaded |
| Firebase Auth emulator | `127.0.0.1:9099` | `signInWithPassword` returned tokens for all three seeded accounts |
| Firestore emulator | `127.0.0.1:8082` | REST reads/writes on project `enkonix-6dd6c` |
| Emulator UI | `http://localhost:4000` | Running (project `enkonix-6dd6c`) |

### B.2 Test identities (credentials intentionally omitted)

| Role (normalized) | Email | `users/{uid}` role | Used for |
|---|---|---|---|
| Super Admin | `hr@enkonix.in` | `super_admin` | All 23 HR modules, approvals, resolution, creation workflows |
| Manager | `mgr.rbac@enkonix.com` | `manager` | Navigation/direct-URL gating, Leave Approvals access |
| Employee | `emp.rbac@enkonix.com` | `employee` | 12 employee modules, leave/task/chat/vote/complaint workflows, RBAC bypass checks |

`hr@enkonix.in` is the only seeded HR-authorized identity; no separate dedicated HR-only role account exists in the emulator (see `scripts/seed-emulator.mjs`).

### B.3 Evidence classification legend

| Classification | Meaning |
|---|---|
| `PASS – Fully Working` | Action executed in browser, persisted in Firestore (or verified in DOM where read-only), visible after refresh where applicable, no material defect |
| `PARTIAL – Partially Working` | Core UI loads or partially persists, but material behavior is missing, incorrect, or inconsistent |
| `FAIL – Broken` | Feature does not deliver expected behavior or permits unauthorized behavior |
| `NOT IMPLEMENTED` | No UI/control or backend implementation found for the expected capability |
| `BLOCKED / NOT VERIFIED` | Feature intentionally not mutated (to avoid changing seeded data/config) or not runtime-exercised; evidence limited to UI inventory/source |

### B.4 Evidence artifacts (`docs/qa-evidence/`)

- `results.json`, `inventory.txt`, `ui-inventory.json`, `hr-nav.json`, `employee-nav.json`, `manager-nav.json` – route/nav/UI inventory across all roles
- `hr-interactive-results.json`, `workflow-results.json`, `rbac-extra-results.json` – structured interactive test results and alert dialogs
- `console-errors.json`, `page-errors.json`, `bad-requests.json` – runtime diagnostics
- `01-login-page.png` … `105-emp-my-payslip.png` – 90+ full-page screenshots covering every module and workflow step

---

## C. Test Coverage Overview

| Area | Coverage performed |
|---|---|
| Authentication / sessions | 3 role logins, sign out, refresh persistence, invalid new-employee login condition |
| Navigation / routes | 23 HR + 15 Manager + 12 Employee nav links enumerated; 11 Employee + 9 Manager direct URL attempts (restricted routes redirected to `/`) |
| HR modules | All 23 pages loaded; interactive create/update on Dashboard events, Manage Employees, Projects, Tasks, Leave Approvals, Complaint Management, Voting, SalaryForm, GeneratePayslip, AI Analytics, Settings, User Management |
| Employee modules | All 12 pages loaded; interactive leave submission, complaint submission, voting, chat message, task/poll/event visibility, attendance view, payslip view, chatbot, RBAC bypass probes |
| Cross-role workflows | 6 end-to-end flows (Section E) |
| Data persistence | Firestore REST JSON checked after each mutating workflow and after browser refresh |

**Runtime diagnostics:** 0 uncaught page errors (`page-errors.json` = `[]`), 0 console errors during interactive workflow passes, React Router v7 future-flag warnings and aborted Firestore long-polling channel requests on navigation (`net::ERR_ABORTED`) are benign (BUG-015).

---

## D. Main Functional Test Matrix

| Module | Page | Feature | Test performed | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|
| Auth | `/login` | Sign in as Super Admin / Manager / Employee | Entered credentials for each seeded role and submitted | Each role authenticates and lands on `/` | All 3 landed on `http://localhost:5173/` with correct role label | PASS – Fully Working |
| Auth | `/login` | Sign out and session refresh | Clicked `Sign out`; refreshed `/` while signed in | Session clears; authenticated session survives refresh | Redirected to `/login` on sign out; session preserved on refresh | PASS – Fully Working |
| Auth / Onboarding | `/ManageEmployes` | New employee can log in after HR "Add Employee" | Created `QA_TEST_EMPLOYEE_001` via UI; attempted to resolve credentials; checked `users/{uid}` | Auth + `employees` + `users/{uid}` role doc created; usable credential path | Auth user and `employees/hQHvESuTBWOEBUwtPHAFW0YO17Pi` created, but `users/{uid}` = 404 and random temp password never displayed | FAIL – Broken |
| Dashboard | `/` | Events / holidays / birthdays highlights and `Add Event` | Opened `Add Event`, created `QA_TEST_EVENT_001` (2026-12-28, Meeting), refreshed, checked as Employee | Event persists in `customEvents`, visible on dashboard after refresh and to Employee | `customEvents/2026-12-28_QA_TEST_EVENT_001` created; visible before/after refresh and on Employee dashboard | PASS – Fully Working |
| Dashboard | `/` | Status panels (WFH / WFO / Online / Offline) | Compared rendered counts with Firestore `employees` (2 docs) | Counts match underlying records | WFH (1), WFO (0), Online (0), Offline (2) matched 2 employee docs | PASS – Fully Working |
| Dashboard | `/` | Summary cards (Total Employees, Active Employees, Department Stats, Leave Stats, Recent Activities) | Inspected rendered dashboard text and `Dashboard.tsx` | Requested summary cards and counts displayed | None of these cards exist; only Highlights Bar, AI Insights Panel, 4 status panels, calendar | NOT IMPLEMENTED |
| Dashboard | `/` | Employee check-in / check-out | Searched Dashboard and Attendance UI and global source for check-in/out controls | Employee can punch in/out with timestamp/location | No check-in/check-out control exists anywhere in `src/` | NOT IMPLEMENTED |
| Dashboard | `/` | AI Insights Panel | Observed rendered insights on HR and Employee dashboards | Clearly labeled, deterministic insights | Heuristic panel rendered; some AI calculations elsewhere use simulated/random values | PARTIAL – Partially Working |
| Projects | `/projects` | HR create project | Created `QA_TEST_PROJECT_001` via New Project modal with description/status/deadline | Project saved in Firestore and displayed after refresh | `projects/ZZc4MditPAfbvmJjGcAN` created; visible in UI list | PASS – Fully Working |
| Projects | `/projects` | Employee project view & create-control RBAC | Logged in as Employee, opened `/projects` and clicked `New Project` | Sees projects without HR creation actions | Seeded `EMS` visible, but `New Project` button opened full Create Project form (`BUG-016`) | FAIL – Broken |
| Projects | `/projects` | Project edit / delete | Reviewed UI inventory (`Show`, `New Project`) | Ability to edit/delete a project | No dedicated edit/delete controls found; not exercised on seeded `EMS` | BLOCKED / NOT VERIFIED |
| Tasks | `/tasks` | HR create and assign task | Created `QA_TEST_TASK_001` with status Pending, due 2026-12-30, assigned to `RBAC Employee` | Task saved with `assigned_to = empUid` and visible to employee | `tasks/NeTPRwFYj9BdaO6IOrhD` created with correct `assigned_to`; visible on Employee `/tasks` | PASS – Fully Working |
| Tasks | `/tasks` | Employee update assigned task status / add comment | Opened `/tasks` as Employee and enumerated controls | Employee can change status to In Progress/Completed and comment | Task shown `PENDING` with no status/comment control; only `New Task` button present | NOT IMPLEMENTED |
| Org Chart | `/org-chart` | View hierarchy, zoom, connection style | Loaded tree (`abc` → `def`), inspected controls | Tree renders with navigation controls | Tree, zoom, Reset, Straight/Curved/Elbow selection render | PASS – Fully Working |
| Org Chart | `/org-chart` | Add / Edit / Delete nodes with RBAC | Employee submitted `QA_TEST_ORG_NODE` via `Add Root`, then tested `Delete` | Employee blocked; only HR/admin can mutate | Employee created `orgChart/vxKzcZqbLjZh5oxLo9dr` and deleted root `abc`; original tree restored manually and QA node removed | FAIL – Broken |
| User Management | `/users` | List / search users | Opened `/users` as HR and inspected rendered table | Accurate user list from Firestore | `emp1` and `QA_TEST_EMPLOYEE_001` listed with title/department/status | PASS – Fully Working |
| User Management | `/users` | Add User / role editing | Inspected `Add User` control and Settings Access Control | Working create/edit with persisted roles | `Add User` button present but not safely exercised on seeded roles; Access Control showed blank roles (`BUG-012`) | PARTIAL – Partially Working |
| WorkLocation | `/WorkLocationAssignment` | Geo-fence / WFH assignment | Inspected form (employee multi-select, lat/lng/radius, GPS, Allow WFH) and Firestore `workLocations` | Assign geo-fence and persist to Firestore | Form renders; no mutation executed to avoid changing seeded `emp1` WFH assignment; collection empty | BLOCKED / NOT VERIFIED |
| Shift Assign | `/ShiftAssign` | Shift assignment | Inspected form (employees, dates, extra hours, start/end time) and Firestore `shifts` | Save shift with persisted schedule | Form renders; no mutation executed on seeded employee; collection empty | BLOCKED / NOT VERIFIED |
| Salary Form | `/SalaryForm` | Employee search, LPA calculation & components | Selected `emp1 (001)`, year 2026, month 12, LPA 6; clicked `Calculate Components` | Calculated CTC, deductions, net pay components | Monthly CTC ₹50,000, Total Deductions ₹2,600, Net ₹47,400; attendance warning shown; bank fields present | PASS – Fully Working |
| Salary Form | `/SalaryForm` | Save salary details to Firestore | Inspected `Save Salary Details` and `salaryDetails` collection | Persist salary record with auditability | Not executed to avoid overwriting seeded `emp1` `salary` docs; `salaryDetails` empty | BLOCKED / NOT VERIFIED |
| Payslip | `/GeneratePayslip` | HR preview payslip | Selected `emp1`, month `2026-12`, clicked `Preview Payslip` | Rendered payslip preview with download/edit options | Preview rendered with company header, employee details, `Edit`, `Download PDF` | PASS – Fully Working |
| Payslip | `/GeneratePayslip` | PDF download / payslip persistence | Checked `salaryDetails` and PDF action | Downloadable persisted payslip document | Download not executed; no payslip document persisted in `salaryDetails` | PARTIAL – Partially Working |
| Payslip | `/UserPayslip` | Employee My Payslip | Opened as Employee | Shows own employee record, month selection, generate action | Shows `emp1` info and month picker; header displays `hr@enkonix.in` (wrong account identity) | PARTIAL – Partially Working |
| Payslip | `/UserPayslip` | HR My Payslip | Opened as `hr@enkonix.in` | Appropriate empty state or HR payslip view | `Employee Record Not Found` (twice); no controls (`BUG-008`) | FAIL – Broken |
| Attendance | `/attendance` | Attendance report view and export controls | Selected employee, clicked `View Attendance`, inspected date table and summary | Daily hours/sessions and monthly summary for selected date | Report rendered with `Export CSV`/`Export PDF`, AI insights, but no records and "No summary data found for this employee" | PARTIAL – Partially Working |
| Attendance | `/attendance` | Employee attendance check-in / check-out | Attempted to find punch controls as Employee | Punch in/out available | Absent; `Attendance.tsx` performs reads only | NOT IMPLEMENTED |
| Employee Management | `/ManageEmployes` | List / edit / delete records | Added `QA_TEST_EMPLOYEE_001`, verified list after refresh | New employee persisted and visible | Listed in `/ManageEmployes` and `/users` after refresh | PASS – Fully Working |
| Employee Management | `/ManageEmployes` | Add Employee end-to-end onboarding | Filled required fields including `dob` and submitted | Auth + `employees` + `users/{uid}` + credential handoff | `employees/hQHvESuTBWOEBUwtPHAFW0YO17Pi` + Auth created; `users/{uid}` 404; random temp password not shown | FAIL – Broken |
| Leave Request | `/leave-request` | Employee submit leave `QA_TEST_LEAVE_001` | Selected Sick Leave, date 2026-12-29, reason `QA_TEST_LEAVE_001`, submitted and refreshed | `leaveManage` doc created with `status: pending`, visible after refresh | `leaveManage/eowDpRvzbBLXkHdYUsfebTYzk9SR_2026-12-29` created; `status: pending`; visible after refresh | PASS – Fully Working |
| Leave Request | `/leave-request` | Employee sees HR decision and comment | Re-opened as Employee after HR approval | Status `Accepted` and HR comment visible | Row showed `2026-12-29 / Sick Leave / QA_TEST_LEAVE_001 / Accepted / QA approved comment` | PASS – Fully Working |
| Leave Approvals | `/LeaveApprovalPage` | HR approve leave with comment | Opened pending `QA_TEST_LEAVE_001`, entered `QA approved comment`, clicked `Accept` | Status `accepted`, summary updated, employee notified | Status `accepted`, `hrComment` stored, `attendanceSummary` `leavesTaken: 1`/`carryForwardLeaves: 0`; alert `No email sent - employee email not found` | PARTIAL – Partially Working |
| Leave Approvals | `/LeaveApprovalPage` | Weekend leave approval validation order | Source review of `handleDecision` (not runtime-tested) | Validation before persistence | `updateDoc` writes `status: accepted` before `isWorkingDay(date)` check, risking inconsistent state (`BUG-007`) | BLOCKED / NOT VERIFIED |
| Leave Approvals | `/LeaveApprovalPage` | Manager access to approvals | Logged in as Manager, opened `/LeaveApprovalPage` directly | Allowed per RBAC | Route loaded (Manager nav includes Leave Approvals) | PASS – Fully Working |
| Chat | `/ChatMeetingPage` | Send global chat message | Employee sent `QA_TEST_CHAT_001`; checked Firestore | Persisted in `globalChats/globalRoom/messages` and visible in UI | Doc `8e3OrZzwz2KRJZSzY74Q` created with `text: QA_TEST_CHAT_001`; visible in UI | PASS – Fully Working |
| Chat | `/ChatMeetingPage` | Private/group chat, New Group, Clear Chat History | Inspected controls only | Working multi-party chat with permission checks | UI present; not exercised (would create/delete chat data); clear history is client-side `isAdmin` only | BLOCKED / NOT VERIFIED |
| Office IPs | `/OfficeIPConfig` | Configure office IPs and save to Firebase | Inspected form and 5 device login logs | Persist allowed IP list | Form and logs render; not mutated to avoid changing office-IP security config | BLOCKED / NOT VERIFIED |
| Check Device | `/CheckDevice` | Login device logs and anomaly insights | Loaded as HR and Employee; inspected 5/9 login logs and search/date filters | Read-only logs with device/OS/browser/IP and AI insights | Rendered correctly with search/date filters and AI Device Log Insights | PASS – Fully Working |
| Chatbot | `/Chatbot` | FAQ answer for "What is the leave policy?" | Employee typed question and clicked `Send` | Relevant policy answer | `Sorry, I don't understand that yet.` (keyword FAQ only; no seeded policy) | PARTIAL – Partially Working |
| Complaints | `/complaint-management` | HR view and resolve complaint `QA_TEST_COMPLAINT_001` | HR opened pending complaint, clicked `Resolve`, confirmed optional comment prompt | `status: resolved` persisted | `complaints/eowDpRvzbBLXkHdYUsfebTYzk9SR_1798094691514` became `resolved` | PASS – Fully Working |
| Complaints | `/bug-report` | Employee submit "HR / Workplace Complaint" | Entered `QA_TEST_COMPLAINT_001` and description, submitted | Complaint created and listed in employee's "Your Bug Reports" | Created in `complaints` and alert shown, but employee table only reads `bugReports` so entry is absent (`BUG-009`) | PARTIAL – Partially Working |
| Voting | `/voting` | HR create poll `QA_TEST_POLL_001?` | Entered question + 2 options, clicked `Create Poll`, refreshed | Poll persisted and visible | `polls/X4QdLnMXBsgj6NZNK92N` created; visible on HR and Employee voting pages | PASS – Fully Working |
| Voting | `/voting` | Employee cast vote (Option A) | Clicked `Option A` as Employee; checked `polls/{id}/votes/{uid}` | Vote recorded once, counts updated | `votes/eowDpRvzbBLXkHdYUsfebTYzk9SR` with `option: Option A`; `totalVotes: 1`, `optionCounts.Option A: 1` | PASS – Fully Working |
| Voting | `/voting` (mobile) | Employee poll-creation RBAC | Mobile viewport 390×844, clicked floating `Create Voting` (`aria-label`) | Creation form unavailable to Employee | Create Voting form opened for Employee (`BUG-002`) | FAIL – Broken |
| AI Analytics | `/ai-dashboard` | Performance Predictor / Optimize Salaries / Smart Scheduling | Clicked Predict Performance; observed view change and generated values | Interactive analytics with credible models | View changed to Performance Predictor with employee selector; AI is heuristic/partly simulated | PARTIAL – Partially Working |
| Settings | `/settings` | Appearance theme and Security tab | Clicked `Appearance` and `Security` tabs | Theme toggle and password change UI | Light/Dark Mode and Current/New Password form render; password update not executed (avoid changing seeded password) | PARTIAL – Partially Working |
| Settings | `/settings` | Access Control role/department management | Clicked `Access Control` tab | Accurate roles and working role assignment | Blank ROLE column, `Never` last login, static-looking role selects (`BUG-012`); mutation avoided | FAIL – Broken |
| RBAC | All routes | Route-level UI gating across roles | 11 Employee + 9 Manager direct URL attempts | Restricted routes redirect to `/`, allowed routes load | All restricted routes redirected to `/`; `/LeaveApprovalPage` allowed for Manager | PASS – Fully Working |
| RBAC | Data layer | Firestore rule enforcement | Source review + Employee Org Chart mutation | Server-enforced least privilege | Catch-all `allow read, write: if isSignedIn();` permits any signed-in user to read/write any collection (`BUG-003`) | FAIL – Broken |

---

## E. End-to-End Cross-Role Workflows

| # | Workflow | Steps & actors | Evidence | Result |
|---|---|---|---|---|
| 1 | Event publish → Employee visibility | HR created `QA_TEST_EVENT_001` on Dashboard → refresh → Employee Dashboard | `customEvents/2026-12-28_QA_TEST_EVENT_001`; `61`/`62`/`81` screenshots; Employee dashboard text contained `QA_TEST_EVENT_001` | **PASS – Fully Working** |
| 2 | Attendance check-in/out → HR report | Employee opened `/attendance` and looked for punch controls | No check-in/out UI exists in `src/`; `/attendance` read-only with no records | **NOT IMPLEMENTED** (blocks workflow) |
| 3 | Leave request → HR approval → Employee status & balance | Employee submitted `QA_TEST_LEAVE_001` (2026-12-29) → HR accepted with comment → Employee rechecked | `leaveManage/{uid}_2026-12-29` `pending` → `accepted` with `hrComment`; `attendanceSummary/{uid}_2026-12` `leavesTaken: 1`, `carryForwardLeaves: 0`; Employee table showed `Accepted` + comment; approval alert reported email-not-found | **PARTIAL – Partially Working** |
| 4 | HR task assignment → Employee status update | HR created `QA_TEST_TASK_001` assigned to Employee → Employee opened `/tasks` | Task visible with `PENDING`, but no status/comment controls | **PARTIAL – Partially Working** (update step NOT IMPLEMENTED) |
| 5 | Complaint submission → HR resolution | Employee submitted `QA_TEST_COMPLAINT_001` → HR resolved with resolution comment prompt | `complaints/{uid}_1798094691514` `pending` → `resolved`; Employee's own "Your Bug Reports" table still empty | **PARTIAL – Partially Working** |
| 6 | Project / poll / chat collaboration | HR created `QA_TEST_PROJECT_001`, `QA_TEST_POLL_001?` → Employee voted `Option A` and sent `QA_TEST_CHAT_001` | `projects/ZZc4MditPAfbvmJjGcAN`, `polls/X4QdLnMXBsgj6NZNK92N` + vote subdoc, `globalChats/globalRoom/messages/8e3OrZzwz2KRJZSzY74Q` | **PASS – Fully Working** |

---

## F. Role & Permission Summary

Detailed matrix and evidence: `docs/ROLE_PERMISSION_AUDIT.md`.

- **Route gating:** PASS for Super Admin (23 links), Manager (15 links), Employee (12 links). Restricted direct URLs redirect to `/`.
- **Data security:** FAIL (Critical). Any signed-in user can read/write any Firestore collection due to the catch-all rule; reinforced by missing UI permission checks in `OrgChart.tsx` and the mobile FAB in `Voting.tsx`.
- **Incident during QA:** Employee session deleted existing root node `abc` in Org Chart while testing `Delete`; original structure (`abc` root/hr with child `def`) was immediately verified and restored via Firestore REST, and the QA node was removed. No pre-existing data was left altered.

---

## G. Defect & Evidence Index

Full details, reproduction steps, severities, and suspected source files: `docs/BUG_REPORT.md`.

| Bug ID | Severity | Title | Runtime confirmed |
|---|---|---|---|
| BUG-001 | Critical | Employee can create/edit/delete Org Chart nodes (RBAC bypass) | Yes |
| BUG-002 | High | Employee can open Create Poll form via mobile FAB | Yes (UI) |
| BUG-003 | Critical | Firestore catch-all signed-in read/write rule | Source + runtime consequence |
| BUG-004 | High | HR Add Employee has no usable credential path or `users/{uid}` doc | Yes |
| BUG-005 | High | No check-in / check-out capture anywhere | Yes (absence) |
| BUG-006 | Medium | Leave approval email not found / no employee notification | Yes |
| BUG-007 | Medium | Leave status persisted before working-day validation | Source only (not runtime-tested) |
| BUG-008 | Medium | My Payslip shows "Employee Record Not Found" for HR | Yes |
| BUG-009 | Medium | Employee complaints missing from "Your Bug Reports" | Yes |
| BUG-010 | Medium | Employees cannot update task status or comment | Yes |
| BUG-011 | Medium | Chatbot fails standard HR policy question | Yes |
| BUG-012 | Medium | Settings Access Control shows blank roles / unwired UI | Yes |
| BUG-013 | Low | Dashboard summary cards absent | Yes |
| BUG-014 | Low | Mojibake / corrupted UI characters | Yes |
| BUG-015 | Low | React Router warnings & aborted long-poll requests | Yes (benign) |
| BUG-016 | High | Employee can open HR New Project creation form | Yes (UI) |

**Cleanup:** After screenshots and Firestore evidence were captured, all QA-created records (`QA_TEST_*` events, employee + Auth user, project, task, poll + vote, leave + derived attendanceSummary, QA complaint, QA chat message) were deleted; pre-existing records (including the seed `"AC issue"` complaint, `EMS` project, `abc`/`def` org chart, `emp1` salary docs) were left untouched.

---

## H. Conclusion & Sign-off

**Functional QA outcome: PARTIAL – Partially Working; release not recommended.** The application demonstrates usable UI breadth and several genuine Firestore-backed workflows, but critical data-layer RBAC must be fixed before any multi-user deployment. Priority order: (1) replace `firestore.rules` catch-all with role-claim-based least privilege; (2) add UI + data guards to Org Chart, Voting mobile FAB, and Admin pages; (3) implement employee check-in/out and complete onboarding credential handoff; (4) repair leave notification, complaint listing, and task status update loops.

See `docs/MISSING_FEATURES_AND_IMPLEMENTATION_ROADMAP.md`, `docs/HR_FUNCTIONAL_TEST_REPORT.md`, and `docs/EMPLOYEE_FUNCTIONAL_TEST_REPORT.md` for the detailed breakdown and remediation plan.
