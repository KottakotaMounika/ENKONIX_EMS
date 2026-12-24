# 04 - AI Integration Proposal

**Date:** 2026-12-24  
**Goal:** Add practical, safe AI to ENKONIX EMS where it improves HR outcomes without creating privacy, compliance, or trust risks.

## Current AI State (Audit)

- `src/components/ai/AIDashboard.tsx` exposes 9 AI panels (salary, attendance, performance, workload, engagement, scheduling, sentiment, career, retention).
- `src/lib/aiUtils.ts` computes heuristic scores from Firestore data; some values are simulated (`Math.random`) for market/feedback/replacement-cost style inputs.
- `src/pages/Chatbot.tsx` is a rule-based FAQ matcher (keyword scoring), not an LLM.
- No model provider integration, prompt/response logging, evaluation, consent UX, PII redaction, or human-approval workflow exists.

**Conclusion:** Current AI is a prototype analytics layer. It should be labeled "insights (beta/heuristic)" until backed by validated data/models.

## Proposed AI Use Cases (Practical)

| Use Case | User value | Data needed | AI type | Phase | Guardrails |
|---|---|---|---|---|---|
| HR Policy / FAQ Copilot | Employees get quick answers from HR policies/FAQ | FAQ, HR docs, leave policy, handbook (approved) | RAG + LLM | P2 | Answer only from approved sources; show citations; no autonomous actions |
| Leave/Attendance Anomaly Explanations | HR sees why anomalies flagged | Attendance logs, shift/geo rules, leave records | Rules + ML/LLM summary | P1-P2 | Explain features used; no disciplinary auto-action; human review |
| Resume/JD Matching (future recruitment) | Faster screening | Job description, resumes/applications | Embeddings + ranking | P3 | Bias testing, structured rubric, recruiter final decision |
| Attrition Risk (assistive) | Early retention intervention | Tenure, attendance, leave, workload, engagement signals | Tabular ML | P2-P3 | No protected-attribute inputs; confidence + reason codes; manager review |
| Payroll Anomaly Detection | Catch outliers before pay run | Payroll inputs, historical payouts, attendance | Rules + anomaly detection | P1-P2 | Mandatory human approval; threshold tuning; audit log |
| Manager Coaching Suggestions | Improve feedback quality | Goals, check-ins, performance notes | LLM summarization | P2 | No sensitive inference; editable drafts only |
| Ticket/Complaint Triage | Faster routing/prioritization | Complaint text, category, SLA | NLP classifier + LLM summary | P2 | Human routing override; redact PII in prompts/logs |
| Document Extraction (HR docs) | Reduce manual entry | Uploaded forms/IDs/certificates | OCR + extraction model | P3 | Consent, encryption, retention limits, manual verification |

## Recommended Architecture

```text
[React UI] 
   -> [Permissioned API / Firebase Functions or backend]
      -> [AI Orchestrator]
         -> [Policy/Prompt Guardrails + PII Redaction]
         -> [RAG Retriever (approved HR docs only)]
         -> [Model Provider(s) / Local model]
         -> [Evaluation + Audit Logger]
      -> [Firestore/Storage (source data + audit events)]
```

### Key design rules
- **Permission-aware retrieval:** AI can only access data the requesting user is allowed to see.
- **No direct DB writes by LLM:** AI returns suggestions; app/workflow applies changes after user confirmation.
- **Source-grounded answers:** HR policy answers must include citations (FAQ/doc IDs).
- **Auditability:** Log prompt template version, input refs, model, output, reviewer action.
- **Feature flags:** Per-module rollout and tenant/environment control.

## Data Privacy, Security & Compliance

| Risk | Mitigation |
|---|---|
| PII leakage to model provider | Minimize fields; redact names/IDs/contact/bank data; use approved provider DPAs; regional hosting when required |
| Unauthorized data access | Enforce RBAC before retrieval; never use client-side-only checks for AI context |
| Hallucinated HR policy answers | RAG with approved docs only; citation required; "insufficient evidence" fallback |
| Biased/unsafe HR decisions | Assistive-only mode; human-in-loop; fairness testing; block protected-attribute use |
| Sensitive employee profiling | No emotion/medical inference; transparent purpose; opt-in where applicable |
| Prompt injection via docs/tickets | Input sanitization, instruction hierarchy, tool allowlist, output schema validation |
| Retention/compliance | Configurable log retention, deletion/export workflows, encryption at rest/in transit |

## Cost / Performance Considerations

- Start with **rules + analytics** for attendance/payroll anomalies (lowest cost, highest trust).
- Use **small/cheap models** for classification/summarization; reserve larger models for copilot Q&A.
- Cache FAQ/policy embeddings and common responses.
- Set token limits, rate limits, and per-role quotas.
- Track cost per feature: requests/day, avg tokens, acceptance rate, human override rate.

## Suggested Delivery Phases

### Phase A (2-4 weeks): Trust & Foundations
- Label existing AI as heuristic/beta; remove/randomize no simulated business metrics.
- Add event logging for AI panel usage and recommendation outcomes.
- Implement data access layer that enforces RBAC for analytics.

### Phase B (4-8 weeks): Low-Risk AI
- RAG FAQ/HR-policy copilot (read-only, cited answers).
- Complaint/ticket classification and summary suggestions.
- Payroll/attendance anomaly rules with explanations.

### Phase C (8-16 weeks): Advanced Assistive AI
- Manager draft assistant (reviews/goals/feedback summaries).
- Attrition risk model with explainability and human review workflow.
- Resume screening (only if recruitment module exists) with bias controls.

## KPIs / Success Metrics

- FAQ copilot: deflection rate, citation coverage %, answer helpfulness.
- Anomaly detection: precision/recall, false positive rate, issues caught before payroll close.
- HR ops: time saved per ticket/request, approval turnaround time.
- Safety: % outputs reviewed, policy-violation incidents, PII redaction success.

## Explicit Non-Goals (initially)

- No autonomous HR decisions (hiring/firing/discipline/pay changes).
- No emotion/sentiment surveillance from private chats without strict policy, consent, and legal review.
- No medical/psychological inference.
