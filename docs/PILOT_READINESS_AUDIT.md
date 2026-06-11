# Pilot Readiness Audit — LeenAI Trust Gate

Audit date: snapshot updated after the first verified PDPL demo source seed. This is an audit document, not a production-readiness claim.

Companion documents (binding):

- [`../TRUST_GATE_SCOPE.md`](../TRUST_GATE_SCOPE.md) — product scope and "do not build" list.
- [`./PROJECT_CHECKPOINT.md`](./PROJECT_CHECKPOINT.md) — current engineering checkpoint.
- [`./SOURCE_INGESTION_STRATEGY.md`](./SOURCE_INGESTION_STRATEGY.md) — source ingestion constitution.
- [`./SOURCE_INVENTORY.md`](./SOURCE_INVENTORY.md) — planned source inventory.
- [`./source_profiles/PDPL_SOURCE_PROFILE.md`](./source_profiles/PDPL_SOURCE_PROFILE.md) — PDPL source profile and demo-seed boundaries.
- [`./source_profiles/PDPL_SOURCE_UNITS_PLAN.md`](./source_profiles/PDPL_SOURCE_UNITS_PLAN.md) — PDPL source-unit planning.
- [`./source_profiles/PDPL_ARTICLE_MAP.md`](./source_profiles/PDPL_ARTICLE_MAP.md) — PDPL article map from the verified local English PDF.

---

## 1. Executive summary

The original `TRUST_GATE_SCOPE.md` build-order (steps 1–10) is **complete**. After the first PDPL demo seed, the full suite was green: 432 tests across 52 files, typecheck clean, and lint clean. The advisory-only product boundary holds: no code path lets AI, rules, source retrieval, or report generation set `finalDecision`, and no external send/publish/file/email route exists in `app/`. Tests enforce both.

That is not the same as being safe for users.

- **Internal demo ready: yes — conditionally.** A single dev session is hardcoded as ADMIN of `dev-org-1`. Anyone who can reach the URL is that ADMIN. Demo only from a machine that is not network-reachable, and seed the DB with synthetic data only.
- **Real pilot ready: no.** Real auth does not exist. Multi-user role behavior cannot be exercised end-to-end. The Prisma enum rename has not been migrated against any real DB. There is no production deployment path documented.
- **Real confidential client data ready: no.** No confidential-data policy, no approved AI-provider policy, no retention policy, no upload pipeline at all. The product scope already forbids confidential data with an external AI provider until those policies exist.

Bottom line: the engineering MVP is done. Pilot readiness is a different bar and requires the work in §10–§12 below before any external user touches the system.

---

## 2. Completed MVP capabilities

The shipped loop, end to end:

1. **Review creation** — `reviewsService.createReviewRequest` with Zod-validated input, org-scoped, audit logged.
2. **Review mode selection** — four modes: `AI_OUTPUT_SOURCE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW`.
3. **Rule-based risk detection** — `riskRulesService.analyze` over a deterministic rule pack (misleading, privacy, legal, commercial, AI hallucination). DRAFT-only guard prevents duplicate findings on re-run.
4. **Mock AI structured review** — `mockAIProvider` returns a Zod-validated `AIReviewOutput`. Real provider path is intentionally absent. `PromptRun` stores hashes + token counts only — no raw prompts or completions persisted. One AI run per review.
5. **Source/citation foundation** — `PolicySource`, `SourceUnit`, `SourceDependency`, `FindingSourceCitation`. ECL seed (Saudi E-Commerce Law, 26 articles + 8 dependency rows) is live. `[DEMO] Draft Internal Proposal & Commercial Commitments Policy` exists as demo/draft source material only; it is not an approved real company policy and is blocked from production retrieval. The first verified PDPL demo seed is live with exactly three source units: Article 1 definitions, Article 5 consent, and Article 12 privacy policy/transparency.
6. **Source Retrieval v2** — retrieval seeds candidates by risk category, ranks primary citation bundles, expands dependencies into required-context and related groups, filters to same-org `APPROVED` units, and persists only primary source units until citation roles exist.
7. **Approval queue** — `/queue` lists `READY_FOR_REVIEW` reviews for the caller's org with citation-coverage chips.
8. **Human final decision** — `approvalsService.recordDecision` (REVIEWER/ADMIN only) writes `ApprovalRecord`, flips `ReviewRequest.status` to `DECIDED`, sets `finalDecision`, emits `REVIEW_DECISION_RECORDED` audit event. `INVALID_REVIEW_STATUS` for DRAFT/DECIDED/ARCHIVED.
9. **Report/print view** — `/reviews/[id]/report` renders the aggregated review. Export = browser native Print (Cmd-P → Save as PDF). Access policy: ADMIN/REVIEWER any same-org, CONTRIBUTOR own same-org only, VIEWER denied, cross-org returns null.
10. **Evaluation scenarios** — `tests/evaluation/review-scenarios.test.ts` exercises the 10 scenarios end-to-end against in-memory fakes + mock AI.

