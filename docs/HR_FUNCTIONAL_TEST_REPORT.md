# ENKONIX EMS – HR (Super Admin) Functional Test Report

**Date:** 2026-12-24  
**Account:** `hr@enkonix.in` (normalized role `super_admin`; no dedicated HR-only seeded account exists)  
**Environment:** Local emulators `enkonix-6dd6c` (Auth 9099, Firestore 8082, UI 4000), frontend `http://localhost:5173`  
**Method:** Interactive Playwright browser testing + Firestore REST verification + screenshots in `docs/qa-evidence/`  
**Credentials:** Intentionally omitted (see `scripts/seed-emulator.mjs`).

## 1. Coverage Summary

All **23** HR navigation links were opened and inventoried (`hr-nav.json`, `ui-inventory.json`, screenshots `01-hr-dashboard.png` through `23-hr-settings.png`). Where mutations were safe, identifiable `QA_TEST_*` records were created and re-verified after page refresh in both UI and Firestore. Pre-existing seeded records were not modified.

| Status | Count (HR feature checks) |
|---|---:|
| PASS – Fully Working | 15 |
| PARTIAL – Partially Working | 8 |
| FAIL – Broken | 4 |
| NOT IMPLEMENTED | 2 |
| BLOCKED / NOT VERIFIED | 10 |

## 2. HR Feature Test Matrix

