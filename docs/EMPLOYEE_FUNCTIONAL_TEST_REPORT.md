# ENKONIX EMS – Employee Functional Test Report

**Date:** 2026-12-24  
**Account:** `emp.rbac@enkonix.com` (normalized role `employee`)  
**Environment:** Local emulators `enkonix-6dd6c` (Auth 9099, Firestore 8082, UI 4000), frontend `http://localhost:5173`  
**Method:** Interactive Playwright browser testing + Firestore REST verification + screenshots in `docs/qa-evidence/`  
**Credentials:** Intentionally omitted (see `scripts/seed-emulator.mjs`).

## 1. Coverage Summary

All **12** Employee navigation links were opened and inventoried (`employee-nav.json`, `ui-inventory.json`, screenshots `30-after-login-employee.png`–`42-emp-voting.png`, plus workflow screenshots `81`–`94`, `102`–`106`). Direct URL access to restricted routes was tested across 11 paths.

| Status | Count (Employee feature checks) |
|---|---:|
| PASS – Fully Working | 10 |
| PARTIAL – Partially Working | 4 |
| FAIL – Broken | 4 |
| NOT IMPLEMENTED | 3 |
| BLOCKED / NOT VERIFIED | 0 |

## 2. Employee Feature Test Matrix

| Module | Page | Feature | Test performed | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|
| Auth | `/login` | Employee sign-in & session | Logged in with seeded employee account; refreshed; signed out | Lands on `/`, role shown as `Employee`, session persists, sign-out returns to `/login` | All observed; 12 nav links (`30`, `31`) | PASS – Fully Working |
| RBAC | Restricted URLs | Direct URL gating | Attempted 11 admin/HR paths incl. `/SalaryForm`, `/GeneratePayslip`, `/ManageEmployes`, `/OfficeIPConfig`, `/settings`, `/users`, `/LeaveApprovalPage`, `/admin-setup`, `/WorkLocationAssignment`, `/ShiftAssign`, `/Faqadmin` | All redirect to `/` | All 11 redirected to `/` (`emp-direct-*.png`) | PASS – Fully Working |
| Dashboard | `/` | Events / calendar / highlights | Opened Dashboard after HR created `QA_TEST_EVENT_001` | Published HR event visible | `QA_TEST_EVENT_001` visible in highlights and calendar (`81-emp-dashboard.png`) | PASS – Fully Working |
| Dashboard | `/` | Personal HR widgets (Leave Balance, Pending Tasks, Assigned Projects, Announcements) | Inspected Employee Dashboard DOM and `Dashboard.tsx` | Summary/personal cards displayed | Absent; dashboard is the shared status/calendar view (`BUG-013`) | NOT IMPLEMENTED |
| Dashboard | `/` | Personal check-in / check-out | Searched Dashboard and Attendance UI/source | Punch in/out available | No punch control anywhere (`BUG-005`) | NOT IMPLEMENTED |
| Projects | `/projects` | View projects & create-button RBAC | Opened `/projects`, saw `EMS`, clicked `New Project` | Read-only project view | `New Project` button opened full Create Project form (`BUG-016`, `106-emp-project-create-form.png`) | FAIL – Broken |
| Tasks | `/tasks` | View assigned tasks | Opened `/tasks` after HR assigned `QA_TEST_TASK_001` | Assigned task visible with details | `QA_TEST_TASK_001`, `PENDING`, description, Due 12/30/2026, Assigned to RBAC Employee (`88-emp-tasks.png`) | PASS – Fully Working |
| Tasks | `/tasks` | Update task status / add comment | Enumerated visible buttons on `/tasks` | Employee can set In Progress/Completed and comment | Only `New Task` and UI chrome buttons; no status/comment controls (`BUG-010`) | NOT IMPLEMENTED |
| Org Chart | `/org-chart` | View hierarchy | Loaded `/org-chart` | Tree renders read-only for Employee | Tree rendered, but `Add Root`, `Edit`, `Delete`, `Add Child` also shown | PARTIAL – Partially Working |
| Org Chart | `/org-chart` | Add / Delete node (RBAC) | Submitted `QA_TEST_ORG_NODE` via `Add Root`, then clicked `Delete` | Creation and deletion denied | Created `orgChart/vxKzcZqbLjZh5oxLo9dr` and deleted root `abc`; QA node removed and original `abc`→`def` tree restored (`BUG-001`, `102`/`103`) | FAIL – Broken |
| My Payslip | `/UserPayslip` | Own payslip view | Opened `/UserPayslip` | Shows own employee info, month selector, generate action | `emp1` info and month picker shown; header displays `hr@enkonix.in` (wrong account identity); no saved payslip (`105-emp-my-payslip.png`) | PARTIAL – Partially Working |
| Attendance | `/attendance` | Attendance history & monthly summary | Clicked `View Attendance` on `/attendance` | Daily records and monthly summary for employee | Export CSV/PDF and AI insights shown; "No attendance records found for this date" and "No summary data found for this employee" (`90-emp-attendance-view.png`) | PARTIAL – Partially Working |
| Leave Request | `/leave-request` | Submit `QA_TEST_LEAVE_001` | Selected Sick Leave, date 2026-12-29, reason `QA_TEST_LEAVE_001`, submitted and refreshed | Pending leave in `leaveManage`, visible after refresh | `leaveManage/eowDpRvzbBLXkHdYUsfebTYzk9SR_2026-12-29` with `status: pending`; visible after refresh (`82`, `83`) | PASS – Fully Working |
| Leave Request | `/leave-request` | See HR approval and comment | Re-opened after HR accepted with `QA approved comment` | Status `Accepted` and HR comment visible | Row: `2026-12-29 / Sick Leave / QA_TEST_LEAVE_001 / Accepted / QA approved comment` (`94-emp-leave-after-approval.png`) | PASS – Fully Working |
| Chat | `/ChatMeetingPage` | Send `QA_TEST_CHAT_001` in Global Chat | Typed message and clicked `Send`; checked Firestore | Message persisted in `globalChats/globalRoom/messages` and shown in UI | Doc `8e3OrZzwz2KRJZSzY74Q` created with `text: QA_TEST_CHAT_001`; visible in UI (`89-emp-chat-sent.png`) | PASS – Fully Working |
| Check Device | `/CheckDevice` | Login logs & AI device insights | Loaded page and inspected logs/filters | Own login device logs and insights | 9 logs rendered with IP/device/OS/browser/screen/time, date/email search, AI insights | PASS – Fully Working |
| Chatbot | `/Chatbot` | Ask "What is the leave policy?" | Typed question, clicked `Send` | Helpful FAQ/policy answer | `Sorry, I don't understand that yet.` (`BUG-011`) | PARTIAL – Partially Working |
| Submit Complaint | `/bug-report` | Submit `QA_TEST_COMPLAINT_001` (HR / Workplace Complaint) | Entered title + description, submitted; checked Firestore and own table | Complaint created and visible in "Your Bug Reports" | `complaints/eowDpRvzbBLXkHdYUsfebTYzk9SR_1798094691514` created and success alert shown, but own table reads only `bugReports` so item absent (`BUG-009`, `84`/`85`) | FAIL – Broken |
| Voting | `/voting` | View & vote `QA_TEST_POLL_001?` | Clicked `Option A`; checked `polls/{id}/votes/{empUid}` | Vote recorded once and counted | `votes/eowDpRvzbBLXkHdYUsfebTYzk9SR` created (`option: Option A`), `totalVotes: 1` (`86`/`87`) | PASS – Fully Working |
| Voting | `/voting` (desktop) | Create Voting button RBAC | Checked desktop buttons | Desktop create control hidden for Employee | `Create Voting` absent on desktop (`hasCreateButton: false`) | PASS – Fully Working |
| Voting | `/voting` (mobile) | Floating Create Voting FAB RBAC | Set viewport 390×844, clicked `button[aria-label="Create Voting"]` | Create poll form unavailable to Employee | Create Voting / Question / Options / Create Poll form opened (`BUG-002`, `104-emp-mobile-voting-create.png`) | FAIL – Broken |

