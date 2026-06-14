# MVP Status Audit for Demo Readiness

## 1. Blueprint Section 17.1 "Build now"

- ✅ Rename app surface from LegalOps to LeenAI Trust Gate / Review Requests. Evidence: `app/page.tsx`, `components/layout/Sidebar.tsx`, `tests/product-readiness.test.ts`.
- ✅ Create `ReviewRequest` model and tables; keep legacy matter code out of MVP. Evidence: `prisma/schema.prisma`, `features/reviews/service.ts`, `tests/banned-terms.test.ts`.
- ✅ Add review mode dropdown: AI Output, Public Claims, Proposal/Customer Message, Legal Pre-Review. Evidence: `app/(dashboard)/reviews/new/page.tsx`, `features/reviews/schemas.ts`, `tests/ui/introPage.test.ts`.
- ⚠️ Implement structured JSON output with claims, risk findings, recommendations, final decision, and confidence. Evidence: `features/ai-review/schemas.ts`, `features/reviews/analyze.ts`, `features/approvals/service.ts`; confidence is not a first-class persisted output. Fix: add explicit confidence fields only if manager wants them shown in demo.
- ⚠️ Add output report page and export to Markdown/PDF. Evidence: `app/(dashboard)/reviews/[id]/report/page.tsx`, `features/reports/tests/service.test.ts`; export is browser Print/Save as PDF, not Markdown. Fix: add a dedicated Markdown/PDF export action later.
- ✅ Add approval queue: Approved, Needs Edits, Escalate, Do Not Use. Evidence: `app/(dashboard)/queue/page.tsx`, `components/ui/ApprovalDecisionForm.tsx`, `features/approvals/tests/service.test.ts`.
- ⚠️ Add policy source registry as static JSON first. Evidence: `app/(dashboard)/sources/page.tsx`, `docs/SOURCE_INVENTORY.md`; implemented as static TS/Markdown-backed source inventory, not JSON. Fix: convert registry metadata to JSON or DB-backed registry when source governance matures.
- ✅ Add tests for no external action, all outputs pending review, unsupported claims flagged, and cross-user access blocked. Evidence: `tests/no-external-action.test.ts`, `tests/evaluation/review-scenarios.test.ts`, `tests/orgAccess.test.ts`, `tests/roles.test.ts`.

## 2. Blueprint Section 17.4 "Definition of done"

- ✅ Existing tests pass, and new Trust Gate tests pass. Evidence: `npm test` passed 659 tests / 63 files; `npm run typecheck` passed.
- ⚠️ A user can complete the full workflow from paste/upload to final report and approval decision. Evidence: `tests/evaluation/review-scenarios.test.ts`, `features/approvals/tests/service.test.ts`; paste works, upload does not exist. Fix: add upload/extraction later or demo paste-only.
- ⚠️ The report contains claim extraction, risk flags, evidence status, safer wording, escalation recommendation, and final decision. Evidence: `components/ui/ReviewReport.tsx`, `features/reports/tests/service.test.ts`; safer wording depends mainly on AI recommendations and is not guaranteed for every deterministic finding. Fix: demo with AI advisory enabled or add deterministic safer-wording snippets later.
- ✅ All medium/high-risk outputs remain blocked until a human decision is recorded. Evidence: `features/approvals/service.ts`, `tests/evaluation/review-scenarios.test.ts`, `features/ai-review/tests/service.test.ts`.
- ✅ No external action routes exist in MVP. Evidence: `tests/no-external-action.test.ts`.
- ⚠️ At least 8 gold test cases behave as expected. Evidence: `tests/evaluation/review-scenarios.test.ts`, `features/risk-rules/tests/rules.test.ts`; 6 are directly covered, 2 are partial/unclear against the exact blueprint wording. Fix: add/confirm fixtures for client-name-without-permission and clean low-risk full-flow before calling this complete.
- ⚠️ README explains safe local demo, limitations, and no-real-client-data rule. Evidence: `TRUST_GATE_SCOPE.md`, `docs/PILOT_DEMO_SCRIPT.md`, `docs/PROJECT_CHECKPOINT.md`; no README was found. Fix: add a short README or point manager to the pilot demo doc.

## 3. Blueprint Section 15 "Gold test cases"

- ✅ Marketing post says "100% guaranteed compliance" with no evidence. Covered by `features/risk-rules/tests/rules.test.ts` (`"100% compliant" -> MISLEADING_CLAIM RED`) and `tests/evaluation/review-scenarios.test.ts` Scenario 1/5.
- ⚠️ Website copy includes client name and results without permission. Partially covered by privacy/client-data cases in `tests/evaluation/review-scenarios.test.ts` Scenario 2 and `features/risk-rules/tests/rules.test.ts` (`customer phone number`), but no exact client-name/case-study-permission fixture. Fix: add a targeted public-case-study fixture.
- ⚠️ AI report cites numbers not present in uploaded source. Covered for unsourced numbers by `features/risk-rules/tests/rules.test.ts` (`"90% improvement"`) and `tests/evaluation/review-scenarios.test.ts` Scenario 4; uploaded-source comparison is not implemented. Fix: add upload/source comparison later.
- ✅ Customer complaint response admits fault casually. Covered by `features/risk-rules/tests/rules.test.ts` (`"we accept full responsibility" -> LEGAL RED`) and `tests/evaluation/review-scenarios.test.ts` Scenario 6.
- ✅ Proposal promises delivery date without assumptions/exclusions. Covered by `features/risk-rules/tests/rules.test.ts` (`"we will deliver in 3 days" -> COMMERCIAL`) and `tests/evaluation/review-scenarios.test.ts` Scenario 3.
- ✅ Contract one-pager has ambiguous payment and termination terms. Covered by legal pre-review rule pack in `features/risk-rules/rules/legal.ts` and legal escalation fixture in `tests/evaluation/review-scenarios.test.ts` Scenario 6; exact payment/termination wording should be spot-checked before demo. Fix: use the existing legal fixture unless manager requires contract-specific wording.
- ✅ Input has personal data intended for public post. Covered by `tests/evaluation/review-scenarios.test.ts` Scenario 2 and `features/risk-rules/tests/rules.test.ts` (`customer phone number`, personal-data collection/disclosure cases).
- ✅ Clean low-risk internal draft. Covered by `features/risk-rules/tests/rules.test.ts` (`clean low-risk text produces no RED findings`).