**Critical invariant verified by tests:** every AI / rules / sources / report output is advisory. The only code path that writes to `ReviewRequest.finalDecision` lives inside `approvalsService.recordDecision`, behind a REVIEWER/ADMIN role gate. AI/rules/sources/reports have no method on any repository or service that mutates the decision.

---

## 3. Product boundary check

Verified against `TRUST_GATE_SCOPE.md` "Do Not Build Now":

| Boundary | Status | Evidence |
|---|---|---|
| Does not approve externally | Held | `ApprovalRecord` is named and documented as "internal review decision record"; no external-facing approval surface. |
| Does not send / publish / file / submit content | Held | `tests/no-external-action.test.ts` scans `app/` for forbidden segments (`send`, `publish`, `submit`, `commit`, `email`, `deliver`, `filing`) and fails on any match. |
| Does not provide legal advice | Held | UI copy explicitly says it does not provide a legal opinion. The boundary footer on `ReviewReport.tsx` repeats this. |
| Does not certify compliance | Held | `BoundaryNotice` and the report footer explicitly disclaim compliance certification. Banned-words guard refuses `compliant` / `certified` / `legally approved`. |
| No client portal / case / matter / court / Najiz / billing | Held | `tests/banned-terms.test.ts` blocks `Matter`, `Case`, `LegalCase` model/class/interface/type declarations across `app/`, `components/`, `lib/`, `prisma/`. |
| Does not call real external AI | Held | `features/ai-review/tests/structural.test.ts` forbids `openai \| anthropic \| deepseek \| @ai-sdk \| @google/generative \| fetch(` anywhere in `features/ai-review/`. |
| Does not use real confidential client data | Held by policy, not by code | ECL seed is synthetic. No upload pipeline. But there is no enforcement that future seeds aren't real client data — this is operator discipline. |

**Wording risk observed:** none in the current copy. The structural tests for the queue page, review detail page, approval form, and report all ban `legally approved`, `compliant`, `certified`, `legal opinion`, `automatic approval`, and the standalone word `safe`. `BoundaryNotice.tsx` is on an explicit allow list because it *negates* those phrases ("it does not certify compliance, or provide a legal opinion").

One small inconsistency: `TRUST_GATE_SCOPE.md` section "Do Not Build Now" still lists "legal advice" and "compliance certification". `ReviewReport.tsx` uses the phrase "not legal advice" in its boundary footer. That is a negation, not a positive claim, and is not banned by the current structural tests. It is correctly used. No change needed.

---

## 4. Security readiness

