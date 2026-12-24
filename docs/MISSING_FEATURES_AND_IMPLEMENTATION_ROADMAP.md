# ENKONIX EMS – Missing Features & Implementation Roadmap (Live QA + Zoho People Benchmark)

**Date:** 2026-12-24  
**Evidence base:** Interactive browser QA (`docs/QA_AUDIT_REPORT.md`, `docs/HR_FUNCTIONAL_TEST_REPORT.md`, `docs/EMPLOYEE_FUNCTIONAL_TEST_REPORT.md`, `docs/ROLE_PERMISSION_AUDIT.md`, `docs/BUG_REPORT.md`) and official Zoho People benchmark documentation (`docs/02_ZOHO_PEOPLE_FEATURE_COMPARISON.md`, `docs/03_EMS_IMPROVEMENT_ROADMAP.md`).  
**Classification legend:** `NOT IMPLEMENTED` / `FAIL – Broken` / `PARTIAL – Partially Working` / `BLOCKED / NOT VERIFIED` (as observed in live QA).

---

## 1. Live-QA Confirmed Missing or Broken Capabilities

| # | Area | Expected capability | QA-observed status | Evidence | Priority |
|---|---|---|---|---|---|
| M-01 | Security / RBAC | Server-enforced least-privilege Firestore rules + role claims | `FAIL – Broken` (catch-all signed-in read/write; Employee mutated Org Chart) | BUG-001, BUG-003, BUG-002, BUG-016 | **P0** |
| M-02 | Onboarding / Auth | New employee gets usable initial credential + `users/{uid}` role doc + first-login flow | `FAIL – Broken` (`users/{uid}` 404; random temp password never shown) | BUG-004 | **P0** |
| M-03 | Attendance capture | Employee check-in/check-out with timestamp, geo/IP validation, sessions, exceptions | `NOT IMPLEMENTED` (no punch control in `src/`) | BUG-005; `/attendance` read-only | **P0** |
| M-04 | Leave workflow polish | Employee notification on approval/rejection, persisted comment, atomic working-day validation | `PARTIAL – Partially Working` | BUG-006, BUG-007 | **P1** |
| M-05 | Task execution | Employee can change task status (In Progress/Completed) and add comments; due-date reminders | `NOT IMPLEMENTED` | BUG-010; `/tasks` has only `New Task` | **P1** |
| M-06 | Complaints / Helpdesk | Submitted complaint visible to employee; ticket status/SLA/assignment/threads | `PARTIAL – Partially Working` | BUG-009; `complaints` vs `bugReports` mismatch | **P1** |
| M-07 | Employee Dashboard | Personal Leave Balance, Pending Tasks, Assigned Projects, Announcements, Recent Activities | `NOT IMPLEMENTED` | BUG-013; `Dashboard.tsx` | **P1** |
| M-08 | HR Dashboard | Total Employees, Active Employees, Department Statistics, Leave Statistics, Recent Activities | `NOT IMPLEMENTED` | BUG-013; `rbac-extra-results.json` | **P1** |
| M-09 | Settings / Access Control | Accurate role listing, working role/department assignment, audit log, password update | `FAIL – Broken` / `BLOCKED / NOT VERIFIED` | BUG-012; `101-hr-settings-access.png` | **P1** |
| M-10 | Payroll / Payslip | Persisted salary revisions, downloadable PDF payslip, employee-specific My Payslip header, statutory compliance | `PARTIAL – Partially Working` / `FAIL – Broken` | BUG-008; no `salaryDetails` written on preview | **P1** |
| M-11 | Chatbot / Knowledge base | Grounded policy answers (RAG over HR docs), FAQ admin management, escalation | `PARTIAL – Partially Working` | BUG-011 ("Sorry, I don't understand that yet.") | **P2** |
| M-12 | AI Analytics credibility | Deterministic, explainable metrics; remove `Math.random` simulated values; label prototypes | `PARTIAL – Partially Working` | `99-hr-ai-analytics.png`; `src/lib/aiUtils.ts` | **P2** |
| M-13 | UI integrity | Fix UTF-8 mojibake in labels, React Router future-flag warnings | `PARTIAL – Partially Working` | BUG-014, BUG-015 | **P2** |
| M-14 | WorkLocation / Shift / Office IP persistence | Interactive save + conflict/validation checks for geo-fence, shifts, IP allow-list | `BLOCKED / NOT VERIFIED` (not mutated in QA) | `97`/`inventory.txt`; collections empty | **P2** |
| M-15 | Project CRUD depth | Edit/delete project, task status lifecycle, time tracking, milestones | `BLOCKED / NOT VERIFIED` / `NOT IMPLEMENTED` | `Projects.tsx`, `Tasks.tsx` | **P2** |

