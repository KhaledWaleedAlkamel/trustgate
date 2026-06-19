# Project Checkpoint — Current State After PDPL Article 20 Breach Notification

This is a current engineering snapshot of LeenAI Trust Gate after the PDPL Article 20 personal-data breach notification source-unit and advisory finding pass. It exists so a new contributor (or future-you) can pick up without re-reading the entire transcript. It is documentation only.

For binding rules see [`TRUST_GATE_SCOPE.md`](../TRUST_GATE_SCOPE.md), [`SOURCE_INGESTION_STRATEGY.md`](./SOURCE_INGESTION_STRATEGY.md), [`SOURCE_INVENTORY.md`](./SOURCE_INVENTORY.md), [`SOURCE_INGESTION_PRIORITY_MATRIX.md`](./SOURCE_INGESTION_PRIORITY_MATRIX.md), [`source_profiles/PDPL_SOURCE_PROFILE.md`](./source_profiles/PDPL_SOURCE_PROFILE.md), [`source_profiles/NCA_ECC_SOURCE_PROFILE.md`](./source_profiles/NCA_ECC_SOURCE_PROFILE.md), [`source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md`](./source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md), and [`source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md`](./source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md).

For manager-facing pilot walkthroughs, see [`PILOT_DEMO_SCRIPT.md`](./PILOT_DEMO_SCRIPT.md).

---

## 1. Product purpose and boundaries

**Trust Gate** is a pre-publication and pre-commitment review gate. It reviews risky content before it is published, sent, submitted, or relied upon. It flags unsupported claims, misleading wording, privacy/confidentiality risks, commercial commitments, AI hallucination risk, and escalation needs. It may suggest safer wording.

**Trust Gate does not:** approve, send, publish, file, certify compliance, or provide a legal opinion. Every finding is advisory and pending a human reviewer's internal review decision.

**Build-now review modes:** `AI_OUTPUT_SOURCE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW`.

**Final decision values (recorded by humans only):** `APPROVED_FOR_USE` · `NEEDS_REVISION` · `ESCALATE_TO_LEGAL` · `REJECTED`. Safe UI labels in this order: "Approved for internal use" · "Needs revision" · "Escalate for expert review" · "Do not use". AI, rule-based analysis, and source retrieval must never set `finalDecision`.

**Explicitly NOT in MVP:** client portal, court tracking, Najiz integration, billing, full case management, automatic email/publishing/filing, contract approval, legal advice, compliance certification, or real confidential client data with an external AI provider.

---

## 2. Completed roadmap steps

| Step | Title | Status |
|---|---|---|
| 1 | Scope document (`TRUST_GATE_SCOPE.md`) | ✅ |
| 2 | Prisma schema | ✅ |
| 3 | Next.js skeleton + lib (auth/security/audit/env) + base tests | ✅ |
| 4 | Review workflow without AI (`createReviewRequest`, list, detail, audit) | ✅ |
| 5 | Rule-based deterministic risk detector + Claim/RiskFinding writes + DRAFT-only guard | ✅ |
| 6 | Gated AI advisory review (`AI_MODE=mock` default, optional server-side OpenAI mode) with Zod-validated structured output + PromptRun + `READY_FOR_REVIEW`-only + once-per-review guards | ✅ |
| 7 | Source/citation foundation (PolicySource, SourceUnit, SourceDependency, FindingSourceCitation) + ECL seed + ingestion strategy doc | ✅ |
| 7B | Auto-attach citations to rule-based and AI findings (cross-document dependency-safe) | ✅ |
| 7C | UI shell upgrade (sidebar / header / dashboard / cards / advisory copy) | ✅ |
| 8 | Approval queue + human decision (queue page, decision form, ApprovalRecord, `REVIEW_DECISION_RECORDED` audit) | ✅ |
| 9 | Internal review report (HTML report page, printable, source-citation-honest, decision-honest) | ✅ |
| 10 | Evaluation tests (deterministic end-to-end review scenarios over the existing pipeline) | ✅ |
| Rule Coverage v1 | Expanded deterministic rule coverage for current MVP risk categories | ✅ |
| AI Review Dedup v1 | AI findings are deduped against existing rule findings before persistence | ✅ |
| Source Retrieval v2 | Category-seeded, ranked citation bundles with dependency expansion; only primary source units are persisted until citation roles exist | ✅ |

---

## 3. Current architecture

```
app/
├── (dashboard)/
│   ├── layout.tsx              Sidebar + Header shell
│   ├── page.tsx                Dashboard
│   ├── intro/page.tsx          Onboarding / intro page
│   ├── reviews/{page,[id]/page,[id]/report/page,new/page}.tsx
│   ├── queue/page.tsx          Live approval queue (Step 8)
│   ├── sources/page.tsx        Static info
│   └── audit/page.tsx          Static info
├── layout.tsx                  Root <html>
└── globals.css

components/
├── layout/{Sidebar,Header,Nav}.tsx
└── ui/{Card,StatCard,SeverityBadge,BoundaryNotice,PageHeader,ApprovalDecisionForm,ReviewReport}.tsx

features/                       Feature-modular business logic
├── reviews/                    {schemas,types,repository,service,actions,analyze}.ts + tests
├── risk-rules/                 deterministic rule pack + service + tests
├── claims/                     ClaimRecord + repository
├── findings/                   RiskFindingRecord + repository
├── ai-review/                  schemas, types, provider, mockProvider, service, persist, tests
├── prompt-runs/                {types, repository, ...stubs}
├── recommendations/            {types, repository, ...stubs}
├── sources/                    types, schemas, repository, retrieval, citationRetrieval, service, seed/, tests
├── citations/                  types, repository, service, attachmentService, tests
├── audit/                      schemas + service wrapper
└── approvals/                  schemas + types (stubs — implemented in Step 8)

lib/
├── auth/session.ts             Dev-only `getCurrentUser()` (TODO real auth before pilot)
├── audit/log.ts                AuditAction union + InMemoryAuditLogger
├── db/prisma.ts                Single PrismaClient singleton
├── env.ts                      Zod-validated env loader
└── security/{roles,orgAccess,uploads}.ts

prisma/schema.prisma            13 models (see §6)
docs/{SOURCE_INGESTION_STRATEGY,SOURCE_INVENTORY,PROJECT_CHECKPOINT}.md
docs/source_profiles/PDPL_SOURCE_PROFILE.md
docs/source_profiles/PDPL_SOURCE_UNITS_PLAN.md
docs/source_profiles/PDPL_ARTICLE_MAP.md
docs/source_profiles/NCA_ECC_SOURCE_PROFILE.md
docs/source_profiles/NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md
docs/source_profiles/NCA_ECC_CONTROL_MAP.md
tests/                          Cross-cutting tests + tests/helpers/fakes.ts
```

