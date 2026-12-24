# 02 - Zoho People Feature Comparison

**Date:** 2026-12-24  
**Comparison basis:** ENKONIX EMS source audit (`D:\ENKONIX_EMS`) vs current Zoho People official product pages/docs.  
**Important notes:** Zoho People is a mature commercial suite; capabilities vary by **plan, region, add-on, and integration** (e.g., Zoho Payroll, Zoho Expense, Zoho Recruit, Zoho Sign). This matrix marks items as **Native / Integration / Plan-dependent / Unverified** where relevant. No Zoho features were invented; unconfirmed details are labeled.

## Official Zoho Sources (reviewed)

- Zoho People features overview: https://www.zoho.com/people/features.html
- Zoho People product page: https://www.zoho.com/people/hr-software.html
- Employee management: https://www.zoho.com/people/employee-management-system.html
- Attendance management: https://www.zoho.com/people/attendance-management-system.html
- Leave/time-off management: https://www.zoho.com/people/leave-management-system.html
- Performance management: https://www.zoho.com/people/performance-management-system.html
- Timesheets: https://www.zoho.com/people/employee-timesheet-software.html
- HR help desk (case management): https://www.zoho.com/people/hr-helpdesk-software.html
- Payroll overview (integration-led): https://www.zoho.com/people/hr-payroll-software.html
- Security & privacy: https://www.zoho.com/people/security-and-privacy.html (referenced for security/compliance positioning; detailed controls may be plan/config dependent)

## Status Legend

- **Available** = implemented and usable in code evidence
- **Partial** = present but incomplete/limited/manual/not end-to-end
- **Missing** = not found
- **Buggy/Risky** = present but has material defect/risk
- **Unverified** = cannot confirm from source/evidence

## Detailed Comparison Matrix