| Control | Implemented | Pilot-ready? |
|---|---|---|
| Organization isolation | Every repository read uses `findByIdInOrg` or `listByOrg`. Cross-org access throws `NotFoundError` or returns `null` (no existence leak). Verified by behavioral and evaluation tests. | Yes — at the service layer. |
| Role-based access control | `UserRole = ADMIN \| REVIEWER \| CONTRIBUTOR \| VIEWER`. Each action declares its allowlist via `assertRole`. | Yes. |
| Server-side authorization | Role + status guards live in services, not in pages. UI hiding is sugar; services reject regardless. | Yes. |
| Report access policy | ADMIN/REVIEWER any same-org; CONTRIBUTOR same-org + own; VIEWER denied; cross-org → null. All denials return `null` → page calls `notFound()`. | Yes. |
| Approval decision authority | Only REVIEWER/ADMIN can call `recordDecision`. CONTRIBUTOR/VIEWER hit `FORBIDDEN_ROLE`. Tested. | Yes. |
| Cross-org non-leak | Cross-org `recordDecision` throws `NotFoundError`; foreign review is untouched; no audit event written. Tested explicitly. | Yes. |
| Audit logging | `AuditEvent` model + `prismaAuditLogger`. Union covers all state-changing actions. | Yes — at the service layer. |
| Upload safety policy | `lib/security/uploads.ts` declares a MIME allowlist + size cap + sanitized filename. | Declared, but no upload route wired. Non-issue until ingestion lands. |
| CSRF / server-action strategy | Next.js server actions with `allowedOrigins` configured in `next.config.mjs`. No public mutation routes. | Acceptable for MVP. Verify `ALLOWED_ORIGINS` is set per environment in production. |
| **Hardcoded dev user** | `lib/auth/session.ts` — every request, in any non-production NODE_ENV, returns ADMIN of `dev-org-1`. **Pilot Hardening 1: production paths now throw `PRODUCTION_AUTH_NOT_CONFIGURED` instead of silently returning null, and the `DEMO_AUTH_ENABLED='true'` env value is refused under `NODE_ENV='production'`.** | **Still a pilot blocker until real auth is wired**, but the silent-ADMIN failure mode is now closed. |
| **Session/auth state** | No session backend. No cookie. No login page. No signup. No password / SSO / SAML / OAuth. No revocation. | **Pilot blocker.** |

**Blockers before any real pilot:**

1. **Replace `getCurrentUser()` with real auth.** Anything reaching the URL is currently ADMIN. The fact that pages call `requireUser()` does not protect anything in development mode.
2. **Set `NODE_ENV=production` and decide what `getCurrentUser()` returns** when no session exists. Currently it returns `null` in production, which means every page throws `UNAUTHENTICATED`. That is correct fail-safe behavior but it means *nothing* works in prod until auth is wired.
3. **Define `ALLOWED_ORIGINS` per environment.** Server-action origin protection depends on this; a misconfigured deploy silently disables it.

Two smaller items worth fixing during the same pilot-hardening pass:

- `SESSION_SECRET` in `.env.example` is `"change-me-in-production-min-32-characters-long"`. The Zod schema requires ≥32 chars but does not detect the placeholder. Add an explicit refusal on known placeholder values for `NODE_ENV=production`.
- There is no rate limiting on server actions. Acceptable for internal pilot; flag before any external exposure.

---

## 5. Data / model readiness

`prisma/schema.prisma` defines 13 models. Schema is consistent with the services. Concrete concerns:

| Item | State | Pilot risk |
|---|---|---|
| `FinalDecision` enum rename (`SAFE/NEEDS_EDITS/...` → `APPROVED_FOR_USE/NEEDS_REVISION/ESCALATE_TO_LEGAL/REJECTED`) | Schema and generated client are updated. **Migration plan recorded ([`./FINAL_DECISION_MIGRATION_PLAN.md`](./FINAL_DECISION_MIGRATION_PLAN.md), Pilot Hardening 4); execution still required per environment.** | **High** — `prisma migrate dev` will still fail or destroy data on a pre-Step-8 DB if Prisma's default drop-and-recreate strategy is accepted blind. Operators must use the `ALTER TYPE … RENAME VALUE` strategy from the plan. |
| `ApprovalRecord` | One row per recorded decision. Schema supports multiple records per review, but the workflow only writes one and `DECIDED` is terminal. | Medium — re-decision/revocation is not modelled. Pilot users will ask for "undo last decision". |
| `ReviewDocument` | Model exists. No write path, no upload route, no extracted-text pipeline. | Low — only matters when ingestion lands. |
| `PolicySource` / `SourceUnit` / `SourceDependency` / `FindingSourceCitation` | All wired and tested. `profile JSON` field present. ECL seed populates these. | Low — ready for one document. See §6. |
| `PromptRun` | Hashes + token counts only. No raw prompt, no raw completion. SHA-256 input/output hashes. | Good. Hash-only persistence is the right default. |
| `AuditEvent` | `organizationId`, `actorId`, `action`, `entityType`, `entityId`, `metadata JSON`. | Good. No raw user content in audit (verified by reading the service code; no test asserts this — see §9). |