**Layering rules (enforced by `tests/architecture.test.ts` and structural tests):**

- `app/` is thin: routing + JSX only. No `@prisma/client`, no `@/lib/db/prisma`.
- `features/<f>/actions.ts` — server actions; call services.
- `features/<f>/service.ts` — business rules, authz, validation, audit.
- `features/<f>/repository.ts` — the only place that imports `@/lib/db/prisma`.
- Each feature exposes `schemas.ts`, `types.ts`, `repository.ts`, `service.ts`, `actions.ts`.

---

## 4. Current feature folders

| Folder | Purpose | State |
|---|---|---|
| `reviews/` | `ReviewRequest` CRUD, rule analysis orchestration, page wiring | live |
| `risk-rules/` | Deterministic rule pack split by category (misleading, privacy, legal, commercial, ai-hallucination) | live |
| `claims/` | `Claim` writes from analyzer | live |
| `findings/` | `RiskFinding` writes + `listByReview` | live |
| `ai-review/` | Gated AI advisory provider + Zod validation + persist | live |
| `prompt-runs/` | `PromptRun` (hashes + tokens; no raw text) | live |
| `recommendations/` | `Recommendation` writes from AI | live |
| `sources/` | `PolicySource` + `SourceUnit` + `SourceDependency` + retrieval | live |
| `citations/` | `FindingSourceCitation` write + enriched read + auto-attach service | live |
| `audit/` | `AuditEvent` writer (Prisma-backed `AuditLogger`) | live |
| `approvals/` | `ApprovalRecord` writes + queue listing + `recordDecisionAction` (REVIEWER/ADMIN only) | live |
| `reports/` | Read-only aggregator over reviews/claims/findings/recommendations/citations/approvals; renders `ReviewReport` | live |

---

## 5. Current review workflow

```
DRAFT
  │  createReviewRequestAction (CONTRIBUTOR / REVIEWER / ADMIN, Zod input)
  │  → AuditEvent REVIEW_REQUEST_CREATED
  ▼
DRAFT
  │  analyzeReviewAction (deterministic rule pack)
  │  → Claim + RiskFinding rows
  │  → auto-attach approved SourceUnits via citationsService
  │  → AuditEvent REVIEW_REQUEST_ANALYZED
  ▼
READY_FOR_REVIEW
  │  runAIReviewAction (mock provider, once per review)
  │  → AIReviewOutputSchema validation (Zod) BEFORE any write
  │  → Claim + RiskFinding + Recommendation + PromptRun
  │  → auto-attach approved SourceUnits per AI finding
  │  → AuditEvent AI_REVIEW_COMPLETED
  ▼
READY_FOR_REVIEW
  │  recordDecisionAction (REVIEWER / ADMIN only; Zod-validated RecordApprovalSchema)
  │  → ApprovalRecord with FinalDecision + optional reviewerNote
  │  → ReviewRequest.finalDecision set, status → DECIDED
  │  → AuditEvent REVIEW_DECISION_RECORDED
  │  → NO PromptRun, NO AI call, NO external action
  ▼
DECIDED   (terminal; cannot be re-analyzed or re-AI'd; DRAFT/DECIDED/ARCHIVED reject further decisions with INVALID_REVIEW_STATUS)
```

**Guards:**

- Analyze: only `DRAFT` (prevents duplicate claims/findings).
- AI review: only `READY_FOR_REVIEW`, and only if no `PromptRun` exists yet.
- All paths: role check → org-scoped fetch → status guard → action.
- Cross-org access throws `NotFoundError`, not `Forbidden` (no existence leak).

---

## 6. Source / citation strategy

> **Status update:** the source corpus has since advanced past the demo-seed era described
> in the narrative below. The **live corpus is now five fully-ingested semantic documents
> (151 source units, all `ACTIVE_SELECTIVE` and live for retrieval)** — see the "Source
> library status (current)" bullet and `docs/SOURCE_INVENTORY.md` /
> `docs/NEXT_SESSION_HANDOFF.md`. The selective-seed details that follow are kept as the
> milestone history of how that corpus was built.

**Prisma models in this layer:** `PolicySource`, `SourceUnit`, `SourceDependency`, `FindingSourceCitation`.

