# ENKONIX EMS — Known Limitations

**Date:** December 24, 2026

1. **Email Delivery:** Local Firebase Auth emulator does not send real password-reset or leave-approval emails. Production requires a configured email provider / Cloud Functions.
2. **External AI / LLM Integration:** No LLM API keys or Cloud Functions backend are configured; chatbot remains FAQ-based until a secure backend is deployed.
3. **Payroll Compliance:** Payslip generation is client-side and does not perform statutory tax filing or bank disbursement.
4. **Bundle Size Warning:** Vite reports `index-*.js` is ~2.1 MB minified (534 kB gzip). Code-splitting via `manualChunks` / `React.lazy` is recommended as a follow-up optimization.
5. **Remaining UI Modules:** Firestore rules and RBAC route mappings are in place for `/onboarding`, `/my-onboarding`, `/offboarding`, `/performance`, `/my-performance`, `/training`, `/my-training`, `/recruitment`, and `/audit-logs`, while dedicated full UI pages remain to be built/verified.