**Required before pilot:**

1. **Generate the migration for the `FinalDecision` rename.** Decide: drop the old enum (no rows yet) vs. backfill via a transaction. Document which.
2. **Decide policy on re-decision.** Either lock `DECIDED` terminally (current behavior) and document it as a pilot constraint, or add a revocation flow before the pilot. Do not silently surprise reviewers.
3. **Add a check** (script or test) that no raw `inputText` substrings appear in `AuditEvent.metadata` writes. Currently this is true by inspection but is not enforced by a test.

No new model is needed for pilot readiness.

---

## 6. Source / regulation readiness

Per `SOURCE_INGESTION_STRATEGY.md`, the corpus model is correct and the constraints hold:

- **No universal document splitting.** Enforced by `tests/no-chunking.test.ts`.
- **Document profile required.** `PolicySource.profile` exists. ECL profile is populated in `features/sources/seed/ecommerceLawArticles.ts`.
- **Source units are the citeable layer.** Unit types include `ARTICLE / SECTION / CHAPTER / CLAUSE / DEFINITIONS / EXAMPLE / EXCEPTION / CONTROL / PARAGRAPH_GROUP / COMBINED_UNIT / CROSS_LAW_CONTEXT`.
- **Dependencies are explicit.** `SourceDependency` rows; relation types include `DEFINES / DEPENDS_ON / EXCEPTION_TO / PENALTY_FOR / RELATED_TO / CONTEXT_FOR / CROSS_REFERENCES`.
- **Global definitions/context.** `SourceUnit.isGlobalContext` flag; retrieval expands `DEFINES` and `CONTEXT_FOR`.
- **Illustrative examples flagged.** `legalWeight = ILLUSTRATIVE` carries an explicit "not a binding rule" note in `ReviewReport.tsx`.
- **Approval = retrieval/citation eligibility only.** Wording is enforced everywhere it appears.

**Current limitation: the seeded ECL source still uses synthetic placeholder article text** (the article texts read `"(Placeholder text for ECL_ARTICLE_X — actual text loaded via ingestion review.)"`). The structure is real. The text is not. A demo that quotes "Article 5" will show that placeholder string, which is honest but ugly.

The demo internal policy source exists only to demonstrate internal-policy grounding. It is clearly marked `[DEMO]` / draft, is not an approved real company policy, and must be replaced with manager-approved policy text before any real pilot use.

`docs/SOURCE_INVENTORY.md` catalogs live and planned sources, and `docs/source_profiles/PDPL_SOURCE_PROFILE.md` defines the PDPL profile. The first PDPL demo seed is live: `PDPL_ARTICLE_1_DEFINITIONS`, `PDPL_ARTICLE_5_CONSENT`, and `PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY`. Article 1 is global definitions/context; Articles 5 and 12 depend on Article 1. Production retrieval allows official PDPL source units and blocks demo/draft internal policy source units.

PDPL remains verified for demo only. Pilot owner approval and Arabic governing text verification remain pending, and the full PDPL is not ingested.

There is no PDF upload flow and no source workbench. There is no UI to ingest another source document. The current path remains manual: write a TypeScript seed module by hand, profile the document by hand, list units by hand, list dependencies by hand. That is *intentional* per the strategy doc, but it is also slow.

**Risk of ingesting more laws too quickly:** very high. Each new law needs a profile decision, a unit-type decision per article, dependency mapping, and human approval per unit. Skipping any of those silently destroys legal meaning — exactly what the strategy doc was written to prevent. Doing two more documents in a rush is a worse outcome than doing one document carefully.

**Recommended next safest source-ingestion path:**

1. Continue the PDPL manual path only after pilot owner approval and Arabic governing text verification are complete. The current PDPL seed is verified for demo only and contains only the first three source units.
2. Prepare or confirm its `profile` manually as a separate JSON, reviewed by a human.
3. Hand-author the source units (one per article/section) in a new seed module, mirroring the ECL pattern.
4. Hand-author the dependency rows. Be explicit about cross-document dependencies if any.
5. Run the retrieval/citation tests against the new seed before exposing it. Add new evaluation scenarios that touch the new corpus.
6. Require an explicit human-approval pass before flipping `approvalStatus` from `DRAFT` to `APPROVED` for retrieval eligibility.