- **No universal chunking.** No `SourceChunk`, no embeddings, no vector search, no dynamic PDF parsing. Enforced by `tests/no-chunking.test.ts`.
- **Document profile per `PolicySource`** (`profile Json?`): `sourceType`, `structureType`, `defaultUnitType`, `hasChapters`, `hasDefinitions`, `hasExamples`, `dependencyStrategy`, `citationStyle`, `governingTextNote`, `profileNotes`.
- **Source units**: `unitType` (`ARTICLE / SECTION / CHAPTER / CLAUSE / DEFINITIONS / EXAMPLE / EXCEPTION / CONTROL / PARAGRAPH_GROUP / COMBINED_UNIT / CROSS_LAW_CONTEXT`), `legalWeight` (`BINDING / INTERPRETIVE / ILLUSTRATIVE / INTERNAL_POLICY / CONTEXT_ONLY`), `isGlobalContext`, `approvalStatus`.
- **Approval = retrieval / citation eligibility only.** Not legal approval, not compliance certification. The wording is enforced in the strategy doc and on every UI surface.
- **Dependencies** are explicit (`DEFINES / DEPENDS_ON / EXCEPTION_TO / PENALTY_FOR / RELATED_TO / CONTEXT_FOR / CROSS_REFERENCES`) and may span PolicySources (cross-document context). Tested.
- **Source Retrieval v2**: deterministic category-to-unit seeding, ranked primary citation bundles, review-mode and keyword scoring, org-scoped `APPROVED` filtering, and dependency expansion into required-context and related groups.
- **Persistence limitation**: only `primarySourceUnits` are persisted to `FindingSourceCitation` because the schema has no citation role/type field yet. Required-context and related groups are returned by retrieval but intentionally not flattened into citation rows.
- **Seeded/demo source material**: Saudi E-Commerce Law (`sa-ecommerce-law`), 26 articles, 8 dependency rows, Article 1 = `DEFINITIONS` (global), Article 24 = `CROSS_LAW_CONTEXT`; plus `[DEMO] Draft Internal Proposal & Commercial Commitments Policy`, which is demo/draft source material only and not an approved real company policy.
- **Source library status (current)**: `docs/SOURCE_INVENTORY.md` and the `/sources` page now reflect the **live ingested corpus — five documents, all `ACTIVE_SELECTIVE` and live for semantic retrieval, 151 source units total**: PDPL (`sa-pdpl-full`, 42 units), PDPL Implementing Regulation (`sa-pdpl-ir-full`, 38 units), Saudi E-Commerce Law (`sa-ecommerce-law-full`, 26 units), NCA ECC-2:2024 (`sa-nca-ecc-full`, 28 units), and Generative AI Guidelines for Public — SDAIA (`sa-genai-guidelines`, 17 units; first interpretive document). All five are approved, embedded (BGE-small vectors), and eligible for retrieval/citation. **Out-of-scope / future candidates** are documented separately and remain not ingested and not live: MoC advertising/misleading-advertising enforcement source (`REFERENCE_ONLY`), NIST AI RMF (`FUTURE_SELECTIVE`, source package ready, not implemented), OWASP LLM Top 10 (`FUTURE_SELECTIVE`, source package ready, not implemented), and ISO/IEC 42001 (`EXCLUDED`, licensed standard; not ingested unless access rights are obtained). Approval/embedding control retrieval/citation eligibility only — not legal approval or compliance certification.
- **PDPL demo seed**: `sa-pdpl` is seeded from the locally verified official English SDAIA PDF for demo/internal planning support only. Seeded units include the broad Article 1 definitions unit, five narrower Article 1 definition source units, Article 5 consent, Article 10 collection/purpose limitation (`PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION`), Article 12 privacy policy/transparency, Article 13 notice at collection (`PDPL_ARTICLE_13_NOTICE_AT_COLLECTION`), Article 15 disclosure, Article 19 safeguards (`PDPL_ARTICLE_19_SECURITY_SAFEGUARDS`), and Article 20 breach notification (`PDPL_ARTICLE_20_BREACH_NOTIFICATION`). Article 5 depends on the Article 1 Personal Data and Processing definitions; Article 10 depends on the Article 1 Personal Data, Controller/Processor, and Processing definitions; Article 12 depends on the Article 1 Personal Data and Controller/Processor/Collection/Data Subject definitions; Article 13 depends on the Article 1 Personal Data and Controller/Processor/Collection/Data Subject definitions plus Article 12 transparency context; Article 15 depends on the Article 1 Personal Data and Disclosure definitions; Article 19 depends on `PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION` and `PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS`; Article 20 depends on the Article 1 Personal Data and Controller/Processor definitions plus Article 19 safeguards context.
- **Production retrieval rule**: official PDPL source units are allowed in production retrieval; demo/draft internal policy source units are blocked in production retrieval by source profile metadata.
- **Privacy disclosure retrieval**: partner/third-party disclosure findings now prefer `PDPL_ARTICLE_15_DISCLOSURE` when PDPL is seeded, with Article 1 Personal Data and Disclosure definitions exposed as required context. If PDPL Article 15 is unavailable, the existing ECL Article 5 privacy fallback still works.
- **PDPL Article 19 safeguards behavior**: personal-data safeguards/protection claims now create the specific finding "Personal data safeguards claim needs review." Generic duplicate "Personal data referenced" noise is suppressed when that safeguards finding fires. Article 19 safeguards claims preserve sentence-level matched text and cite `PDPL_ARTICLE_19_SECURITY_SAFEGUARDS` first. Manual UI verification confirmed personal-data safeguards claims cite PDPL Article 19 without broad ECL/NCA citation noise. NCA ECC regressions remain preserved, and partner disclosure still routes to PDPL Article 15.
- **PDPL Article 10 collection/purpose-limitation behavior**: purpose-change wording now creates "Personal data purpose change needs review" and collection-source wording creates "Personal data collection source needs review." Both preserve sentence-level matched text, suppress overlapping generic "Personal data referenced" noise, and cite `PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION` first. Partner disclosure still routes to PDPL Article 15; safeguards still route to PDPL Article 19; NCA cybersecurity compliance claims still route to NCA ECC.
- **PDPL Article 13 notice-at-collection behavior**: personal-data collection statements that lack clear notice/transparency details now create "Personal data collection notice may be incomplete." Default severity is `YELLOW`; sensitive, location, health, children/minor, or broad third-party sharing collection wording escalates to `RED`. The finding preserves sentence-level matched text, suppresses overlapping generic "Personal data referenced" noise, and cites `PDPL_ARTICLE_13_NOTICE_AT_COLLECTION` first. Article 10 still wins for purpose-change or third-party/public-source collection; Article 12 still wins for privacy-policy availability/completeness wording; Article 15 and Article 19 still win for disclosure and safeguards wording.
- **PDPL Article 20 breach-notification behavior**: personal-data breach, leak, exposure, unauthorized access, compromise, data-incident, or security-incident wording with delayed, optional, discretionary, or vague notification now creates "Personal data breach notification needs review." Explicit exposure/unauthorized access, delayed/discretionary notification, and sensitive/location/health/children/minor/credential/ID/financial data wording are `RED`; less explicit incident-process wording is `YELLOW`. The finding preserves sentence-level matched text, suppresses overlapping generic "Personal data referenced" and safeguards noise, and cites `PDPL_ARTICLE_20_BREACH_NOTIFICATION` first. Article 19 still wins for general safeguards/security-control claims without breach-notification wording.
- **Source prioritization**: `docs/SOURCE_INGESTION_PRIORITY_MATRIX.md` classifies source documents by ingestion depth. Manager preference is KSA compliance first, so NCA ECC first-pass source grounding came before OWASP even though OWASP remains a strong AI/security candidate.
- **NCA ECC first selective seed**: NCA ECC is `SELECTIVE`, not `DEEP`. Planning docs exist for the source profile, acquisition checklist, and control map. The first five NCA ECC demo/internal retrieval source units are seeded: `NCA_ECC_SCOPE_APPLICABILITY`, `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT`, `NCA_ECC_2_7_DATA_INFORMATION_PROTECTION`, `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT`, and `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY`.
- **NCA ECC document facts**: Essential Cybersecurity Controls (ECC – 2: 2024), National Cybersecurity Authority, Public / TLP White, English version available, Arabic version binding for meaning/interpretation, 4 main domains, 28 subdomains, 108 main controls, and 92 subcontrols.
- **NCA ECC rule/citation behavior**: NCA/cybersecurity compliance claims now create the specific finding "NCA cybersecurity compliance claim needs evidence." Access-control claims preserve sentence-level matched text and cite `Essential Cybersecurity Controls (ECC - 2: 2024) · Control 2.2 — Identity and access management`. Third-party/vendor claims preserve sentence-level matched text and cite `Essential Cybersecurity Controls (ECC - 2: 2024) · Control 4.1 — Third-party cybersecurity`. Incident/threat-management claims now create "Cybersecurity incident and threat management claim needs review" and cite `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT` first. Personal-data breach notification remains routed to PDPL Article 20. Manual UI verification confirmed both the access-control claim → ECC 2.2 citation and third-party/vendor claim → ECC 4.1 citation paths.
- **Pilot scenario coverage**: curated end-to-end pilot scenarios now exercise review creation, deterministic advisory findings, citation attachment, and the rule that human review remains separate from `finalDecision`. These tests are regression coverage only, not production validation.
- **Pilot demo script**: `docs/PILOT_DEMO_SCRIPT.md` provides a manager-ready walkthrough for the six tested pilot scenarios, current source coverage, source inventory status, demo flow, limitations, and next phase.

