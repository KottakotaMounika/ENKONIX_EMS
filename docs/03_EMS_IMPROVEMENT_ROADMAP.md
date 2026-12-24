# 03 - EMS Improvement Roadmap

**Date:** 2026-12-24  
**Scope:** Product/architecture roadmap to evolve ENKONIX EMS from MVP to a Zoho-People-class HRMS.  
**Constraint:** Recommendations only; no application code/config changes made during audit.

## Roadmap Principles

1. **Security before scale** - fix authorization/data access before adding features.
2. **Workflow correctness over UI breadth** - complete end-to-end HR flows (request -> approve -> audit -> report).
3. **Composable architecture** - modular services/rules for HR domains.
4. **AI as assistive, governed layer** - AI must be explainable, permission-aware, and optional.

## Phase 0 - Critical Fixes (0-2 weeks) - P0

| Initiative | Why | Key deliverables | Effort |
|---|---|---:|---|
| Firestore security hardening | Current catch-all signed-in read/write is critical | Replace catch-all with collection-level rules; server-validated role claims; rule tests | M |
| RBAC hardening | Client-only checks are bypassable | Role source of truth, admin-only role assignment, protected admin setup flow | M |
| Data model cleanup | Mixed collections/fields (`leaveManage` vs `leaveRequests`) | Canonical schemas, migration plan, indexes, naming conventions | M |
| Audit logging | HR/payroll actions need traceability | Immutable audit events for approvals, payroll, role/profile edits | M |
| Secrets/config hygiene | Hardcoded Firebase config/no env separation | Env-based config, environment separation (dev/stage/prod), secret handling policy | S |

**Exit criteria:** Rules tests pass; least-privilege access verified; audit trail available for critical actions.

## Phase 1 - Professional HRMS Foundation (2-8 weeks) - P0/P1

| Initiative | Modules | Key deliverables | Effort |
|---|---|---:|---|
| Attendance capture v1 | Attendance, Shifts, Geo | Employee check-in/out, shift-aware validation, geo/IP policy checks, regularization requests | L |
| Leave management v1 | Leave | Leave types/policies, balances/accrual rules, holiday calendar, manager approval workflow, notifications | L |
| Employee master & ESS hub | Employee, ESS | Unified employee profile, document placeholders, request center, role-based views | M |
| Payroll foundation | Payroll | Payroll cycle model, earnings/deductions templates, approval states, payslip versioning, audit logs | L |
| Reporting foundation | Analytics | Standard reports (attendance, leave, headcount, payroll summary), export center, filters | M |
| Notification/workflow engine v1 | Cross-module | Event-driven notifications, approval routing, SLA reminders | M |

**Exit criteria:** Core HR daily operations run end-to-end with permissions, approvals, and reports.

## Phase 2 - Advanced HR Automation & AI (2-4 months) - P1/P2

| Initiative | Key deliverables | Effort |
|---|---|---:|
| Workflow builder | Configurable approval chains, escalations, auto-actions, webhooks | L |
| Document management | Employee document vault, templates, e-sign integration adapter, expiry reminders | M |
| Help desk/case management | Categories, agents, SLAs, knowledge base, CSAT, escalation rules | M |
| Performance management | Goals/KRAs, check-ins, 360 feedback, appraisal cycles, score normalization | L |
| AI assistant (governed) | Permission-aware HR copilot (policy Q&A, draft messages, summarize requests), RAG over approved docs | L |
| AI analytics (real) | Replace simulated metrics with computed features; confidence labels; drift/quality monitoring | M |

**Exit criteria:** Admins can automate common HR processes; AI outputs are grounded, permissioned, and auditable.

## Phase 3 - Enterprise Readiness (4-8 months) - P1/P2/P3

| Initiative | Key deliverables | Effort |
|---|---|---:|
| Integrations | SSO (OIDC/SAML), SCIM/HRIS import, payroll provider connectors, calendar/email, Slack/Teams | L |
| Compliance & governance | MFA policies, field-level access, retention policies, PII export/delete workflows, legal holds (as needed) | L |
| Mobile experience | PWA/native wrapper or native app for attendance/leave/approvals/notifications | L |
| Recruitment/onboarding | Job/candidate pipeline or ATS integration; onboarding checklists/tasks/e-sign | L |
| LMS & engagement | Training/catalog, surveys/eNPS, engagement analytics | M |
| Multi-entity/scalability | Multi-company/branch/location config, observability, performance/load testing | L |

**Exit criteria:** Enterprise security/integration baseline met; deployable for larger orgs with compliance needs.

## Architecture Improvements (Cross-Cutting)

| Area | Current | Target |
|---|---|---|
| Authorization | Client-side RBAC + weak rules | Server-enforced rules/claims + permission checks per action + rule unit tests |
| Domain model | Page-centric Firestore access | Domain modules (Employee, Attendance, Leave, Payroll, Workflow) with typed schemas |
| Workflows | Manual status updates | Event/workflow engine with approval states, SLAs, audit events |
| Documents | No storage/rules | Firebase Storage/S3-compatible with signed URLs, ACLs, virus scan, retention |
| Observability | Console logs/toasts | Structured logs, error tracking, metrics, audit dashboards |
| Testing | Unit + RBAC e2e | Add rules tests, integration tests, critical-flow e2e, regression suite |
| AI | Heuristic/simulated | Governed AI service layer with data minimization, citations/confidence, human review |

## Suggested Team Sequence (practical)

1. **Sprint 1-2:** security rules, RBAC, audit logs, schema cleanup.
2. **Sprint 3-5:** attendance + leave end-to-end.
3. **Sprint 6-8:** payroll workflow hardening + reports.
4. **Sprint 9+:** workflow builder, docs, performance, integrations, AI copilot.

## Dependencies / Risks

- Payroll statutory compliance is region-specific; may require payroll partner integration rather than custom build.
- Biometric/facial attendance needs vendor/device strategy and privacy review.
- AI features require HR data governance (consent, minimization, retention, access control).
