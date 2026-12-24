# ENKONIX EMS — AI Integration Strategy

**Date:** December 24, 2026

## 1. Current State vs. Target State
Currently, ENKONIX EMS has **10 UI components** in `src/components/ai/` and **1,444 lines** in `src/lib/aiUtils.ts`, but **zero real AI/LLM or ML models**. Upgrading to genuine AI requires introducing a **secure backend layer (Firebase Cloud Functions)** so API keys are never exposed in React, and Firestore security rules / RBAC are strictly enforced before any data reaches an LLM.

## 2. Recommended Target Architecture
```
React Frontend (Chatbot / Dashboard / Module Widgets)
  → Firebase Authentication (ID Token) + Firebase App Check
  → Firebase Cloud Functions (HTTPS Callable / REST)
      → Verify Token, Role & Department Scope (RBAC)
      → Query Authorized Firestore Collections / Vector Store (RAG)
      → Call LLM API (Primary: Gemini 2.5 Flash; Complex: Gemini 2.5 Pro)
      → Log Usage, Tokens & Audit Trail (No PII in prompts where avoidable)
  → Structured JSON / Markdown Response to React UI
```

## 3. Exact AI Integration Locations in ENKONIX EMS
| Existing File / Component | Proposed AI Integration | Backend Requirement |
|---|---|---|
| `src/pages/Chatbot.tsx` | **Hybrid RAG + Tool-Calling HR Assistant** (leave balance, attendance, payslip explanation, company policies, tasks, manager lookup) | Cloud Function + Gemini 2.5 Flash + Firestore Vector Search |
| `src/pages/FaqAdmin.tsx` | Auto-index uploaded HR handbooks/PDFs into vector embeddings | Cloud Function + Embedding model + Storage |
| `src/pages/Attendance.tsx` (`AIAttendancePanel`) | Real anomaly detection (rolling z-score/IQR on work logs, repeated late arrivals, missing logouts) + natural-language dept insights | Scheduled Cloud Function + statistical ML (NOT LLM for math) |
| `src/pages/LeaveApprovalPage.tsx` | Team staffing conflict summary & policy guidance (human-in-the-loop approval) | Cloud Function + Gemini 2.5 Flash + validated tools |
| `src/pages/UserPayslip.tsx` / `GeneratePayslip.tsx` | **Explain-My-Payslip** assistant (explains salary components & deductions; NEVER calculates or edits salary) | Cloud Function + Gemini 2.5 Flash (read-only authorized doc) |
| `src/pages/Tasks.tsx` & `Projects.tsx` | Auto-draft task descriptions, weekly status summaries, overdue risk alerts | Cloud Function + Gemini 2.5 Flash |
| `src/pages/ManageEmployes.tsx` | Employee profile summarization & onboarding checklist generator | Cloud Function + Gemini 2.5 Flash |
| `src/pages/Dashboard.tsx` | **Natural-Language Smart Reports** (e.g., "Who is on leave today?", "Dept attendance trend") via predefined validated query tools | Cloud Function + tool-calling LLM (no raw generated Firestore queries) |
| `src/components/ai/*.tsx` | Replace `Math.random()` mocks with real Firestore aggregations + optional LLM narrative summaries | Cloud Functions + BigQuery/Firestore analytics |

## 4. Safety, Privacy & Cost Controls
- **No Frontend API Keys:** All LLM calls go strictly through Firebase Cloud Functions using Secret Manager.
- **No Bypass of RBAC:** Cloud Functions enforce `uid`, `role`, and `department` scoping *before* invoking tool functions.
- **Deterministic Math:** Payroll calculations, leave balances, and attendance hours remain 100% deterministic code — LLMs only *explain* and *summarize*.
- **Human-in-the-Loop:** No automated disciplinary, hiring, termination, or salary-cut decisions by AI.
- **Cost Control:** Use prompt caching, token limits, per-user rate limiting, and budget alerts.