| Scenario | Expected primary source unit | Status |
|---|---|---|
| PDPL purpose-change | `PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION` | Tested |
| PDPL notice at collection | `PDPL_ARTICLE_13_NOTICE_AT_COLLECTION` | Tested |
| PDPL breach notification | `PDPL_ARTICLE_20_BREACH_NOTIFICATION` | Tested |
| NCA access control | `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT` | Tested |
| NCA incident/threat management | `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT` | Tested |
| NCA third-party cybersecurity | `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY` | Tested |

- **NIST and OWASP package status**: normalized source packages exist at `docs/source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md` and `docs/source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md`. They are not implemented, not production eligible, and require source custody/version verification plus owner approval before any retrieval/citation eligibility. Both are non-binding international guidance and do not prove KSA legal or regulatory compliance.
- **Planning docs**: `docs/SOURCE_INVENTORY.md`, `docs/SOURCE_INGESTION_PRIORITY_MATRIX.md`, `docs/SOURCE_INGESTION_STRATEGY.md`, PDPL profile/plan/map/checklist docs, NCA ECC profile/checklist/control-map docs, and NIST/OWASP source packages track source work. PDPL (42), PDPL Implementing Regulation (38), Saudi E-Commerce Law (26), NCA ECC-2:2024 (28), and SDAIA Generative AI Guidelines (17) are now ingested, approved, and embedded for retrieval. NIST and OWASP remain not seeded; pilot owner approval, Arabic binding-language verification, and source custody/version verification remain pending.
- **Auto-attach**: rule-based and AI findings both auto-attach approved source units via `citations.attachmentService.attachCitationsForFinding`. `quote` and `relevanceNote` are left `null` until a human reviewer enriches them.

---

## 7. AI provider status