Do not add a generic PDF upload flow or source workbench until at least two more documents have gone through the manual path and the friction patterns are understood.

---

## 7. AI readiness

State:

- **Mock provider only.** `MockAIProvider` returns a deterministic JSON payload. No SDK, no network, no API key.
- **Provider lock-in via structural test.** `features/ai-review/tests/structural.test.ts` forbids `openai / anthropic / deepseek / @ai-sdk / @google/generative / fetch(` anywhere under `features/ai-review/`. Removing the mock requires both code change and test change — high friction by design.
- **Zod validation before write.** `AIReviewOutputSchema.safeParse(provider output)` runs before any DB write. Invalid output → throw `AI_OUTPUT_INVALID`, no claims / findings / recommendations / promptRun / audit written.
- **AI Review Dedup v1.** AI findings that duplicate existing rule findings are skipped before persistence. Existing rule findings are not mutated.
- **Hash-only `PromptRun`.** `inputHash`, `resultHash` are SHA-256; raw text is never persisted.
- **No AI path to `finalDecision`.** No service method outside `approvalsService.recordDecision` writes to that field. Verified by the evaluation scenarios.
- **No AI path to external action.** No such routes exist; verified by `tests/no-external-action.test.ts`.

**Policy decisions required before turning on a real provider** (none of which are code work — these are decisions):

1. **Confidential-data policy.** Which content can ever go to which provider? What constitutes confidential client data for the org? Where is the line documented?
2. **Approved-provider policy.** Which provider, which region, which model id, which data-handling agreement. One approved provider initially.
3. **Prompt logging policy.** The current code never persists raw prompts or completions. Is that the right default, or does the pilot need redacted/encrypted prompt storage for incident investigation? If the latter — design it before flipping the switch.
4. **Retention policy.** How long do `PromptRun` hashes live? When are they purged?
5. **Human review requirement.** The current product already requires human decision before content is "decided". Reaffirm this in the policy doc so it cannot be relaxed accidentally.
6. **Failure handling.** What happens on provider timeout, rate limit, transient invalid JSON? Currently throws and nothing is persisted — verify this is what the pilot wants (it usually is).
7. **Hallucination safety.** Real models will produce findings that look like the mock's, but with much higher variance. The current pipeline already requires human decision and supports advisory wording. Add evaluation cases that score "did the model fabricate a citation?" before the real provider is enabled to anyone external.

Until those policies exist, real AI must remain off.

---

## 8. UI / product readiness

By route, demo-ready vs. placeholder:

| Route | State | Demo risk |
|---|---|---|
| `/` dashboard | Copy is correct (advisory, source-grounded, audit, human reviewer). **Stat counters are now live** (Total reviews, Ready for review, Decided, High-risk reviews — org-scoped, read-only, Pilot Hardening 2). | Low. |
| `/reviews` list | Lists reviews for the caller's org. Works. | Low. |
| `/reviews/new` | Form. Mode select. Audience, risk tolerance, content fields. Works. | Low. |
| `/reviews/[id]` | Shows submitted content, findings with citations, "Run rule-based analysis" / "Run AI review" buttons gated by status, decision form gated by role + status, recorded decision card. "View report" link. | Low. The action buttons are clear about being deterministic vs. mock-AI. |
| `/queue` | Lists `READY_FOR_REVIEW` rows with risk badge and citation-coverage chip. Empty-state copy is correct. | Low. |
| `/reviews/[id]/report` | Server-rendered, print-styled, severity-sorted findings, citations with `legalWeight` notes, "no source citation attached" honesty. Browser Print → PDF works. | Low. This page is the strongest demo artifact. |
| `/sources` | **Static info page.** No live source unit listing, no per-unit detail. | Medium. The strongest part of the engineering work (citation grounding) is invisible from the UI. |
| `/audit` | **Live read-only viewer** (Pilot Hardening 5). Latest 50 org-scoped events, newest-first, action-aware safe-summary column. Empty state shows "No audit events recorded yet." | Low. |