## 3. Employee End-to-End Workflow Results

| Workflow | Evidence | Result |
|---|---|---|
| Event created by HR → visible to Employee | `81-emp-dashboard.png`, `customEvents/2026-12-28_QA_TEST_EVENT_001` | **PASS – Fully Working** |
| Attendance check-in/out → HR report | No punch UI in `src/`; `/attendance` shows no records | **NOT IMPLEMENTED** |
| Leave `QA_TEST_LEAVE_001` submitted → HR accepted → Employee sees `Accepted` + comment | `leaveManage/{uid}_2026-12-29`, `attendanceSummary/{uid}_2026-12`, `82`/`83`/`94` | **PARTIAL – Partially Working** (email notification failed) |
| HR assigned `QA_TEST_TASK_001` → Employee status update | `tasks/NeTPRwFYj9BdaO6IOrhD`, `88-emp-tasks.png` | **PARTIAL – Partially Working** (update control absent) |
| Complaint `QA_TEST_COMPLAINT_001` → HR resolved | `complaints/..._1798094691514` `resolved`, `85`/`93` | **PARTIAL – Partially Working** (employee listing mismatch) |
| Poll vote + chat message | `polls/X4QdLnMXBsgj6NZNK92N/votes/{uid}`, `globalChats/globalRoom/messages/8e3OrZzwz2KRJZSzY74Q` | **PASS – Fully Working** |

## 4. Employee-Specific Defects

| Bug ID | Severity | Summary |
|---|---|---|
| BUG-001 | Critical | Employee created and deleted Org Chart nodes |
| BUG-002 | High | Employee opened Create Poll form via mobile FAB |
| BUG-005 | High | No check-in/check-out capture |
| BUG-009 | Medium | Submitted complaint absent from "Your Bug Reports" |
| BUG-010 | Medium | No task status update/comment controls |
| BUG-011 | Medium | Chatbot cannot answer standard HR policy question |
| BUG-013 | Low | Personal HR dashboard widgets absent |
| BUG-016 | High | Employee opened HR New Project creation form |

## 5. Verdict

Employee route gating and core participation flows (leave submission, voting, chat, viewing assigned tasks/events) work and persist in Firestore. However, critical data-layer authorization failures (BUG-001, BUG-002, BUG-016), missing attendance capture (BUG-005), and broken task/complaint loops mean the Employee experience is **PARTIAL – Partially Working** and cannot be trusted for multi-user deployment until security rules and core workflows are repaired.
