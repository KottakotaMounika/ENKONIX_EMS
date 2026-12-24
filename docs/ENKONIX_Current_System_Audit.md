# ENKONIX EMS — Current System Audit

**Audit Date:** December 24, 2026  
**Repository:** `D:\ENKONIX_EMS`  
**Audit Scope:** Full read-only source-code inspection (no code modified, no deployments made, no credentials exposed).

## 1. Executive Summary

ENKONIX EMS is a **React 18 + Vite 5 + TypeScript + Tailwind CSS + Firebase (Auth & Cloud Firestore)** web application (`package.json` name: `startup-project-management`). It covers core employee administration, attendance tracking, geolocation/IP configuration, shift assignment, leave requests/approvals, payroll/payslip PDF generation, org chart management, tasks/projects/calendar, polling/voting, complaint/bug reporting, internal chat/meetings, FAQ-based chatbot, and an **AI Analytics Dashboard** (`src/components/ai/`).

**Critical Audit Findings:**
1. **No Real AI/LLM Integration Exists:** Despite `docs/AI_FEATURES_README.md` and `src/components/ai/*` describing AI-powered predictions, `package.json` contains **zero** AI/LLM SDKs (`@google/generative-ai`, `openai`, `@anthropic-ai/sdk`, etc.). `src/lib/aiUtils.ts` (1,444 lines) uses **deterministic heuristics and `Math.random()` mocks** (e.g., `marketAverage` at line 220; `projectParticipation` and `feedbackScore` at lines 557–558). `src/pages/Chatbot.tsx` performs **keyword matching** against the Firestore `faq` collection.
2. **Firestore Security Rule Gaps (`firestore.rules`):**
   - Line 104–106 contains an overly permissive catch-all rule: `match /{document=**} { allow read, write: if isSignedIn(); }`. Any authenticated user can read or write any unlisted collection.
   - **Collection Name Mismatch:** `LeaveRequestPage.tsx`, `LeaveApprovalPage.tsx`, `Layout.tsx`, and `aiUtils.ts` use `leaveManage`, while `firestore.rules` line 92 secures `leaveRequests`. Consequently, `leaveManage` falls through to the catch-all rule!
   - **Hardcoded Admin Email:** `hr@enkonix.in` is hardcoded as `super_admin` in both `src/lib/rbac.ts` (line 171) and `firestore.rules` (line 16).
3. **Hardcoded Client Config:** `src/lib/firebase.ts` embeds the Firebase client configuration directly in source code (values intentionally omitted from this report). Recommended to move to Vite environment variables (`import.meta.env.VITE_*`).
4. **No Dedicated Backend / Cloud Functions:** There is no `functions/` directory or server-side API layer. All business logic, payroll math, leave approval checks, and "AI" analytics run directly in the browser.

## 2. Technology Stack (`package.json`)

| Layer | Technology | Version |
|---|---|---|
| Frontend Framework | React | `^18.3.1` |
| Build Tool | Vite | `^5.4.2` |
| Language | TypeScript | `^5.5.3` |
| Styling | Tailwind CSS | `^3.4.17` |
| State Management | Zustand (`authStore.ts`, `themeStore.ts`) | `^4.5.2` |
| Data Fetching | React Query | `^3.39.3` |
| Routing | React Router DOM | `^6.22.2` |
| Backend / DB / Auth | Firebase (Auth + Cloud Firestore) | `^10.8.0` |
| Charts | Chart.js / Recharts | `^4.5.0` / `^3.0.2` |
| Calendars | FullCalendar / react-big-calendar / react-calendar | `^6.1.18` / `^1.19.4` / `^6.0.0` |
| Org Chart | react-organizational-chart + custom SVG | `^2.2.1` |
| PDF & Excel Export | jsPDF + jspdf-autotable / html2canvas / xlsx | `^3.0.1` / `^0.18.5` |
| Email | emailjs-com | `^3.2.0` |
| Testing | Playwright (`@playwright/test`) + `node --test` | `^1.66.1` |

## 3. User Roles & RBAC (`src/lib/rbac.ts`)

Canonical roles defined in `src/lib/rbac.ts` (line 1):
- `super_admin` (also forced for hardcoded email `hr@enkonix.in`): Full access to all 25 permissions including `admin:setup`, `settings:manage`, `office_ip:manage`.
- `admin`: Same 25 permissions as `super_admin`.
- `hr`: 22 permissions (excludes `office_ip:manage`, `settings:manage`, `admin:setup`).
- `manager` (aliases `project_manager`, `team_lead` via `normalizeRole()`): 13 permissions including `leave:approve`, `complaints:manage`, `ai:view`.
- `employee`: 10 permissions (`dashboard:view`, `orgchart:view`, `payslip:view_own`, `attendance:view`, `leave:request`, `chat:access`, `device:check`, `chatbot:use`, `complaints:submit`, `voting:participate`).

**Note:** `src/lib/firebase.ts` lines 62–74 define a wider `ROLES` enum (`developer`, `designer`, `qa`, `marketing`, `sales`, `member`), all of which normalize to `employee` in `src/lib/rbac.ts`.

## 4. Module Implementation Audit