| Module | Page | Feature | Test performed | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|
| Auth | `/login` | HR sign-in & session | Submitted email/password; refreshed dashboard; clicked `Sign out` | Lands on `/`, session persists, sign-out returns to `/login` | All observed; title `EMS-HR`; 23 nav links | PASS – Fully Working |
| Dashboard | `/` | Highlights bar & `Add Event` | Created `QA_TEST_EVENT_001` (2026-12-28, Meeting) via modal; refreshed | Document in `customEvents`, visible on calendar/highlights after refresh | `customEvents/2026-12-28_QA_TEST_EVENT_001` created with title/date/type; visible before and after refresh (`61`, `62`, `81`) | PASS – Fully Working |
| Dashboard | `/` | Status panel counts | Compared WFH/WFO/Online/Offline with `employees` docs | Counts reflect stored employees | WFH (1), WFO (0), Online (0), Offline (2) with 2 `employees` docs | PASS – Fully Working |
| Dashboard | `/` | Summary cards (Total/Active Employees, Department/Leave Stats, Recent Activities) | Reviewed dashboard DOM and `Dashboard.tsx` | Cards displaying HR summary metrics | Absent (`BUG-013`) | NOT IMPLEMENTED |
| Dashboard | `/` | Employee check-in/out control | Reviewed all Dashboard/Attendance UI and source | Punch in/out available to HR/employees | No punch control exists (`BUG-005`) | NOT IMPLEMENTED |
| Dashboard | `/` | AI Insights Panel | Observed insights rendering | Insight panel present | Rendered; heuristic/simulated values noted | PARTIAL – Partially Working |
| Projects | `/projects` | New Project creation | Filled `QA_TEST_PROJECT_001`, description, status Active, deadline 2026-12-31; submitted and refreshed | Persisted in `projects`, visible in list | `projects/ZZc4MditPAfbvmJjGcAN` created; UI visible (`77`, `78`) | PASS – Fully Working |
| Projects | `/projects` | Project edit / delete | Reviewed inventory and cards | Edit/delete project | No dedicated controls found; seeded `EMS` not mutated | BLOCKED / NOT VERIFIED |
| Tasks | `/tasks` | New Task & assignment | Created `QA_TEST_TASK_001`, status Pending, due 2026-12-30, assigned to `RBAC Employee` | Persisted with `assigned_to = empUid` | `tasks/NeTPRwFYj9BdaO6IOrhD` created with `assigned_to: eowDpRvzbBLXkHdYUsfebTYzk9SR`; visible to employee (`79`, `80`) | PASS – Fully Working |
| Org Chart | `/org-chart` | View hierarchy, zoom, style | Loaded `abc` (hr) → `def` (employee); tested Straight/Curved/Elbow, +/-, Reset | Tree displays and controls work | Rendered correctly (`04-hr-org-chart.png`) | PASS – Fully Working |
| Org Chart | `/org-chart` | Add Root / Add Child / Edit / Delete RBAC | Verified controls shown and Employee role can mutate (see Role Audit) | Mutation restricted to HR/admin | No role guard on page or Firestore; Employee created & deleted nodes (`BUG-001`) | FAIL – Broken |
| User Management | `/users` | Search / list users | Opened `/users`; inspected table | Accurate Firestore user/employee list | `emp1` and `QA_TEST_EMPLOYEE_001` listed (`96-hr-user-management.png`) | PASS – Fully Working |
| User Management | `/users` | Add User & role editing | Inspected `Add User`; cross-checked Settings Access Control | Working user creation and role persistence | Add User unexercised on seeded roles; Access Control blank roles (`BUG-012`) | PARTIAL – Partially Working |
| WorkLocation | `/WorkLocationAssignment` | Geo-fence & WFH assignment | Inspected form (employee checkboxes, lat/lng/radius, GPS, Allow WFH) | Persist assignment | Form renders; no mutation to avoid altering seeded `emp1` WFH | BLOCKED / NOT VERIFIED |
| Shift Assign | `/ShiftAssign` | Shift scheduling | Inspected form (date range, extra hours, start/end time) | Persist shift | Form renders; no mutation on seeded employee | BLOCKED / NOT VERIFIED |
| Salary Form | `/SalaryForm` | Search, select, LPA & component calculation | Selected `emp1 (001)`, Year 2026, Month 12, LPA 6; clicked `Calculate Components` | CTC/deductions/net pay computed | Monthly CTC ₹50,000, Deductions ₹2,600, Net ₹47,400; attendance warning shown (`97-hr-salary-search.png`) | PASS – Fully Working |
| Salary Form | `/SalaryForm` | Save Salary Details | Inspected save action and `salaryDetails` | Persist salary record | Not executed to avoid overwriting seeded `emp1` `salary` docs | BLOCKED / NOT VERIFIED |
| GeneratePayslip | `/GeneratePayslip` | Preview payslip | Selected `emp1`, month `2026-12`, clicked `Preview Payslip` | Render payslip with Edit/Download PDF | Preview rendered with company header and employee details (`98-hr-payslip-preview.png`) | PASS – Fully Working |
| GeneratePayslip | `/GeneratePayslip` | PDF download / persisted payslip | Checked `salaryDetails` after preview | Persisted downloadable payslip | No payslip document written; download not executed | PARTIAL – Partially Working |
| My Payslip | `/UserPayslip` | HR own payslip | Opened page as `hr@enkonix.in` | Appropriate empty state or payslip view | `Employee Record Not Found` twice; no controls (`BUG-008`, `10-hr-my-payslip.png`) | FAIL – Broken |
| Attendance | `/attendance` | Report view, date selection, AI insights | Selected `emp1`, clicked `View Attendance` | Daily attendance records and monthly summary | Report UI/Export CSV/PDF/AI insights rendered; no records and "No summary data found" (`11`, `67`) | PARTIAL – Partially Working |
| Manage Employees | `/ManageEmployes` | List / search / refresh persistence | Opened list before and after adding QA employee | Employee listed and persisted | `QA_TEST_EMPLOYEE_001` visible in list after refresh (`65-hr-employee-list.png`) | PASS – Fully Working |
| Manage Employees | `/ManageEmployes` | Add Employee (usable onboarding) | Filled all fields incl. required `dob*`, submitted; verified Auth + `employees` + `users/{uid}` | Auth + `employees` + `users/{uid}` created; credential handoff | `employees/hQHvESuTBWOEBUwtPHAFW0YO17Pi` and Auth user created; `users/{uid}` 404; random UUID password not displayed (`BUG-004`, `63`/`64`) | FAIL – Broken |
| Manage Employees | `/ManageEmployes` | Edit / Delete employee | Reviewed `Edit`/`Delete` buttons | Working CRUD | Not executed on seeded `emp1` to preserve data | BLOCKED / NOT VERIFIED |
| Leave Approvals | `/LeaveApprovalPage` | View pending & approve with comment | Opened `QA_TEST_LEAVE_001`, entered `QA approved comment`, clicked `Accept` | Status `accepted`, summary updated, employee notified | `leaveManage/..._2026-12-29` `accepted` + `hrComment`; `attendanceSummary` `leavesTaken: 1`, `carryForwardLeaves: 0`; alert `No email sent - employee email not found` (`BUG-006`, `91`/`92`) | PARTIAL – Partially Working |
| Leave Approvals | `/LeaveApprovalPage` | Weekend approval validation order | Source review of `handleDecision` (not runtime-tested) | Reject weekend without writing status | `updateDoc` writes `status` before `isWorkingDay(date)` check (`BUG-007`) | BLOCKED / NOT VERIFIED |
| Chat | `/ChatMeetingPage` | Global chat, private/group directory | Inspected UI; verified Employee `QA_TEST_CHAT_001` arrived in `globalChats/globalRoom/messages` | Chat directory and message persistence | UI loads; global chat message persisted (`15-hr-chat-meeting-room.png`) | PASS – Fully Working |
| Chat | `/ChatMeetingPage` | New Group / Clear Chat History | Inspected controls | Role-gated group creation and history clear | Not exercised (would create/delete chat data); Clear History client-side `isAdmin` only | BLOCKED / NOT VERIFIED |
| Office IPs | `/OfficeIPConfig` | Add IP / Save to Firebase | Inspected IP form and 5 device login logs | Persist allowed office IPs | Form renders; not mutated to preserve security config (`16-hr-office-ips.png`) | BLOCKED / NOT VERIFIED |
| Check Device | `/CheckDevice` | Login logs & AI device insights | Loaded page, inspected logs and date/email filters | Device login log table with insights | 5 logs rendered with anomaly/trend insights (`17-hr-check-device.png`) | PASS – Fully Working |
| Chatbot | `/Chatbot` | FAQ responses | Asked "What is the leave policy?" | Policy answer or clear escalation | `Sorry, I don't understand that yet.` (`BUG-011`, `73-hr-chatbot-reply.png`) | PARTIAL – Partially Working |
| Complaints | `/complaint-management` | View & resolve `QA_TEST_COMPLAINT_001` | Opened Complaints tab, clicked `Resolve`, accepted optional comment prompt | Status `resolved` persisted | `complaints/eowDpRvzbBLXkHdYUsfebTYzk9SR_1798094691514` `status: resolved` (`93-hr-complaint-list.png`) | PASS – Fully Working |
| Submit Complaint | `/bug-report` | HR complaint/bug submission | Reviewed form and own-reports table | Submitted item visible in own table | Form present; own table reads only `bugReports`, same mismatch as Employee (`BUG-009`) | PARTIAL – Partially Working |
| Voting | `/voting` | Create poll `QA_TEST_POLL_001?` | Entered question + Option A/Option B, clicked `Create Poll`, refreshed | Persisted in `polls` and visible | `polls/X4QdLnMXBsgj6NZNK92N` created; visible after refresh (`75`/`76`) | PASS – Fully Working |
| Voting | `/voting` | Delete Past Polls | Inspected button | Delete historical polls safely | Not executed (would remove existing poll data) | BLOCKED / NOT VERIFIED |
| AI Analytics | `/ai-dashboard` | Performance Predictor / Quick Actions | Clicked `Predict Performance`; observed changed view and employee selector | Interactive analytics | View changed to predictor panel; heuristic/simulated scores (`99-hr-ai-analytics.png`) | PARTIAL – Partially Working |
| Settings | `/settings` | Appearance / Security tabs | Clicked `Appearance`, `Security` | Theme toggle and password update UI | Light/Dark Mode and Current/New Password form render (`100-hr-settings-security.png`) | PASS – Fully Working |
| Settings | `/settings` | Update Password | Not submitted | Password changes and persists | Avoided changing seeded HR password | BLOCKED / NOT VERIFIED |
| Settings | `/settings` | Access Control (Users / Roles / Departments) | Clicked `Access Control` tab | Accurate role values and working role assignment | Blank ROLE column, `Never` last login, static-looking selects (`BUG-012`, `101-hr-settings-access.png`) | FAIL – Broken |