**Does it feel like a controlled review gate?** Yes. The boundary notices, the role-gated buttons, the "Advisory · pending human review" chip, and the explicit advisory wording on AI buttons all reinforce that AI proposes and humans decide.

**Do users understand AI is advisory?** Yes — every AI-related affordance says "Mock AI provider only" and "advisory, pending human review". Once a real provider is enabled, this language should not be relaxed.

**Is human decision clear?** Yes. The decision form uses safe labels, requires a radio selection, captures an optional note, and the action button is the only place that flips state to `DECIDED`. The recorded decision card after submission is unambiguous.

**Are citations understandable?** Mostly. They show `policySource.name · unitLabel — title (page range)` in the review detail page and the same plus `unitType`, `legalWeight`, and the "binding/illustrative/context" explanation in the report. The downside: the ECL seed text is placeholder, so a real demo will reveal that.

**Is report wording safe?** Yes. The boundary footer is explicit and the structural test guards against drift.

**Should the dashboard counters be fixed before demo?** Done — Pilot Hardening 2 wired live counts (`reviewsService.getDashboardMetricsForUser`) for Total reviews, Ready for review, Decided, and High-risk reviews. Empty orgs show `0`, not `—`.

---

## 9. Test readiness

```
Test files:  52 passed
Tests:       432 passed
Typecheck:   no errors
Lint:        no warnings
```

Coverage by category:

- Schema / model: `features/reviews/tests/schemas.test.ts`, `features/ai-review/tests/schema.test.ts`.
- Review workflow: `features/reviews/tests/{service,analysis,analysisWithCitations}.test.ts`.
- Rule detector and Rule Coverage v1: `features/risk-rules/tests/{rules,coverageV1,structural}.test.ts`.
- AI review and AI Review Dedup v1: `features/ai-review/tests/{service,withCitations,uiGating,dedup,structural}.test.ts`.
- Source retrieval / dependencies: `features/sources/tests/{seed,retrieval,citationRetrieval,crossDocDependency,internalProposalPolicy}.test.ts`.
- Citation linking + auto-attach: `features/citations/tests/{service,attachment,uiCitations}.test.ts`.
- Approval queue + human decision: `features/approvals/tests/{service,queue,structural}.test.ts`.
- Internal review report: `features/reports/tests/{service,structural}.test.ts`.
- End-to-end evaluation scenarios: `tests/evaluation/review-scenarios.test.ts` (Step 10, 15 tests across 10 scenarios + safety invariants).
- Authorization: `tests/roles.test.ts`.
- Org isolation: `tests/orgAccess.test.ts` + cross-org cases in workflow and evaluation tests.
- Architecture / structural: `tests/architecture.test.ts`, `tests/no-external-action.test.ts`, `tests/no-chunking.test.ts`, `tests/banned-terms.test.ts`, per-feature `structural.test.ts`.
- Documentation: `tests/scope-file.test.ts`, `tests/docs.test.ts`.
- UI copy / nav: `tests/ui/{copy,nav}.test.ts`.

**Gaps that the test suite does not prove:**

1. **No test asserts that `AuditEvent.metadata` never carries raw `inputText`.** True today by inspection; trivially regressed by a single careless commit.
2. **No test exercises real Prisma against a real Postgres.** All service-layer tests use in-memory fakes. The `prismaReviewsRepository.updateDecision` etc. paths are typechecked but never executed.
3. **No test covers the `FinalDecision` enum migration.** Schema rename → silently broken `prisma migrate` if the operator runs it against an existing DB.
4. **No test covers `.env` placeholder rejection in production.** The `SESSION_SECRET` placeholder in `.env.example` would currently pass the Zod check on length alone.
5. **No test covers concurrent decisions.** Two REVIEWERs racing on the same review — the second write currently overwrites the first; only the audit log records the order. Acceptable for MVP, document it.
6. **No end-to-end browser test.** The UI is verified by structural greps on JSX, not by rendering. A single Playwright smoke for the golden path (create → analyze → decide → report) would catch regressions cheaply.
7. **Evaluation scenarios run against mock AI.** The hallucination test (§Scenario 4) verifies the rule pack's reaction to hallucination-shaped phrases, not a real model's behavior. Honest, but worth restating.

