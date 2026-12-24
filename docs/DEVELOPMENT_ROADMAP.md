# ENKONIX EMS — Development Roadmap

**Date:** December 24, 2026

| Phase | Initiative | Priority | Complexity | Key Dependencies | Expected Outcome |
|---|---|---|---|---|---|
| **Phase 1: Stabilization** | Fix `firestore.rules` catch-all & `leaveManage` vs `leaveRequests` mismatch | Critical | Low | None | Eliminates major unauthorized access vulnerability |
| **Phase 1: Stabilization** | Move Firebase config to `.env`, remove hardcoded `hr@enkonix.in`, remove/guard `AdminSetup` | Critical | Low | None | Clean, secure deployment configuration |
| **Phase 1: Stabilization** | Remove `Math.random()` mocks from `src/lib/aiUtils.ts` or label clearly as demo | High | Low | None | Honest, reliable UI metrics |
| **Phase 2: Core HRMS** | Dynamic Departments/Designations CRUD + Employee Self-Service Profile | High | Medium | Phase 1 | Eliminates hardcoded constants |
| **Phase 2: Core HRMS** | Onboarding & Offboarding Checklists + Document Vault | Critical | High | Storage + Rules | Full employee lifecycle coverage |
| **Phase 2: Core HRMS** | Multi-Level Leave Policies, Accruals & Attendance Regularization | High | Medium | Phase 1 | Parity with Zoho People core workflows |
| **Phase 2: Core HRMS** | Move Payroll calculation to Cloud Functions + immutable Audit Trail | Critical | High | Cloud Functions | Server-side accuracy & compliance |
| **Phase 3: AI MVP** | Firebase Cloud Functions + Secret Manager + App Check setup | Critical | Medium | Blaze plan | Secure server-side AI foundation |
| **Phase 3: AI MVP** | Upgrade `Chatbot.tsx` to Hybrid RAG + Tool-Calling HR Assistant (Gemini 2.5 Flash) | High | High | Cloud Functions | True conversational HR self-service |
| **Phase 3: AI MVP** | Smart Reports (NL → predefined Firestore tools) & Explain-My-Payslip | High | Medium | AI MVP foundation | High-impact management & employee value |
| **Phase 4: Advanced AI** | Real statistical Attendance Anomaly Detection & Task/Meeting Summarizer | Medium | Medium | Historical logs | Proactive HR insights without fake scores |
| **Phase 4: Advanced AI** | Performance Management (OKRs, 360°) + AI Review Draft Assistant | Medium | High | Perf module | Competitive parity with Zoho People |
| **Phase 4: Advanced AI** | Recruitment / ATS Module + AI Resume Screening (with human review) | Medium | High | ATS module | End-to-end talent acquisition |
| **Phase 5: Enterprise** | LMS Module, FCM Push Notifications, Mobile App (PWA/React Native), Biometric API | Low–Medium | High | Phase 2–4 | Enterprise readiness & differentiation |