| # | Module | Key Source Files | Status | Key Findings |
|---|---|---|---|---|
| 1 | Authentication & Login | `src/pages/Login.tsx`, `src/store/authStore.ts` | Fully Implemented | Firebase Email/Password auth, password reset, login device logging (`loginLogs`). |
| 2 | User Registration / Admin Setup | `src/pages/AdminSetup.tsx`, `src/pages/ManageEmployes.tsx` | Partially Implemented | No self-registration; admin/HR create users via client SDK (secondary app pattern). `AdminSetup` warning notes it should be removed/secured after first use. |
| 3 | RBAC | `src/lib/rbac.ts`, `src/App.tsx`, `firestore.rules` | Implemented with Bugs | Frontend route guards work well, but `firestore.rules` has a catch-all rule and hardcoded email. |
| 4 | Employee Management | `src/pages/ManageEmployes.tsx`, `src/pages/UserManagement.tsx` | Fully Implemented | CRUD against `employees` collection. Typo in filename `ManageEmployes.tsx`. |
| 5 | Employee Profiles | `src/pages/ManageEmployes.tsx` | Partially Implemented | Basic profile fields exist; no full self-service document vault or profile edit workflow. |
| 6 | Department & Designation | `src/lib/firebase.ts`, `ManageEmployes.tsx` | Partially Implemented | Hardcoded `DEPARTMENTS` constant in `firebase.ts`; no dedicated dynamic CRUD UI. |
| 7 | Onboarding / Offboarding | `ManageEmployes.tsx` | Not Implemented | No structured checklist, e-sign, document collection, or exit workflow. Only a 30-day filter in `AIEmployeePanel`. |
| 8 | Attendance Management | `src/pages/Attendance.tsx`, `src/utils/attendanceUtils.ts` | Fully Implemented | Work logs, monthly summaries (`attendanceSummary`), Recharts visualizations, PDF export. |
| 9 | Check-in/out & Geolocation | `src/pages/Dashboard.tsx`, `src/pages/WorkLocationAssignment.tsx`, `src/pages/OfficeIPConfig.tsx` | Partially Implemented | Supports location/IP assignment (`geoAssignments`, `officeNetwork`). No biometric/facial verification or mobile app. |
| 10 | Shift Management | `src/pages/ShiftAssign.tsx` | Fully Implemented | Shift assignment stored in `shiftAssignments`. |
| 11 | Leave Management & Approval | `src/pages/LeaveRequestPage.tsx`, `src/pages/LeaveApprovalPage.tsx` | Implemented with Bugs | Full UI and rule-based recommendation exist, but writes to `leaveManage` while `firestore.rules` guards `leaveRequests`. |
| 12 | Payroll, Salary & Payslips | `src/pages/SalaryForm.tsx`, `src/pages/GeneratePayslip.tsx`, `src/pages/UserPayslip.tsx` | Partially Implemented | Client-side salary calculation & PDF payslip generation (`jsPDF`, `html2canvas`). No statutory tax filing, automated bank payout, or server-side validation. |
| 13 | Task & Project Management | `src/pages/Tasks.tsx`, `src/pages/Projects.tsx` | Partially Implemented | Basic task/project tracking; lacks Gantt, dependencies, billable timesheets. |
| 14 | Calendar & Events | `src/pages/Calendar.tsx`, `src/hooks/useCalendarInfo.ts` | Fully Implemented | FullCalendar integration with local India holiday list in `Dashboard.tsx`. |
| 15 | Notifications | `src/components/Layout.tsx` | Partially Implemented | Real-time Firestore listener for `notifications`, polling every 30s for `leaveManage` & `complaints`. External audio URL for chime. |
| 16 | Internal Chat & Meetings | `src/pages/ChatMeetingPage.tsx` | Partially Implemented | Basic chat/meeting page; not enterprise-grade video/voice conferencing. |
| 17 | Organization Chart | `src/pages/OrgChart.tsx` | Fully Implemented | Doubly-linked list tree stored in `orgChart`, SVG connectors, zoom, expand/collapse. |
| 18 | Device Check | `src/pages/CheckDevice.tsx` | Fully Implemented | Client device inspection utility. |
| 19 | Polls & Voting | `src/pages/Voting.tsx`, `src/hooks/usePolls.ts` | Fully Implemented | Firestore `polls` + `votes` subcollection with rule enforcement. |
| 20 | Complaints / Bug Reports | `src/pages/ComplaintManagement.tsx`, `src/pages/BugReportPage.tsx` | Fully Implemented | Submit and manage complaints/bugs. |
| 21 | Chatbot & FAQ | `src/pages/Chatbot.tsx`, `src/pages/FaqAdmin.tsx` | Partially Implemented | Keyword matching against `faq` collection; HTML sanitized with `DOMParser`. No LLM, no RAG, no user-context queries. |
| 22 | AI Analytics Dashboard | `src/components/ai/*.tsx`, `src/lib/aiUtils.ts` | UI Only (Mock/Heuristic) | 10 UI components + 13 heuristic functions using `Math.random()`. Zero real ML or LLM models. |
| 23 | Performance / LMS / Recruitment | — | Not Implemented | No appraisal cycles, OKRs, 360 feedback, LMS courses, or ATS/resume pipeline. |
| 24 | Audit Logs | `loginLogs` only | Partially Implemented | Login events recorded in `loginLogs`, but no comprehensive immutable HR/admin audit trail. |