---

## 2. Strategic Gaps vs Zoho People (Source Benchmark)

Official Zoho People evidence: `https://www.zoho.com/people/features.html`, `/hr-software.html`, `/employee-management-system.html`, `/attendance-management-system.html`, `/leave-management-system.html`, `/performance-management-system.html`, `/employee-timesheet-software.html`, `/hr-helpdesk-software.html`, `/hr-payroll-software.html`.

| Domain | ENKONIX EMS today | Zoho People benchmark | Gap severity |
|---|---|---|---|
| Security & compliance | Client-side RBAC; catch-all Firestore rule; no audit trail | Role/admin controls, security & privacy program, auditability | **Critical** |
| Time, Attendance & Timesheets | Read-only report; no check-in/out, geo-fence enforcement, kiosk/biometric, timesheets | Web/mobile clock-in, geo/IP/kiosk/biometric, timesheets, approvals | **High** |
| Leave Management | Simple request/approve; manual carry-forward update | Configurable leave types/policies, accruals, holiday calendars, encashment, reports | **High** |
| Payroll | Salary calculator + payslip preview; not compliant | Payroll via Zoho Payroll/integration, statutory filings (region-dependent) | **High** |
| Hire-to-Retire | Employee record CRUD (broken onboarding); no recruitment/onboarding checklist, docs, exit | Recruitment, onboarding, document management, offboarding | **High** |
| Performance & Goals | Heuristic "Performance Predictor" only | Goal setting, appraisals, 360° feedback, competency tracking | **Medium** |
| Workflow Automation | Page-level manual actions | Configurable multi-step workflows, alerts, approval chains, custom services | **High** |
| HR Helpdesk | Complaints/bugReports tables | Ticket queues, SLA, assignment, self-service portal | **Medium** |
| Mobile & Integrations | Responsive web only; no native app or enterprise connectors | Native iOS/Android + broad Zoho/third-party ecosystem | **Medium** |
| AI | Keyword FAQ chatbot + heuristic panels with simulated values | Zia AI across HR processes (plan/region-dependent) | **Medium** |

---

## 3. Phased Implementation Roadmap

### Phase 0 – Security & Data Integrity (P0, 1–3 weeks) — **Release blocker**

1. **Replace `firestore.rules` catch-all** with explicit per-collection rules driven by custom auth claims (`role`, `department`, `uid`) set only by trusted server code (Cloud Functions/Admin SDK). Remove `match /{document=**} { allow read, write: if isSignedIn(); }`.
2. **Add UI + data guards** to `OrgChart.tsx` (view for employee; mutate for admin/hr), `Voting.tsx` (hide mobile Create Voting FAB for employees), `Projects.tsx` (hide New Project), `ChatMeetingPage.tsx` (server-checked Clear History), `LeaveApprovalPage.tsx`.
3. **Fix onboarding (`ManageEmployes.tsx`)**: create `users/{uid}` with normalized role atomically via Cloud Function/transaction, generate or accept an initial password with forced reset, display or deliver credentials securely, and handle `sendPasswordResetEmail` errors visibly.
4. **Add audit logging** for role changes, approvals, payroll/salary edits, and org-chart mutations (append-only `auditLogs` collection, writable only by server).
5. **Verification:** Re-run RBAC Playwright suite plus direct signed-in REST write attempts against restricted collections; all unauthorized writes must fail with `PERMISSION_DENIED`.