- **Default provider: `MockAIProvider`** (`AI_MODE=mock`). Deterministic, no API key, no SDK, no network.
- **Optional real provider: `AI_MODE=openai`**. Server-side only, requires `OPENAI_API_KEY`, and defaults `OPENAI_MODEL` to `gpt-4o-mini` when unset.
- **Optional real provider: `AI_MODE=deepseek`**. Server-side only, requires `DEEPSEEK_API_KEY`, defaults `DEEPSEEK_MODEL` to `deepseek-chat`, and defaults `DEEPSEEK_BASE_URL` to `https://api.deepseek.com`.
- `provider.ts` lazily resolves the configured provider at run time. Missing provider keys and unknown `AI_MODE` values fail clearly during server-side env validation.
- Real provider adapters use only review text, deterministic findings, and approved retrieved source units supplied by the app. They do not expose API keys to client code and tests mock all real-provider calls.
- **Citation safety**: AI source references are filtered to supplied `source_unit_id` values. Invented source IDs are ignored.
- **Prompt safety**: real-provider system prompts state advisory review support only, no legal advice, no compliance certification, no approve/reject action, no publish/send/file/submit/authorize action, use only provided approved source units, and human reviewer records the final internal decision.
- **Local setup for OpenAI mode**:
  - `AI_MODE=openai`
  - `OPENAI_API_KEY=your_server_side_key`
  - `OPENAI_MODEL=gpt-4o-mini`
- **Local setup for DeepSeek mode**:
  - `AI_MODE=deepseek`
  - `DEEPSEEK_API_KEY=your_server_side_key`
  - `DEEPSEEK_MODEL=deepseek-chat`
  - optional `DEEPSEEK_BASE_URL=https://api.deepseek.com`
- Never commit API keys. Keep `.env.local` out of Git, test first with safe demo text only, and remember API usage may cost money depending on the provider account.
- Structural tests forbid model SDK imports in the AI review service/provider layer, allow `fetch` only through the shared real-provider adapter path, and scan app/component code for provider API keys.
- **Validation**: `AIReviewOutputSchema` (Zod) runs *before* any DB write. Invalid output → throw `AI_OUTPUT_INVALID`, no claims/findings/recommendations/promptRun/audit written.
- **AI Review Dedup v1**: AI findings that duplicate existing rule findings by category, normalized title, and evidence overlap are skipped. Existing rule findings are not mutated.
- **PromptRun stores hashes only** (`inputHash`, `resultHash` are SHA-256) + `tokenInput`, `tokenOutput`, `model`, `promptVersion`. No raw prompt or completion is persisted.
- AI cannot set `finalDecision` (strict schema, no code path; verified by tests).
- AI cannot reach external action routes (none exist; verified by `tests/no-external-action.test.ts`).

A real provider is now gated and opt-in only. Use of confidential or company-sensitive text with any external provider remains out of scope until an approved-provider policy and confidential-data policy are decided.

---

## 8. Security assumptions

1. **Organization-level data isolation.** Every read/write is org-scoped at the service layer; cross-org access throws `NotFoundError`. Repository fetches use `findByIdInOrg`.
2. **Role-based access control.** `UserRole = ADMIN | REVIEWER | CONTRIBUTOR | VIEWER`. Each service action declares its allowlist.
3. **Server-side authorization.** Role + status guards live in services, not in pages. UI hiding (e.g. the AI button only on `READY_FOR_REVIEW`) is sugar; the service rejects regardless.
4. **Zod input validation.** Every `actions.ts` parses input through a Zod schema (`CreateReviewRequestSchema`, `RecordApprovalSchema`, `AIReviewOutputSchema`).
5. **Upload safety policy** declared in `lib/security/uploads.ts` (MIME allowlist, size cap, sanitized filename). No upload routes wired yet.
6. **CSRF strategy** = Next.js server actions' built-in origin checks (`next.config.mjs` `allowedOrigins`). No public mutation routes exist.
7. **Session/auth**: dev-only `getCurrentUser()` returns a hardcoded user when `NODE_ENV !== "production"`. **Replace before pilot.**
8. **No real confidential data in development.** Seeds are synthetic.
9. **No external AI provider for confidential data without approval.** Default provider is mock; OpenAI and DeepSeek modes are explicit, server-side, and require provider-specific API keys.
10. **Audit log** is the system of record. `AuditAction` union includes `REVIEW_REQUEST_CREATED`, `REVIEW_REQUEST_ANALYZED`, `AI_REVIEW_COMPLETED`, `SOURCE_UNIT_APPROVED`, `SOURCE_UNIT_DEPRECATED`, `APPROVAL_RECORDED`, `REVIEW_DECISION_RECORDED`, `PROMPT_RUN_RECORDED`, `REVIEW_REQUEST_UPDATED`.
11. **No external action routes.** `tests/no-external-action.test.ts` scans `app/` for forbidden segments (`send/publish/submit/commit/email/filing/deliver`) and fails the suite on any match.
12. **Banned models absent.** `Matter`, `Case`, `LegalCase` are forbidden as model/class/interface/type names anywhere in `app/`, `components/`, `lib/`, `prisma/`. Enforced by `tests/banned-terms.test.ts`.

---

## 9. Test status

```
Test Files: 58 passed
Tests:      560 passed
Typecheck:  no errors
Lint:       no warnings
```

**Coverage by category:**