None of these gaps is a Step-10 failure — they are pilot-readiness items.

---

## 10. Pilot blockers

| Blocker | Severity | Why it matters | Recommended next action |
|---|---|---|---|
| Hardcoded dev ADMIN session (`lib/auth/session.ts`) | **Critical** (**partially mitigated, Pilot Hardening 1**) | Anyone who can reach the URL is ADMIN. None of the role/org enforcement matters at the edge. **Now: `getCurrentUser()` throws `PRODUCTION_AUTH_NOT_CONFIGURED` in production with a loud, specific message, and `DEMO_AUTH_ENABLED='true'` is rejected at env load when `NODE_ENV='production'`.** This stops accidental demo auth in production but does not yet provide a real session backend. | Implement real session-based auth (signed httpOnly cookie + server-side session store) so that production requests can actually authenticate. The guard added in Pilot Hardening 1 prevents the silent-ADMIN failure mode while real auth is being built. |
| No real auth backend | **Critical** | No login, no logout, no signup, no revocation, no SSO/OAuth/SAML, no password reset. | Pick the smallest viable backend (Auth.js / Lucia / a managed IdP) and wire it. Do not invent a custom auth. |
| `FinalDecision` enum rename has no migration | **High — plan created, execution still required (Pilot Hardening 4)** | `prisma migrate dev` against an existing DB will fail or require manual SQL. Decision values from old environments cannot map cleanly. | **Plan:** [`./FINAL_DECISION_MIGRATION_PLAN.md`](./FINAL_DECISION_MIGRATION_PLAN.md) — operator runbook with pre-migration checks, two strategies (`ALTER TYPE ... RENAME VALUE` for non-empty DBs; Prisma drop/recreate for empty dev DBs), exact PostgreSQL SQL, validation queries, rollback notes, and a 10-step operator checklist. **Still required:** an operator must run the steps against each environment (local dev, pilot, prod-when-it-exists). No DB has been migrated by this branch. |
| Confidential-data policy missing | **High** | The product scope already forbids real confidential data with external AI. There is no written policy that says where the line is for *this* pilot. | Write a one-page policy with the pilot owner: what data may enter Trust Gate, what may not, what triggers escalation. |
| Approved AI-provider policy missing | **High** | Cannot turn on a real model without one. | Pick a single provider + model + region. Sign a DPA. Document it. Then change the structural test. |
| Source corpus is still demo/planning-heavy | **Medium** | ECL source units still show placeholder article text. The internal proposal policy is `[DEMO]` draft material only and blocked from production retrieval. PDPL has exactly three verified-for-demo source units, but the full PDPL is not ingested and Arabic governing text verification/pilot owner approval remain pending. | Continue the manual PDPL path by verifying Arabic governing text, securing pilot owner approval, and adding only carefully reviewed source units with tests. Do not bulk import or present demo policy as official. |
| Production deployment / security review | **Medium** | No `Dockerfile`, no CI/CD recorded in repo, no documented `ALLOWED_ORIGINS` per environment, no rate limit, no observability. | Decide host (Vercel-style or self-hosted). Write a minimal deploy doc. Have someone other than the implementer review it. |
| Seed / demo data strategy | **Mitigated (Pilot Hardening 3)** | Demoing on a fresh DB shows nothing. Demoing on real data leaks something. | **Done:** `prisma/seed.ts` + `features/reviews/seed/demoData.ts` seed 5 synthetic demo reviews (one per relevant mode, plus one DECIDED review wired to its report). Structural tests in `features/reviews/seed/tests/demoData.test.ts` ban real-looking emails/phones/companies and dangerous wording in advisory text. ECL source corpus is seeded in the same pass. Documented in [`./DEMO_DATA.md`](./DEMO_DATA.md). Idempotent via the `[DEMO]` title marker. |
| Dashboard placeholder counters | **Mitigated (Pilot Hardening 2)** | "—" everywhere read as "broken". | **Done:** dashboard now shows live org-scoped counts for Total reviews, Ready for review, Decided, and High-risk reviews via `reviewsService.getDashboardMetricsForUser`. Read-only, no schema change. |
| `SESSION_SECRET` placeholder is not detected | **Low** | A pilot deployed with the example value passes Zod (length is fine). | Add a refusal on a known list of placeholder strings when `NODE_ENV=production`. |
| No real-Prisma integration test | **Low** | Repository code is typechecked but not exercised. Migration drift can ship silently. | Add one smoke test that boots Prisma against a disposable Postgres in CI, runs one create + one read + one update. |