### Phase 1 – Core Operational Workflows (P1, 3–6 weeks)

1. **Attendance capture:** Check-in/check-out UI with server timestamp, office IP / geo-fence / WFH validation, break/session accounting, manual correction request, and reconciliation into `attendance` + `attendanceSummary`.
2. **Leave engine:** Policy configuration (types, accrual, carry-forward caps, holiday calendar), atomic validation-before-write for working days, notification fan-out (in-app + email where configured), and balance ledger.
3. **Task lifecycle:** Employee status transitions, comments/attachments, watchers, due-date reminders, and HR/manager progress reporting.
4. **Complaints / HR Helpdesk:** Unify `complaints` and `bugReports` read paths, add ticket state machine, assignment, SLA, and resolution comments visible to submitter.
5. **Employee & HR dashboards:** Add the missing summary/statistics cards derived from Firestore aggregates (not hardcoded), personal leave balance, pending tasks, announcements, and recent activity feed.
6. **Settings Access Control & My Payslip:** Bind real role/department values, persist changes with audit, fix employee-record lookup so HR accounts get an appropriate empty state, and remove hardcoded `hr@enkonix.in` display.

### Phase 2 – HR Suite Depth & Trustworthy AI (P2, 6–12 weeks)

1. **Payroll compliance:** Persisted salary revisions, PDF generation with statutory components, approval workflow, and region-specific compliance review (or documented integration boundary with a compliant payroll provider).
2. **Workflow builder:** Declarative approval chains and alerts for onboarding, leave, shift changes, and expenses.
3. **Performance, documents & self-service:** Goals/appraisals, employee document vault, onboarding/offboarding checklists, and policy knowledge base.
4. **AI hardening:** Replace simulated/random values with explainable aggregates, ground FAQ chatbot in versioned HR policy documents (RAG), add confidence + human escalation, and label all experimental insights.
5. **UI hygiene & mobile parity:** Fix mojibake source encoding, enable React Router v7 future flags, and align mobile/desktop RBAC controls.

### Phase 3 – Scale & Ecosystem (P3, 3–6 months)

1. Native/mobile-first PWA with authenticated offline-safe attendance capture.
2. Enterprise integrations (calendar, identity provider/SSO, payroll, HRIS export/API) with least-privilege scopes.
3. Load/performance testing, backup/restore, disaster recovery, and formal security review before production.

---

## 4. Acceptance Criteria for Release Readiness

- **Zero** unauthorized cross-role reads/writes in direct Firestore REST tests for Employee and Manager tokens.
- **100%** of End-to-End Workflows 1–6 pass with persisted Firestore state and visible refresh results.
- Newly added employee can log in with a documented credential path and receives `users/{uid}` role document.
- Employee can check in/out, submit leave and tasks, and see approved status/comment without HR manual intervention.
- Zero uncaught page errors and zero corrupted UI labels in Chromium regression pass.
- Evidence folder updated with fresh screenshots + `workflow-results.json` showing all `PASS – Fully Working`.

## 5. Related Documents

- `docs/QA_AUDIT_REPORT.md` – main evidence-based QA matrix (sections A–H)
- `docs/HR_FUNCTIONAL_TEST_REPORT.md`, `docs/EMPLOYEE_FUNCTIONAL_TEST_REPORT.md`
- `docs/ROLE_PERMISSION_AUDIT.md`, `docs/BUG_REPORT.md`
- `docs/02_ZOHO_PEOPLE_FEATURE_COMPARISON.md`, `docs/03_EMS_IMPROVEMENT_ROADMAP.md`, `docs/05_EXECUTIVE_SUMMARY.md`