- Schema / model: `features/reviews/tests/schemas.test.ts`, `features/ai-review/tests/schema.test.ts`, profile schemas in `features/sources/`.
- Review workflow: `features/reviews/tests/{service,analysis,analysisWithCitations}.test.ts`.
- Rule detector and Rule Coverage v1: `features/risk-rules/tests/{rules,coverageV1,structural}.test.ts`.
- AI review and AI Review Dedup v1: `features/ai-review/tests/{service,withCitations,uiGating,dedup,structural}.test.ts`.
- Source retrieval: `features/sources/tests/{seed,retrieval,citationRetrieval,crossDocDependency,internalProposalPolicy,ncaEccSeed}.test.ts`.
- Citation linking + auto-attach: `features/citations/tests/{service,attachment,uiCitations}.test.ts`.
- Audit logging: `features/audit/tests/inMemoryLogger.test.ts` + side-effect assertions in workflow tests.
- Authorization: `tests/roles.test.ts`.
- Org isolation: `tests/orgAccess.test.ts` + cross-org cases in workflow tests.
- Approval queue + human decision: `features/approvals/tests/{service,queue,structural}.test.ts`.
- Internal review report: `features/reports/tests/{service,structural}.test.ts`.
- End-to-end evaluation scenarios: `tests/evaluation/review-scenarios.test.ts` (Step 10).
- Architecture / structural: `tests/architecture.test.ts`, `tests/no-external-action.test.ts`, `tests/no-chunking.test.ts`, `tests/banned-terms.test.ts`, per-feature `structural.test.ts`.
- Documentation: `tests/scope-file.test.ts`, `tests/docs.test.ts`.
- UI copy / nav: `tests/ui/{copy,nav}.test.ts`.

Fake repositories for tests live in `tests/helpers/fakes.ts` so integration tests can wire real services against in-memory storage with zero DB.

---

## 10. Step 8 — Approval queue + human decision (✅ completed)

**Goal achieved:** humans record `FinalDecision` for `READY_FOR_REVIEW` reviews and the review moves to `DECIDED`. AI, rule-based analysis, and source retrieval have no code path that sets `finalDecision`.

**Behavior delivered:**

- Approval queue is implemented and live at `/queue`.
- `READY_FOR_REVIEW` reviews appear in the queue for the caller's organization only; `DRAFT`, `DECIDED`, `ARCHIVED`, and other-org reviews are excluded.
- Each queue row shows title, mode, `riskLevel`, `createdAt`, and a citation-coverage chip (`Source-grounded` / `No citations yet`).
- `REVIEWER` and `ADMIN` can record an internal review decision via the decision form on the review detail page.
- `CONTRIBUTOR` and `VIEWER` cannot record decisions — the form is not rendered for them, and `approvalsService.recordDecision` rejects with `FORBIDDEN_ROLE` regardless of UI.
- Recording a decision creates an `ApprovalRecord` (with optional `reviewerNote`).
- Recording a decision updates `ReviewRequest.finalDecision`.
- Recording a decision updates `ReviewRequest.status` to `DECIDED`.
- Recording a decision writes an `AuditEvent` with action `REVIEW_DECISION_RECORDED` (carrying `organizationId`, `actorId`, `entityType=ReviewRequest`, `entityId`, `metadata.decision`).
- AI, rule-based analysis, and source retrieval cannot set `finalDecision` — there is no service or repository method that lets them do so, and structural tests forbid AI/PromptRun/external imports inside the approvals layer.
- The decision path does not call any AI provider, does not create a `PromptRun`, and does not trigger any external send/publish/file action. Enforced by behavioral tests and structural greps.
- Cross-organization decision attempts throw `NotFoundError` (NOT_FOUND-style behavior) and never leak existence; foreign reviews are untouched and no audit event is written.
- Decisions are refused with `INVALID_REVIEW_STATUS` for `DRAFT`, `DECIDED`, and `ARCHIVED` reviews.

**Allowed `finalDecision` values (recorded only by REVIEWER or ADMIN):**

- `APPROVED_FOR_USE`
- `NEEDS_REVISION`
- `ESCALATE_TO_LEGAL`
- `REJECTED`

**Safe UI labels (in the same order):**

- "Approved for internal use"
- "Needs revision"
- "Escalate for expert review"
- "Do not use"

Dangerous wording (`legally approved`, `compliant`, `certified`, `legal opinion`, `automatic approval`, `safe`) is banned in user-facing copy. Enforced by `features/approvals/tests/structural.test.ts` scanning `app/` and `components/`.

**Files added / changed in Step 8:**

- `features/approvals/{repository,service,actions,schemas,types}.ts` — implementations (previously stubs).
- `features/approvals/tests/{service,queue,structural}.test.ts` — 32 tests covering tests 1–27 from the Step 8 brief.
- `features/reviews/repository.ts` — added `listByStatusInOrg` and `updateDecision`.
- `app/(dashboard)/queue/page.tsx` — live server component.
- `app/(dashboard)/reviews/[id]/page.tsx` — decision form gated to `REVIEWER`/`ADMIN` and `READY_FOR_REVIEW`; recorded decision card rendered when status is `DECIDED`.
- `components/ui/ApprovalDecisionForm.tsx` — decision form component (radio options + reviewer note).
- `lib/audit/log.ts` — added `REVIEW_DECISION_RECORDED` to the `AuditAction` union.
- `prisma/schema.prisma` — `FinalDecision` enum renamed: `SAFE / NEEDS_EDITS / NEEDS_EXPERT_REVIEW / DO_NOT_USE` → `APPROVED_FOR_USE / NEEDS_REVISION / ESCALATE_TO_LEGAL / REJECTED`.
- `TRUST_GATE_SCOPE.md` — Final Decision Values section rewritten with new enum + safe labels + dangerous-word ban.
- `tests/helpers/fakes.ts` and the inline fakes in `features/reviews/tests/{service,analysis}.test.ts` and `features/ai-review/tests/service.test.ts` — extended to implement `listByStatusInOrg` and `updateDecision`.

---

## 11. Step 9 — Internal review report (✅ completed)

**Goal achieved:** a printable internal review report at `/reviews/[id]/report` aggregates existing review state. It does not own state, does not mutate state, and does not create a fake audit trail.

**Report access policy (Step 9, post-hardening):**