## 3. HR-Initiated Cross-Role Checks

- **Event → Employee visibility:** `QA_TEST_EVENT_001` appeared on Employee Dashboard (`81-emp-dashboard.png`) — **PASS – Fully Working**.
- **Task → Employee visibility:** `QA_TEST_TASK_001` appeared on Employee `/tasks` with `PENDING` (`88-emp-tasks.png`) — **PASS – Fully Working** for visibility; employee status update absent (`BUG-010`).
- **Poll → Employee participation:** `QA_TEST_POLL_001?` appeared on Employee `/voting`; Employee voted `Option A` — **PASS – Fully Working**.
- **Leave approval → Employee status:** Employee saw `Accepted` + `QA approved comment` in `/leave-request` (`94-emp-leave-after-approval.png`) — **PARTIAL – Partially Working** due to failed email notification (`BUG-006`).
- **Complaint resolution:** HR resolved Employee's `QA_TEST_COMPLAINT_001` — **PASS – Fully Working** on HR side; employee listing mismatch (`BUG-009`).

## 4. HR-Specific Defects

| Bug ID | Severity | Summary |
|---|---|---|
| BUG-003 | Critical | Catch-all Firestore rule allows any signed-in user full read/write |
| BUG-004 | High | Add Employee creates unusable login + no `users/{uid}` role document |
| BUG-006 | Medium | Leave approval reports "No email sent - employee email not found" |
| BUG-007 | Medium | Leave status written before weekend validation (source-only) |
| BUG-008 | Medium | HR My Payslip shows "Employee Record Not Found" |
| BUG-011 | Medium | Chatbot fails standard HR policy question |
| BUG-012 | Medium | Settings Access Control incomplete/unwired |
| BUG-013 | Low | Dashboard summary/statistics cards missing |
| BUG-014 / 015 | Low | Mojibake UI text; benign router warnings/aborted long-polls |

## 5. Verdict

HR UI breadth is strong (23 modules load, 16 feature checks fully working), and event/project/task/poll/complaint/approval persistence is genuine. However, onboarding (BUG-004), data-level authorization (BUG-003), and several reporting/UI consistency defects prevent a `PASS` verdict. **Overall HR status: PARTIAL – Partially Working.**
