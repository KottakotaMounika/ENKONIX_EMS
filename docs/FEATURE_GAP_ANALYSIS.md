# ENKONIX EMS vs. Zoho People — Feature Gap Analysis

**Date:** December 24, 2026

## 1. Category 1: Already Available in ENKONIX (Verified)
- Authentication & password reset (`Login.tsx`, `authStore.ts`)
- Employee CRUD & search (`ManageEmployes.tsx`, `UserManagement.tsx`)
- Attendance tracking, work logs, monthly summary & PDF export (`Attendance.tsx`)
- Shift assignment (`ShiftAssign.tsx`)
- Work location & Office IP config (`WorkLocationAssignment.tsx`, `OfficeIPConfig.tsx`)
- Organization chart (`OrgChart.tsx`)
- Polls & voting (`Voting.tsx`, `usePolls.ts`)
- Complaints / bug reporting (`ComplaintManagement.tsx`, `BugReportPage.tsx`)
- Calendar & holiday display (`Calendar.tsx`, `Dashboard.tsx`)
- Device inspection (`CheckDevice.tsx`)

## 2. Category 2: Available but Require Improvement
- **RBAC & Firestore Rules:** Fix catch-all rule in `firestore.rules`, fix `leaveManage` vs `leaveRequests` mismatch, remove hardcoded `hr@enkonix.in` email, move Firebase config to env vars.
- **Payroll & Payslips:** Move calculations from client-side (`GeneratePayslip.tsx`) to secure Cloud Functions; add statutory tax compliance and automated disbursement workflows.
- **Chatbot & FAQ:** Upgrade keyword matching (`Chatbot.tsx`) to a secure RAG + tool-calling AI HR assistant backed by Cloud Functions.
- **AI Analytics Dashboard:** Replace `Math.random()` mocks and hardcoded heuristics in `src/lib/aiUtils.ts` with real statistical/ML pipelines and LLM-powered summaries.
- **Notifications:** Replace 30s polling and external audio URL in `Layout.tsx` with push notifications (FCM) and event-driven Cloud Functions.
- **Employee Profiles & Departments:** Replace hardcoded `DEPARTMENTS` constant with dynamic Firestore CRUD; add employee self-service profile editing.

## 3. Category 3: Missing Features to Be Developed
| Priority | Missing Feature | Zoho People Equivalent |
|---|---|---|
| Critical | Structured Onboarding & Offboarding Workflows | Native Onboarding/Offboarding |
| Critical | Document Management Vault & E-Signatures | Document Management |
| Critical | Leave Policies, Accruals & Multi-Level Approvals | Leave Management |
| High | Performance Management (OKRs, 360° Feedback, Appraisals) | Performance Module |
| High | Attendance Regularization & Biometric/Mobile GPS App | Attendance + Kiosk + Mobile |
| High | HR Help Desk (Ticketing + SLA Tracking) | Case Management |
| High | Comprehensive Immutable Audit Trail | Enterprise Audit Logs |
| Medium | Recruitment / ATS & Resume Screening | Zoho Recruit Integration |
| Medium | Learning Management System (LMS) | LMS Module |
| Medium | Custom Report Builder & BI Dashboards | Zoho Analytics Integration |
| Medium | Native Mobile App (iOS/Android) | Zoho People Mobile |
| Low | Expense Management & Travel Requests | Zoho Expense Integration |