| Role | Same-org reports | Cross-org reports |
|---|---|---|
| `ADMIN` | All reviews in the org | Denied — returns `null` |
| `REVIEWER` | All reviews in the org | Denied — returns `null` |
| `CONTRIBUTOR` | Only reviews they themselves created (`review.createdById === user.id`) | Denied — returns `null` |
| `VIEWER` | No report access in the MVP | Denied — returns `null` |

The rule is implemented in `features/reports/service.ts` as `canAccessReport(user, review)` and applied inside `getReportForUser`. Every denial returns `null`; the page maps that to `notFound()`. No throws, no audit writes, no existence leak — the response shape is identical whether the review doesn't exist, lives in another org, or is hidden by the policy.

**Behavior delivered:**

- New route: `app/(dashboard)/reviews/[id]/report/page.tsx` — server-rendered HTML report.
- New component: `components/ui/ReviewReport.tsx` — printable layout with `@media print` rules that hide app chrome.
- New feature folder: `features/reports/{types,schemas,repository,service,actions}.ts`. `service.ts` composes existing repositories — it does not introduce its own database table.
- "View report" link added to the review detail page.
- Print/PDF export is delegated to the browser's native Print menu (Cmd-P / Ctrl-P → Save as PDF). No PDF library, no upload, no download route, no email/publish/file action — `tests/no-external-action.test.ts` still passes.
- Report content:
  - Review metadata (title, mode, status, riskLevel, createdAt, organizationId, audience).
  - Human decision section — shows the safe label (`Approved for internal use` / `Needs revision` / `Escalate for expert review` / `Do not use`) only when `finalDecision` is recorded; otherwise renders "No final decision recorded yet …".
  - Claims list (uses new `ClaimsRepository.listByReview`).
  - Risk findings ordered by severity (BLACK → RED → YELLOW → GREEN), each with category, escalation flag, explanation, evidence, recommendations, and citations.
  - Each citation labelled with `unitType` and `legalWeight`; `ILLUSTRATIVE` carries an explicit "not a binding rule" note so reviewers don't treat examples as obligations.
  - Findings without citations render "No source citation attached." — never fake grounding.
  - Boundary footer reiterates: internal advisory review summary; not external sign-off, not compliance certification, not legal advice, not permission to publish/send/file.
- Wording boundaries enforced by `features/reports/tests/structural.test.ts`:
  - Banned phrases (`legally approved`, `compliant`, `certified`, `legal opinion`, `automatic approval`, the standalone word `safe`) absent from the report page and the `ReviewReport` component.
  - The word `chunk` is absent from the report page and component (source-ingestion strategy alignment).
  - Report page does not import Prisma directly.
  - Reports service does not import an AI provider, does not call `fetch(`, does not write `PromptRun`, does not call `updateDecision` / `updateAnalysisOutcome`, and does not write `ApprovalRecord`.
- Behavioral tests in `features/reports/tests/service.test.ts` cover:
  - Org isolation; cross-org access returns `null` (no existence leak).
  - Per-role access matrix above — ADMIN/REVIEWER same-org allowed, CONTRIBUTOR own-only, VIEWER denied; cross-org denied for every role.
  - Denial side-effects: VIEWER, "not the author" CONTRIBUTOR, and cross-org access all leave `ReviewRequest.status`, `finalDecision`, `ApprovalRecord`, and `PromptRun` untouched.
  - DECIDED reviews carry the correct safe label per enum value.
  - READY_FOR_REVIEW reviews carry `finalDecision = null` and `finalDecisionLabel = null`.
  - Claims, findings, citations, and recommendations are aggregated correctly.
  - Findings without citations are honestly returned as empty arrays.
  - No `ReviewRequest.finalDecision` mutation, no `ReviewRequest.status` mutation, no `PromptRun` created, no `ApprovalRecord` created.

**No new schema, no new Prisma model, no new audit action** for Step 9.

**Files added in Step 9:**

- `features/reports/{types,schemas,repository,service,actions}.ts`
- `features/reports/tests/{service,structural}.test.ts` — 25 tests
- `app/(dashboard)/reviews/[id]/report/page.tsx`
- `components/ui/ReviewReport.tsx`

**Files extended in Step 9:**

- `features/claims/repository.ts` — added `listByReview`.
- `tests/helpers/fakes.ts` and the inline fakes in `features/reviews/tests/{service,analysis}.test.ts` + `features/ai-review/tests/service.test.ts` — extended to implement `listByReview` on `ClaimsRepository`.
- `app/(dashboard)/reviews/[id]/page.tsx` — added the "View report" link.

---

## 12. Step 10 — Evaluation tests (✅ completed)

**Goal achieved:** a deterministic, end-to-end behavior harness over the already-shipped pipeline. Step 10 ships **only tests** — no new product feature, no scoring dashboard, no LLM judge, no PDF, no embeddings, no external action.

**Where it lives:** `tests/evaluation/review-scenarios.test.ts` (single file). A `features/evaluations/` folder was not created — there was no reusable code to extract that wasn't already covered by `tests/helpers/fakes.ts` and the existing `make*Service` factories.

**Harness shape:** `buildPipeline()` wires the real services — `reviewsService`, `aiReviewService`, `approvalsService`, `reportsService`, `sourcesService`, `citationsService`, `riskRulesService` — against in-memory fakes from `tests/helpers/fakes.ts`. The mock AI provider (`mockAIProvider`) is the only "AI" used. The ECL seed (`seedECommerceLaw`) provides approved source units so citation auto-attach has something to find.

**Scenarios covered (1:1 with the Step 10 brief):**

