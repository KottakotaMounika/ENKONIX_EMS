# ENKONIX EMS — Bug Fix Tracker

**Date:** December 24, 2026  
**Baseline:** 16 bugs from `docs/BUG_REPORT.md`

| Bug ID | Severity | Status | Fix / Current State |
|---|---|---|---|
| BUG-001 | Critical | Fixed (Pending E2E rerun) | `OrgChart.tsx` guarded with `orgchart:edit` + `firestore.rules` `write: if isAdmin()` |
| BUG-002 | High | Fixed (Pending E2E rerun) | `Voting.tsx` checks `voting:manage` + `firestore.rules` `create, delete: if isAdmin()` |
| BUG-003 | Critical | Fixed (Pending emulator rule test) | Catch-all rule removed from `firestore.rules`; explicit default-deny rules added |
| BUG-004 | High | Fixed (Pending E2E rerun) | `employeeOnboarding.ts` atomically writes `employees`, `users`, `chatDirectory`, `onboarding`, `auditLogs` with Auth rollback |
| BUG-005 | High | Fixed (Pending E2E rerun) | `attendancePunch.ts` implements `checkIn` / `checkOut` / `getTodayPunch` with `serverTimestamp()` |
| BUG-006 | Medium | Open / Verify | Verify leave approval email lookup and notification delivery in `LeaveApprovalPage.tsx` |
| BUG-007 | Medium | **Fixed (This Session)** | Moved `isWorkingDay(date)` validation before `updateDoc` in `src/pages/LeaveApprovalPage.tsx` |
| BUG-008 | Medium | **Fixed (This Session)** | Removed duplicate `toast.error("Employee record not found")` on missing employee lookup in `src/pages/UserPayslip.tsx`; sets `employee` to `null` cleanly |
| BUG-009 | Medium | Verified Fixed in Code | `src/pages/BugReportPage.tsx` now subscribes to both `bugReports` and `complaints` collections |
| BUG-010 | Medium | In Progress | `Tasks.tsx` updated with `canManageTasks`, comments, and status updates; verify Employee workflow |
| BUG-011 | Medium | Open / Deferred | Chatbot remains FAQ keyword-based; real RAG requires Cloud Functions + LLM API key |
| BUG-012 | Medium | Open / Verify | Verify `Settings.tsx` Access Control role binding |
| BUG-013 | Low | Open / Verify | Verify Admin/Employee dashboard summary cards in `Dashboard.tsx` |
| BUG-014 | Low | Open / Verify | Complete UTF-8 cleanup across remaining pages |
| BUG-015 | Low | **Fixed (This Session)** | Added `future={{ v7_startTransition: true, v7_relativeSplatPath: true }}` to `<BrowserRouter>` in `src/main.tsx` |
| BUG-016 | High | Fixed (Pending E2E rerun) | `Projects.tsx` guarded with `project:manage` + `firestore.rules` `write: if isAdmin()` |