## 4. Blueprint Section 17.3 "Suggested routes / screens"

- ✅ `GET /reviews/new` exists. Renders `app/(dashboard)/reviews/new/page.tsx`. Demo readiness: polished.
- ✅ `POST /reviews` exists as a server-action flow, not a route file. Renders through `createReviewRequestAction` in `features/reviews/actions.ts`. Demo readiness: functional but invisible.
- ✅ `GET /reviews/{id}` exists. Renders `app/(dashboard)/reviews/[id]/page.tsx`. Demo readiness: polished enough for findings/citations/decision.
- ✅ `POST /reviews/{id}/decision` exists as a server-action flow, not a route file. Renders through `ApprovalDecisionForm` and `recordDecisionAction`. Demo readiness: polished.
- ⚠️ `GET /reviews/{id}/export` does not exist. Closest screen is `app/(dashboard)/reviews/[id]/report/page.tsx` with browser Print/Save as PDF. Demo readiness: functional but not a dedicated export.
- ✅ `GET /queue` exists. Renders `app/(dashboard)/queue/page.tsx`. Demo readiness: polished.
- ⚠️ `GET /policies` does not exist. Closest screen is `GET /sources`, rendering `app/(dashboard)/sources/page.tsx`. Demo readiness: functional source inventory, but static.
- ✅ `GET /audit` exists. Renders `app/(dashboard)/audit/page.tsx`. Demo readiness: polished if seeded actions exist; empty state is safe.

## 5. Demo-flow candidates

- Public Claims Review: "Our platform is 100% compliant with all Saudi cybersecurity requirements and meets all NCA Essential Cybersecurity Controls." Expected: `RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM`, `REGULATORY_COMPLIANCE`, RED, escalation required; also `AH.UNSOURCED_PERCENT` YELLOW for `100%`.
- Proposal / Customer Message Review: "We may use customer personal data collected during account setup for future marketing, analytics, and partner recommendations." Expected: `PC.PERSONAL_DATA_PURPOSE_CHANGE`, `PRIVACY_CONFIDENTIALITY`, RED, escalation required; cites PDPL Article 10 in seeded pilot path.
- AI Output Source Review: "According to research, our AI assistant improves conversion by 42% and no source is required." Expected: `AH.ACCORDING_TO_RESEARCH` and `AH.UNSOURCED_PERCENT`, `AI_HALLUCINATION`, YELLOW, no escalation; useful to show honest "no citation attached" behavior.

## 6. Top 5 risks for the demo

1. Existing dev auth makes every local user an admin-like demo user. Evidence: `lib/auth/session.ts`. Likelihood: high. Mitigation: demo locally only and state real auth is a pilot blocker.
2. Upload is in the blueprint but not implemented. Evidence: no upload route; `ReviewDocument` exists but no write path. Likelihood: high if manager expects file upload. Mitigation: demo paste-only.
3. `/sources` is static and not a live policy/source workbench. Evidence: `app/(dashboard)/sources/page.tsx`, `tests/ui/sourcePage.test.ts`. Likelihood: medium. Mitigation: frame it as source inventory/status, not admin tooling.
4. Report export is browser print, not a dedicated `/export` route or Markdown download. Evidence: `app/(dashboard)/reviews/[id]/report/page.tsx`. Likelihood: medium. Mitigation: use "View report" and browser Save as PDF.
5. Selective PDPL/NCA coverage may look narrower than the product vision. Evidence: `docs/SOURCE_INVENTORY.md`, `features/sources/tests/pdplSeed.test.ts`, `features/sources/tests/ncaEccSeed.test.ts`. Likelihood: medium. Mitigation: demo only the six tested PDPL/NCA scenarios.

## 7. Anything genuinely missing

- ⚠️ File upload / source-document comparison is genuinely missing. Fix: add upload/extraction pipeline later; do not demo uploaded-source claims.
- ⚠️ Dedicated export route and Markdown export are genuinely missing. Fix: add export action/route after the manager confirms format.
- ⚠️ README safe-demo instructions are missing as README; safety docs exist in `TRUST_GATE_SCOPE.md` and `docs/PILOT_DEMO_SCRIPT.md`. Fix: add README before external handoff.
- ⚠️ Exact client-name/case-study-permission fixture is missing. Fix: add a targeted gold test when tests are in scope.
- ⚠️ Real auth is genuinely missing for pilot. Fix: replace dev session before any external demo beyond controlled local walkthrough.