| # | Scenario | Key assertions |
|---|---|---|
| 1 | Unsupported public claim ("the best") | `MISLEADING_CLAIM` finding, `YELLOW` severity, citations attached, `REVIEW_REQUEST_ANALYZED` audit event written |
| 2 | Privacy/confidentiality risk ("customer phone number") | `PRIVACY_CONFIDENTIALITY/RED`, `escalationRequired=true`, ≥ 2 attached units (Article 5 + dependency-expanded Article 1) |
| 3 | Commercial commitment ("guaranteed delivery") | `COMMERCIAL/RED`, `escalationRequired=true`, commercial-article citation attached |
| 4 | AI hallucination ("according to research") | `AI_HALLUCINATION` finding present |
| 5 | Proposal/customer message review (mixed phrases) | `review.riskLevel === "RED"`, multiple categories triggered |
| 6 | Legal pre-review red flag ("we accept full responsibility") | `LEGAL/RED`, `escalationRequired=true` |
| 7 | Finding with approved citation | Citations attached only from `APPROVED` units (ECL seed guarantee) |
| 8 | Finding without citation | `AI_HALLUCINATION` has no mapped ECL units → `citations === []` both in DB and in the rendered report |
| 9 | Human decision recorded after review | REVIEWER → `ApprovalRecord` + `status=DECIDED` + `finalDecision` + `REVIEW_DECISION_RECORDED` audit; CONTRIBUTOR rejected with `FORBIDDEN_ROLE` and review untouched |
| 10 | Report generated after decision | DECIDED review renders safe label ("Needs revision" for `NEEDS_REVISION`); report generation does not mutate review state, does not create PromptRun/ApprovalRecord, does not write an audit event |

**Cross-cutting safety invariants (single block at the end of the file):**

- Rule-based analysis never creates a `PromptRun`.
- AI review creates exactly one `PromptRun` and does not set `finalDecision`.
- Report generation does not create a `PromptRun`, does not set `finalDecision`, and does not call AI.
- Cross-org access on `getForUser`, `analyzeReviewForUser`, `recordDecision`, and `getReportForUser` all refuse (null / NotFoundError) and leak no audit events for the foreign org.

**Other rails reused (not re-tested here):**

- Banned-word and "no chunk" guards in `tests/banned-terms.test.ts`, `tests/ui/copy.test.ts`, `features/reports/tests/structural.test.ts`, `features/approvals/tests/structural.test.ts` — still passing.
- "No external action route" guard in `tests/no-external-action.test.ts` — still passing; no new app routes added in Step 10.

**No new schema, no new feature module, no new audit action.**

---

## 13. Known limitations

Pilot blockers and deferred features:

- **Real auth is still a pilot blocker.** Dev session (`getCurrentUser()`) is hardcoded as ADMIN of `dev-org-1`.
- **Real AI providers are gated, not generally enabled.** `MockAIProvider` remains the default. OpenAI and DeepSeek modes require explicit server-side env configuration and are not approved for confidential data until provider and data policies are decided.
- **Document upload / source workbench is not implemented.** `ReviewDocument` model exists, no UI/route yet. No PDF upload, PDF parsing, embeddings, or vector search (deliberate per the source ingestion strategy).
- **Prisma enum migration / backfill against the real dev DB is not yet applied.** The schema and generated client are updated, but `prisma migrate dev` and any backfill from the old `SAFE / NEEDS_EDITS / NEEDS_EXPERT_REVIEW / DO_NOT_USE` values still need to be run by the operator.
- **PDPL MVP coverage remains incomplete.** The current PDPL seed is verified for demo retrieval/citation eligibility only. Articles 10, 13, 15, 19, and 20 are seeded and covered by targeted retrieval/rule tests, but the full PDPL is not ingested, pilot approval remains pending, and Arabic governing text verification remains pending. English PDPL is used for demo/internal planning support; Arabic remains governing for interpretation.
- **NCA ECC first-pass seed is demo/internal only.** Five selective NCA ECC source units are seeded and UI-verified for access-control and third-party/vendor citation behavior. Arabic binding source verification remains pending, security/compliance owner approval remains pending, and pilot approval is not complete. English NCA ECC is used for demo/internal planning; Arabic remains binding for interpretation. Source approval means retrieval/citation eligibility only, not legal advice or compliance certification.
- **Do not expand NCA ECC into full ingestion.** NCA ECC remains `ACTIVE_SELECTIVE`; do not ingest all 108 controls or claim compliance certification.

Workflow and data shape:

- **Re-decision / decision revocation** is not implemented. `DECIDED` is terminal.
- **Re-running analyze / AI review** is blocked by status/already-run guards. Clearing prior findings on re-run is a separate decision.
- **Citations carry `quote = null` and `relevanceNote = null`.** Auto-attached only; human-curated quotes/notes are post-MVP.
- **PolicySource is per-org.** A shared/system org or `organizationId nullable` is a future decision.
- **`components/layout/Nav.tsx`** is still unreferenced after the Step 7C shell change — safe to delete in a future cleanup.

Recommended next source task:

- Return to PDPL MVP completion before expanding more NCA controls.
- Recommended next PDPL source units: Article 25/26 — marketing communications / marketing consent. Do not start Article 29 yet.
- Do not start Article 29 yet because cross-border transfer needs careful dependency handling with the Implementing Regulation.

Evaluation harness scope (Step 10):

- **Evaluation harness covers behavior only, not regression-quality scoring.** There is no precision/recall metric, no LLM judge, no golden-output snapshot. By design — adding any of those before a real AI provider is wired would create a false signal.
- **Evaluation runs against the mock AI provider unless explicitly mocked for provider tests.** Hallucination assertions describe the deterministic rule pack's behavior on hallucination-shaped phrases, not a real model's behavior.

---

_End of checkpoint. MVP workflow and pilot-hardening work are substantially complete, but Trust Gate is not production-ready or real-pilot-ready until real auth, environment migration, source-policy, owner-approval, and deployment blockers are handled._