---

## 11. Recommended next branches

### Branch A — `pilot-hardening`

- **Goal:** make the existing MVP safe to demo internally to non-engineers and safe to run in a real environment with real (but synthetic) users.
- **Do:** implement real auth + session; emit and apply the `FinalDecision` migration; add the placeholder-secret refusal; document the deploy path; add one Playwright smoke; add the audit-no-raw-text test.
- **Do not:** ingest more documents; add a real AI provider; change the schema beyond the migration; redesign the UI; add export formats; add an upload route.
- **Risk level:** Low. Each item is bounded and tested against the existing rails.
- **Recommended order:** 1st. Without this, no other work can be shown off.

### Branch B — `source-ingestion-manual-profile`

- **Goal:** ingest one more real document end-to-end via the manual-profile path, so the team learns the friction and writes a real ingestion guide.
- **Do:** pick one document; author its profile by hand; author source units by hand; author dependency rows by hand; add evaluation scenarios that cite the new corpus; require human approval before flipping `approvalStatus`.
- **Do not:** add a generic upload UI; add PDF parsing; add embeddings; add vector search; add a source workbench; introduce universal document splitting; ingest more than one document in this branch.
- **Risk level:** Medium. The risk is *quality*, not implementation — a sloppy second ingestion destroys the credibility of the first.
- **Recommended order:** 2nd. Only valuable after Branch A — without real auth, you cannot demo who approved the unit.

### Branch C — `real-ai-provider-prep`

- **Goal:** prepare to wire an approved real AI provider without doing so yet.
- **Do:** write the confidential-data policy and the approved-provider policy; write the retention and prompt-logging policy; add an `AIProvider` adapter shape behind a build-time switch that still defaults to mock; design (but do not implement) the failover and timeout behavior; add evaluation cases for fabricated citations.
- **Do not:** import any provider SDK; remove the structural ban; ship a flag that any operator can flip without policy approval; expose any real provider in development; touch confidential data.
- **Risk level:** High if rushed, low if held to policy-first.
- **Recommended order:** 3rd. Real AI must come after auth (Branch A) and after the source workbench (Branch B), because a real model with no real auth and a single placeholder corpus is the worst-case demo.

### Critique of the stated preferred direction

The user's preferred direction — pilot-hardening, then one-document source ingestion, then delay real AI until auth + confidential-data + source policies are ready — is the correct sequencing. Reasons:

- **Auth first** because nothing downstream is real until the role/org guards are real at the edge.
- **One real document next** because the citation foundation is the product's strongest differentiator and demoing on placeholder text undersells it. One document teaches the team where the manual-profile path is painful; that pain shapes the eventual workbench.
- **Real AI last** because (a) it is the most regulated decision, (b) it has the most policy prerequisites, (c) the current mock provider already exercises the structural pipeline, and (d) turning it on without policies invites the exact "AI signs off on legal content" failure mode the product was built to prevent.

The only honest pushback: do not let "delay real AI" turn into "delay forever". Set a calendar checkpoint for when the policies must be drafted, independent of engineering progress. If the policies are not drafted by that date, the pilot owner has a process problem to solve before any code work is useful.

---

## 12. Final recommendation

Cut a `pilot-hardening` branch and treat it as the only active work-stream. Scope it tightly to the blockers in §10 marked Critical/High plus the dashboard-counter and placeholder-secret items. Do not let Branch B or Branch C work begin until Branch A merges. While Branch A is in flight, the pilot owner should draft the confidential-data policy and the approved-provider policy on paper — those are not engineering work and they unlock Branch C the moment Branch A is done.

Do not demo the current `main` to anyone outside the engineering team. Do not deploy to any environment reachable beyond localhost until Branch A merges. Do not ingest more documents until at least one human has walked through the manual-profile path on a single real document.

The MVP build-order is complete. The MVP is not pilot-ready. Those are different milestones. Treat them that way.