| Category | Zoho People (official capability; type) | ENKONIX EMS (evidence) | Status | Gap / Notes | Priority |
|---|---|---|---|---|---|
| Employee database | Centralized employee DB, profiles, directory, bulk import/sync options (Native; some syncs integration) | `employees` collection CRUD (`ManageEmployes`, `UserManagement`) | Partial | Basic records exist; no robust import/sync, audit history, custom fields builder, document vault. | P1 |
| Employee self-service profile | Employee self-service/Spaces style portal (Native) | `/UserPayslip`, `/leave-request`, `/bug-report`, profile basics in store | Partial | ESS is scattered; no unified employee profile/requests hub. | P1 |
| Role-based access control | Roles/permissions/admin controls (Native; depth plan-dependent) | `rbac.ts`, `ProtectedRoute`, nav filtering | Partial / Risky | Client-side RBAC exists but Firestore catch-all rule undermines it. | P0 |
| Org structure | Org chart/organization structure support (Native) | `/org-chart` Firestore CRUD tree | Partial | Visual/basic CRUD; no positions/headcount planning/approval workflows. | P2 |
| Attendance capture | Web/mobile check-in, IP/geo restrictions, facial recognition, kiosk, biometric integrations (Native + Integrations/plan-dependent) | Attendance logs/summary views; geo assignments exist; device logs exist | Missing/Partial | No employee check-in/out capture flow; no biometric/kiosk/facial recognition; geo policy not enforced at punch time. | P0 |
| Shift scheduling | Shift management/scheduling (Native) | `/ShiftAssign` date-range assignment | Partial | Basic assignment only; no rotations, swap requests, OT rules, coverage planning. | P1 |
| Leave/time-off | Custom leave policies, accruals, approvals, calendar sync, reports, mobile (Native; calendar sync integration) | `/leave-request`, `/LeaveApprovalPage`, `leaveManage` | Partial | Basic request/approve flow; no configurable policy engine/accruals/holidays by location/calendar sync. | P1 |
| Attendance regularization | Regularization/missed entries (Native) | Not found | Missing | No regularization requests/approval trail. | P1 |
| Timesheets/projects | Timesheets, jobs/projects/clients, billing, approvals, reports (Native; billing integrations) | `/projects`, `/tasks`, calendar; no timesheet module | Partial/Missing | Project/task basics exist; no employee timesheets, billable hours, approvals. | P2 |
| Payroll | Payroll processing/compliance via Zoho Payroll / integrations by region (Integration/region-dependent) | Salary form + payslip generation/PDF + salaryDetails storage | Partial | Payroll calculator only; no statutory compliance, pay runs, approvals, bank payouts, tax filings. | P0 |
| Expense/travel | Zoho Expense integration (Integration) | Not found | Missing | No expense claims/reimbursements/travel workflows. | P2 |
| Recruitment/ATS | Recruitment via Zoho Recruit/ATS capabilities (Integration/product suite) | Not found | Missing | No candidates/jobs/offers pipeline. | P2 |
| Onboarding | Structured onboarding workflows (Native) | No onboarding module; basic employee add only | Missing | No task lists/e-sign/document collection/probation workflows. | P2 |
| Performance management | Goals/KRAs, continuous reviews, 360 feedback, appraisals, 9-box, reports (Native) | AI performance predictor panel only | Missing | No goals/reviews/appraisal cycles/feedback workflows. | P1 |
| LMS/training | LMS/courses/training management (Native) | Not found | Missing | No courses, enrollments, assessments, or training records. | P3 |
| HR case/help desk | HR help desk/categories/SLAs/agents/knowledge base (Native) | Complaints/bug report + FAQ admin/chatbot | Partial | Ticketing is basic; no SLA, categories/agents, KB workflow, CSAT. | P2 |
| Document management | Centralized docs, templates, e-sign, secure sharing (Native; e-sign integration) | Not found (no storage rules/module) | Missing | No employee document vault, templates, e-sign, expiry tracking. | P1 |
| HR letters/templates | Document generation/templates (Native) | Payslip PDF only | Partial | Only payslip output; no offer/confirmation/experience letters. | P2 |
| Announcements/communication | Feeds/announcements/collaboration (Native) | Chat + notifications bell | Partial | Chat exists; no formal announcements, acknowledgement, targeting. | P2 |
| Surveys/engagement | eNPS/engagement surveys (Native) | Polls/voting only | Partial | Polls are basic; no survey builder/eNPS/anonymous analytics. | P3 |
| Analytics & reports | Standard/custom reports, dashboards, advanced analytics (Native/plan-dependent) | Dashboard charts + CSV/PDF exports in some pages | Partial | Operational dashboards exist; no custom report builder/scheduled reports. | P1 |
| Workflow automation | Blueprints/workflows/alerts/custom functions (Native/plan-dependent) | No workflow engine | Missing | Automations are mostly manual; no approvals builder/escalations/webhooks. | P0 |
| Mobile app | Native Android/iOS apps (Native) | Responsive web only | Missing | No native mobile app/offline/push-native experience. | P2 |
| Integrations | Marketplace/Zoho suite/third-party integrations (Native ecosystem + integrations) | Firebase only; Nominatim/Dicebear links | Missing | No payroll/SSO/calendar/accounting/Slack/Teams/biometric integrations. | P1 |
| Security & compliance | Security/privacy controls, auditability, enterprise controls (Native/plan-dependent; Unverified depth) | Firebase Auth + rules (weak) + client RBAC | Buggy/Risky | Catch-all Firestore rule is critical; no SSO/MFA policy/audit logs/data residency controls visible. | P0 |
| AI capabilities | Zia/AI assistance across HR (Native, plan/region-dependent) | Heuristic AI Dashboard + rule-based chatbot | Partial | AI is prototype/heuristic with simulated values; no LLM assistant, governance, or HR actioning. | P2 |

## Gap Analysis Summary

### Where ENKONIX is strong (relative to stage)
- Broad module footprint for an MVP (leave, attendance views, payroll payslip generation, shifts/geo assignment, chat, org chart, polls, complaints).
- Basic RBAC model and route protection are present.
- Existing automated tests for RBAC and attendance math provide a baseline.

### Critical gaps vs Zoho People
- **Security/governance:** Firestore rules allow broad signed-in access; no audit-grade controls.
- **Core HR operations depth:** no true attendance capture, leave policy engine, payroll compliance, workflow automation.
- **Enterprise features:** no integrations, recruitment/onboarding/performance/LMS/document management/mobile apps.
- **AI maturity:** no production AI assistant/actions; current "AI" uses heuristics and some simulated inputs.

## Recommended Priorities (P0-P3)

- **P0 (immediate):** Fix Firestore rules/RBAC enforcement, add audit logs, secure admin flows, define data model consistency.
- **P1 (next):** Real attendance capture + regularization, leave policy engine, document management, analytics/reporting foundation, integration strategy, harden payroll data flow.
- **P2:** Performance/appraisals, onboarding, help desk SLAs, timesheets, announcements, mobile strategy, workflow builder.
- **P3:** LMS, advanced engagement surveys, advanced AI copilots and predictive features with governance.
