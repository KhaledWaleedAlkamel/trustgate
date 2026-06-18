# Build Plan — Semantic Retrieval (PDPL vertical slice)

Tracks the TDD build of the semantic-retrieval pipeline, proven end-to-end on
**one document (PDPL)** before scaling. Companion to
[SEMANTIC_RETRIEVAL_DESIGN.md](SEMANTIC_RETRIEVAL_DESIGN.md).

Method: TDD. Every step is test-first → green → refactor. The full suite stays
green at every step boundary.

---

## ▶ RESUME HERE (current state)

> **New session?** Read [NEXT_SESSION_HANDOFF.md](NEXT_SESSION_HANDOFF.md) first —
> it has the agreed next steps (UI/UX RTL-ready → Arabic input-only) + how to resume.
> This file is the full build history.

**Done & working** (799 tests green, typecheck clean):
- Full semantic pipeline: ingestion contract → fixtures → persistence/approval →
  local fastembed embeddings (Postgres, plain `Float[]`) → relevance-gated
  retrieval → grounded LLM review (DeepSeek) with citations constrained to
  retrieved units → demo at `/sources/retrieval-demo` (Semantic/Lexical toggle).
- **Semantic retrieval is now wired into the REAL review flow** (off the demo
  route): a real ReviewRequest → rule analysis → `makeSemanticAttachCitations`
  persists the matched articles as `FindingSourceCitation` rows → the review
  detail page renders each citation with a **hover surface showing the verbatim
  article text**. Same seam swapped in `ai-review` (AI-finding citations).
- **Hybrid retrieval (semantic + deterministic):** a rule finding's category soft-
  boosts its known-relevant controlled topics, so `MISLEADING_CLAIM` now cites
  **ECL Art 11** (#1) instead of cybersecurity noise — without v1's rigid
  collapse-locks. Open-ended queries (no category) stay purely semantic.
- Embedder: BGE-small (English, 384-dim). **Arabic / multilingual is DEFERRED**
  until the project is finalized (it added env-switching + an unusable E5 floor —
  see Pillar 1). The full Arabic work is preserved on the
  `backup/realflow-arabic-wip` branch.
- **5 documents ingested**, article/section granularity, **151 retrievable units**:
  `sa-pdpl-full` (42), `sa-nca-ecc-full` (28), `sa-ecommerce-law-full` (26),
  `sa-pdpl-ir-full` (38 — PDPL Implementing Regulation), `sa-genai-guidelines`
  (17 — SDAIA GenAI Guidelines, INTERPRETIVE). Cross-document retrieval verified;
  mixed legal weights (BINDING law + INTERPRETIVE guidance). `/sources` registry.
- Repeatable ingestion engine (`draftDocumentFromText`) + generic seeder
  (`seedSemanticDraft`); `npm run db:seed:semantic` seeds all docs.

**To resume in a fresh session:** read this file, then `npm test` + `npm run dev`
(NOT `AI_MODE=mock` — use `.env.local` deepseek for the LLM step). Re-seed with
`npm run db:seed:semantic` if the DB is empty.

**Pillars status:**
1. **Arabic readiness** — ⏸ DEFERRED until the project is finalized (per Khaled,
   2026-06-17: avoid Arabic complexity for now). Work is NOT lost — it lives on
   `backup/realflow-arabic-wip` (multilingual E5 embedder, env-switch, live
   cross-lingual recall verified). KEY LEARNING for when we resume: E5 cosines
   compress (~0.86–0.91 for everything) so an absolute floor can't separate
   in/out-of-domain — Arabic needs the **Arabic binding text stored** (only
   English PDFs in repo today) and/or a query-relative gate, not just an embedder
   swap. To restore: `git checkout backup/realflow-arabic-wip` (or cherry-pick).
2. **Verify & lock data** — ◑ retrieval eval harness BUILT (`npm run eval:retrieval`,
   baseline recall@5 0.60 / recall@10 0.78); still ⬜ human-verify transcribed texts +
   domain-review the gold labels.
3. **Integrate into the real ReviewRequest flow** — ✅ DONE (Steps 6–8 below).
4. **Ingestion conveniences** — ⬜ PDF→text in code + human-verify UI.

**Watch-outs:** relevance floor (0.62) is **demo-only** (`/sources/retrieval-demo`)
and corpus/model-specific — recalibrate as the corpus grows. It is deliberately
NOT applied on the rule/AI attach path: a fired finding always keeps its
best-matching articles (a floor there starved real findings — see the citation-
path hardening below). ~10–33s DeepSeek latency; 13 npm vulns (fastembed deps);
source text is DRAFT pending human verification; PDFs + the `local_cache/` model
are git-ignored (fixtures carry text + SHA-256); `language`/`fileHash` from drafts
are not yet persisted to dedicated columns.

---

## Locked decisions (Step 0)

1. **Embedding model:** local `fastembed` / `bge-small-en-v1.5` (384-dim). Free,
   on-box, no source/ad text leaves the machine.
2. **Topic taxonomy:** controlled constant list in `lib/sources/topics.ts`.
   Promote to a DB table only if topics later need metadata.
3. **Guardrail change:** amend `tests/no-chunking.test.ts` — keep "no random
   chunking", allow "embeddings computed per whole SourceUnit".

## Sequencing principle

Doc #1 (PDPL) uses a **hand-verified golden fixture** (no LLM-extraction
automation yet), so the foundation has zero AI nondeterminism. LLM-assisted
extraction is built later (doc #2+), measured against this proven contract.

## Steps

| # | Step | TDD category | Status |
|---|---|---|---|
| 0 | Build plan + locked decisions | — | ✅ done |
| 1 | Unit contract + Zod schema + topic taxonomy | schema/model | ✅ done |
| 2 | Verified golden PDPL fixture (43 units, edges, globals) | schema/model + conformance | ✅ done (text pending human verify) |
| 3 | Persist + approval gate + audit + org-scope (logic) | authz, org-isolation, approval, audit | ✅ done (fakes; Prisma impl + migration deferred) |
| 4a | `Embedder` interface + cosine math | source-passage (vector) | ✅ done (6 tests) |
| 4b | Real `fastembed` (BGE-small) embedder | source-passage (vector) | ✅ done (on-device, wired into demo) |
| 4b' | Persist units + embeddings + edges to Postgres | source-passage (vector) | ✅ done (plain Float[], no pgvector) |
| 4c | Multi-violation coverage (per-sentence union, pool ~8–12) | source-passage retrieval | ⬜ next candidate |
| 5b | LLM grounding (pool + verbatim text → findings, citations constrained) | review-workflow | ✅ done (DeepSeek, wired into demo) |
| 5 | Semantic retrieval bundle (top-K + soft sort + expansion) | source-passage retrieval | ✅ done (9 tests, stub embedder) |
| 6 | Attach bundle to finding + exact-text invariant | review-workflow, no-external-action | ✅ done (semantic attach in real flow; primary-only, no `role` column yet) |
| 7 | Hover citation UI | UI | ✅ done (verbatim text on hover, review detail page) |
| 8 | End-to-end gold scenario (ad → flag → cite article + hover) | evaluation | ✅ done (3 tests, real service + rule analyzer, lexical embedder) |

## Input gates (where the user is needed)

- **Step 3:** approval to run a Prisma migration (adds columns/extension) against
  the dev database, and confirmation the DB is running.
- **Step 4:** approval to add the `fastembed` dependency and enable the `pgvector`
  Postgres extension.

## Conclusions log

- **Step 0 (done):** Decisions locked. Plan tracked here. Proceeding to Step 1.
- **Step 1 (done):** `lib/sources/topics.ts` (controlled vocab) + `features/sources/ingestion/contract.ts` (Zod unit/document draft + `validateIngestionDraft`). Edge `origin` captures explicit-reference vs semantic vs manual. 15 tests green; full suite 675 passing; typecheck clean.
- **Step 2 (done):** `features/sources/ingestion/fixtures/pdpl.ts` — complete 43-article PDPL draft (exact text, full edge graph, global flags, Art 32 Repealed) + 11 conformance tests. Exposed input vs output Zod types. Full suite 686 passing; typecheck clean. NOTE: unit text is a faithful transcription, status DRAFT — must be human-verified against the PDF before approval.
- **Step 3 (done, logic):** `features/sources/ingestion/persistence.ts` (`makeIngestionService`: `persistDraft` + `approveUnits`) against the `IngestionRepository` interface; 12 tests with in-memory fakes. DRAFT-by-default, role gates (CONTRIBUTOR+ to ingest, REVIEWER/ADMIN to approve), org-scoped, idempotent, audited; handles full 43-article PDPL. Added audit action `SOURCE_DOCUMENT_INGESTED`; added `lifecycleStatus` (SourceUnit) + `origin` (SourceDependency) to schema.prisma (NOT migrated). Full suite 698 passing; typecheck clean. Deferred: Prisma impl of `IngestionRepository` + migration.
- **Step 4a (done):** `lib/sources/embedding.ts` — `Embedder` interface + pure `cosineSimilarity` (handles zero vectors, dimension mismatch). 6 tests.
- **Step 5 (done):** `features/sources/semanticRetrieval.ts` — `makeSemanticRetrieval().retrieveBundle()`: embed → cosine top-K → soft legal-weight tie-break → dependency expansion (PRIMARY/CONTEXT/RELATED, deduped). Approval gate + org-scope enforced at the repo boundary; only cosine>0 units in primaries; deterministic. 9 tests with a keyword stub embedder + fake repo. Full suite 713 passing; typecheck clean.
- **MILESTONE: complete pure-logic core done (Steps 0–3, 4a, 5).** ~53 new tests, zero AI/network/DB. Proven: ad text → Article 25 bundle with doc name + label + exact text.
- **PAUSED at the "go live" gate.** Remaining work needs decisions/install:
  - **Step 4b** — add `fastembed` (verify it runs here), enable `pgvector`, run the migration (adds `embedding`, `lifecycleStatus`, edge `origin`), backfill embeddings for the PDPL units, write the Prisma impls of `IngestionRepository` + `SemanticRetrievalRepository`, and amend `tests/no-chunking.test.ts`.
  - **Step 6** — attach bundle to a finding; likely needs a `role` column on `FindingSourceCitation` (another migration).
  - **Step 7** — hover UI on the citation badge.
  - **Step 8** — true end-to-end gold scenario (needs 4b).
  - Also pending: human verification of the 43 PDPL unit texts against the PDF before approval.
- **In-app demo (done):** wired a visible, testable surface with NO install/DB.
  - `lib/sources/lexicalEmbedder.ts` — deterministic TF-IDF lexical embedder (DIM 4096), implements `Embedder` (one-line swap for fastembed later). 4 tests.
  - `features/sources/ingestion/fixtures/pdplDemoRepo.ts` — `makePdplDemoRetrieval()`: real 43-article fixture, embedded in-process, wired to the real retrieval engine.
  - `app/(dashboard)/sources/retrieval-demo/page.tsx` — paste an ad → flagged articles + context/related, hover an article number for verbatim text.
  - Retrieval enhancement: global definitions (Art 1) auto-attach as context; `isGlobalContext` reduced to Art 1 only.
  - **Amended `tests/no-chunking.test.ts`** (decision #3): no chunking + local-only embeddings + no external managed vector DB. Full suite **725 passing**, typecheck clean.
  - Verified live: `GET /sources/retrieval-demo?q=...` → HTTP 200, advertising query → Article 25 bundle.
  - **Embedder findings (the test signal):** lexical TF-IDF nails advertising→25, marketing→26, transfer→29, breach→20, health→23 (right article ranks #1). It MISSES conceptual matches like "share with partners / disclose to third parties"→Art 15 (the distinctive words point elsewhere) — that gap is what the real `fastembed` model closes. Decision input for "go real".
- **fastembed wired (done):** `lib/sources/fastembedEmbedder.ts` (BGE-small-en-v1.5, on-device, model→`local_cache/` git-ignored) + `features/sources/ingestion/fixtures/pdplFastembedRetrieval.ts` (async engine) + demo page Semantic/Lexical toggle. Fixes:
  - `next.config.mjs` `serverComponentsExternalPackages: [fastembed, onnxruntime-node, @anush008/tokenizers]` (webpack can't bundle native `.node`).
  - renamed reserved `ref` prop → `topScore`. Score display switched to relative-to-top (BGE scores compress to ~0.66–0.72).
  - 725 tests still green (fastembed stays out of the suite); typecheck clean. Live: semantic demo HTTP 200.
  - **KEY FINDING:** BGE-small ranking is noisy/compressed on this corpus — neither full-text nor title+tags representation pinpoints. The relevant articles ARE in the top-8 pool (sell-data example → 15,5,26,29 present; Art 10 still missed) but not cleanly ranked #1. → **Confirms the design: retrieval = recall (candidate pool), LLM = precision.** Stop over-tuning ranking; widen pool + add LLM grounding.
  - npm flagged 13 vulnerabilities (fastembed transitive deps) — review before any deploy.
- **Relevance floor (done):** added `minScore` to `retrieveBundle` — below the floor → empty bundle ("no likely violation"), global context suppressed too. Calibrated for BGE-small: in-domain top scores 0.70–0.79, out-of-domain (green bond, weather, revenue, pizza) 0.48–0.57 → floor **0.62** (demo, semantic only). Live: green-bond query → "No likely violation found"; "sell data" still flags 15/5/25/26/29. 1 new test (726 total). NOTE: floor is corpus/model-specific — recalibrate as docs are added or the embedding model changes. The floor is a cheap first gate; the LLM (5b) still does final precision.
- **5b LLM grounding (done) — the full loop works end-to-end:**
  - `features/sources/groundedReview.ts` (`runGroundedReview`): retrieval bundle → `approvedSourceUnits` → advisory provider → citations constrained to retrieved set (reuses `sanitizeAIOutputSourceReferences`). Skips the LLM when retrieval is empty. 3 tests with fakes; 729 total green.
  - Reused existing ai-review infra (prompt, payload, mock/openai/deepseek). Demo page now has a "Run AI review" step (semantic only) using real DeepSeek from .env.local.
  - "sell data to companies" → MULTIPLE findings: [RED] disclosure→Art 15, basis→Art 5/6, marketing→Art 25/26, transparency→Art 4 + reviewer questions. The LLM nailed precision the noisy 0.68–0.72 pool couldn't.
  - Dev server must run WITHOUT `AI_MODE=mock` to use deepseek. **Latency ~33s** (deepseek-chat) — real UX consideration (streaming/faster model/async later). Sends text to DeepSeek (external) — fine for demo/public regs only.
- **Prompt tuning (done):** added a "Style and reliability" block to `AI_ADVISORY_SYSTEM_PROMPT` (shared by the whole ai-review feature): concise 1–2 sentence summary/explanations, no restating the input, anti-"The claim states" rule, a few-shot good/bad example, and grounding rules (raise a finding only when a source unit supports it; cite ≥1 source unit; empty findings if nothing supports a concern). The few-shot example was the highest-leverage fix. Result: one-line summaries + crisp titled findings, all cited. deepseek-chat still occasionally opens with "The claim that…" (model stubbornness; reduced, not eliminated). Tests feed canned JSON so prompt text isn't asserted — 729 still green.
- **PERSISTENCE FOUNDATION (done) — durable now, survives restarts:**
  - Migration `add_source_unit_embeddings`: `SourceUnit.embedding Float[]` (+ `embeddingModel`, `embeddedAt`), plus the deferred `lifecycleStatus` + `SourceDependency.origin`. Plain Float[] — **no pgvector**; cosine in-process at this scale.
  - `features/sources/ingestion/prismaRepositories.ts`: `prismaIngestionRepository` + `prismaSemanticRetrievalRepository` (thin DB adapters; orchestration already unit-tested via fakes — adapters verified by seed + smoke test, matching how the repo handles Prisma repos) + `makeDbSemanticRetrieval()`.
  - `features/sources/ingestion/seedPdplSemantic.ts` + `prisma/seedSemantic.ts` + `npm run db:seed:semantic`: ensure tenancy → persist DRAFT → approve active → embed (fastembed) → store vectors. Idempotent.
  - Fixture sourceKey → `sa-pdpl-full` (coexists with legacy 15-unit `sa-pdpl` demo + deterministic pipeline). Seeded under org `dev-org-1` (dev session).
  - **Seed result: 43 created, 42 approved+embedded** (Art 32 repealed stays DRAFT, excluded). DB-backed retrieval returns IDENTICAL scores to in-memory. Demo page semantic engine now reads Postgres (org `dev-org-1`); HTTP 200. 730 tests green.
- **REPEATABLE INGESTION — drafting engine (done):**
  - `features/sources/ingestion/draftFromText.ts` (`draftDocumentFromText`): document text → LLM drafts units + metadata + dependency graph → assembled + validated against the contract (schema + controlled topics + cross-unit edge resolution). Schema failure → null draft + issues; cross-unit inconsistency → draft returned + issues for the human to fix. Stamps document sourceKey onto units. 6 tests (fake provider, incl. code-fence + bad-JSON + unknown-topic + ghost-edge cases).
  - `features/sources/ingestion/draftProvider.ts` (`makeDefaultDraftProvider`): JSON chat-completion to DeepSeek/OpenAI.
  - Contract is now **language-aware**: `IngestionDocumentDraft.language` (default "en") carried through for Arabic readiness.
  - **Real smoke test:** DeepSeek extracted a brand-new 4-article consumer-law excerpt → atomic units, definitions flagged GLOBAL, dependency graph with explicit refs (DEPENDS_ON / PENALTY_FOR), controlled tags — schema-valid, zero issues. 736 tests green.
  - Pipeline now: text → draftDocumentFromText → [human verify] → persistDraft → approveUnits → embed → DB. The DRAFT→VERIFY→APPROVE→EMBED tail already exists from the persistence foundation.
- **DOC #2 INGESTED — NCA ECC (done): the multi-document platform is proven.**
  - Read the full ECC-2:2024 PDF; built `features/sources/ingestion/fixtures/ncaEcc.ts` at **subdomain granularity (28 units** across 4 domains: governance 1-1..1-10, defense 2-1..2-15, resilience 3-1, third-party/cloud 4-1/4-2), each unit = objective + control substance. sourceKey `sa-nca-ecc-full`, language "en", control-hierarchy profile (MIXED). 6 conformance tests.
  - Grew the controlled topic vocabulary with ~27 cybersecurity topics (shared taxonomy scales with the corpus).
  - Generalized the seed: `seedSemanticDraft.ts` (ingest ANY draft) + `ensureDemoTenancy`; runner seeds PDPL + ECC with one embedder load. `seedPdplSemantic` now delegates.
  - Seeded: **28 ECC units approved + embedded.** Org now holds **70 embedded units across 2 documents** (42 PDPL + 28 ECC).
  - **Cross-document retrieval verified:** an ECC query → ECC controls; a mixed privacy+security query ("sell data … cloud secure") → PDPL disclosure/consent/cross-border + ECC cloud, **in one bundle**. No retrieval-code changes needed — adding a doc is "seed it". 742 tests green.
- **DOC #3 INGESTED — Saudi E-Commerce Law (done):** 3rd document, same proven process.
  - Placed PDF at `source_documents/external/ksa/ecommerce-law/E-Commerce-Law-EN.pdf` (SHA-256 recorded). Read full law (Royal Decree M/126; Bureau of Experts EN translation, Arabic governs).
  - `features/sources/ingestion/fixtures/ecommerceLawFull.ts` — **all 26 articles** (article-based), sourceKey `sa-ecommerce-law-full`, language "en". Art 11 (prohibited misleading advertising) is the key claim-review anchor; explicit cross-refs (Art 12→10/11/18, Art 17→19, Art 19→18). 8 conformance tests.
  - Added 9 e-commerce topics to the vocabulary. Added ECL_DRAFT to the seed runner.
  - Seeded: **26 units approved + embedded.** Org now holds **96 embedded units across 3 documents** (PDPL 42 + ECC 28 + ECL 26).
  - **Three-document cross-retrieval verified:** "sell data + cloud secure + guarantee delivery" → ECL (rescission/delivery/data) + PDPL (consent/records) + ECC (cloud) in one bundle. `/sources` auto-shows the new doc. 750 tests green.
- **REAL-FLOW INTEGRATION (done) — Steps 6–8, semantic retrieval off the demo route:**
  - `features/sources/semanticRetrieval.ts`: added `unitId` (DB id) to `RetrievedUnit` so a bundle's primaries are persistable as `FindingSourceCitation` rows.
  - `features/citations/semanticAttachmentService.ts` (`makeSemanticAttachCitations`): drop-in `AttachCitations` impl over the semantic engine. Query = the flagged sentence (`matchedText`), fallback title+reason. Persists PRIMARY units only (CONTEXT/RELATED still deferred — no `role` column). Org-scope + approval enforced at the retrieval boundary. 7 tests (fakes).
  - Wired at the composition root: `reviews/service.ts` (rule analysis) + `ai-review/service.ts` (AI-finding citations) now use the semantic engine via `lazyDbSemanticRetrieval()`. The AI **grounding context** (units the LLM reasons over) still uses the v1 lexical engine — migrating it needs the engine to emit provider source units (follow-up).
  - `lib/sources/retrievalConfig.ts`: single source of truth for `SEMANTIC_RELEVANCE_FLOOR` / `SEMANTIC_BUNDLE_K` (was inline 0.62/8 in the demo). Used by demo + real flow.
  - Hover-citation UI: `app/(dashboard)/reviews/[id]/page.tsx` — each cited unit now reveals its **verbatim `SourceUnit.text`** on hover (CSS `group-hover`), mirroring the demo card. The product payoff: ad → flag → "Doc — Article N" badge + hover text.
  - E2E gold scenario: `features/reviews/tests/semanticGoldScenario.test.ts` (3 tests) drives the REAL `makeReviewsService` + real rule analyzer through the semantic attach, with the deterministic lexical embedder (no DB, no fastembed): flagged claim → cites the misleading-advertising article, exact-text invariant holds.
  - **Architecture guard:** `lazyDbSemanticRetrieval` / `makeDbSemanticRetrieval` import fastembed **dynamically**, so the services never pull onnxruntime into the static graph. New `architecture.test.ts` guard asserts only `lib/sources/fastembedEmbedder.ts` statically imports `fastembed`. 763 tests green.
- **HYBRID RETRIEVAL — category soft-boost (done): the precision fix the live smoke test demanded.**
  - Live smoke test (`scripts/smokeRealFlowSemantic.ts`, real `reviewsService` → DB BGE engine) showed pure cosine made rule citations noisy: `MISLEADING_CLAIM` cited PDPL Art 8 + 6 NCA ECC cybersecurity controls, **missing the obvious ECL Art 11**. The word "compliant" pulled cybersecurity *compliance* controls.
  - Implemented design §6 step 3 (the boost I'd skipped): `SemanticRetrievalInput.boostTopics` — units whose `topicTags` intersect the set get `+CATEGORY_BOOST` (0.1). `lib/sources/categoryTopics.ts` maps each RiskCategory → controlled topics (keyed on TAGS not unit keys, so it pivots across docs/corpus growth). `makeSemanticAttachCitations` derives `boostTopics` from `finding.category`.
  - **SOFT by design:** boost (0.1) < cosine range, so a strong semantic match still outranks a weak topic-matched one — explicitly NOT v1's collapse-locks. No category → no boost → purely semantic. 9 new tests (4 categoryTopics, 4 engine boost incl. the "soft" guard, 1 attach-forwards-category).
  - **Live result after the fix:** `MISLEADING_CLAIM` → **ECL Art 11 (#1)** + ECL 6/5/13/7 (coherent e-commerce cluster, cybersecurity noise gone). `PRIVACY_CONFIDENTIALITY` → PDPL 31/4/13/27/15 (incl. disclosure Art 15). This is the "hybrid semantic+deterministic" from the scaling goal.
- **ARABIC READINESS — built, then DEFERRED to `backup/realflow-arabic-wip` (Khaled, 2026-06-17):**
  - Was fully wired: `fastembed`'s `MLE5Large` (multilingual-e5-large, 1024-dim, Arabic) behind `EMBEDDING_MODEL=bge|e5`, model-aware floor, live non-destructive verification (`scripts/verifyMultilingualRetrieval.ts`). All of this is preserved on the **`backup/realflow-arabic-wip`** branch — removed from `main`/feature to keep the BGE-only flow simple until the project is finalized.
  - **Decision driver — the empirical finding to remember:** E5 gave good cross-lingual RECALL (AR "sell data" → disclosure Art 15; AR "delivery" → ECL Art 14) BUT its cosines compress to ~0.86–0.91 for ALL text pairs, so out-of-domain noise (EN weather 0.888, green bond 0.882) scored AS HIGH as real violations (in-domain min 0.881). **No absolute floor separates them** (unlike BGE's clean 0.62). The env-switch + an unusable, disabled E5 floor added complexity for no production-grade gating, so we pulled it.
  - **When we resume Arabic:** the embedder swap alone isn't enough — store the **Arabic binding text** (only English PDFs in repo today) for sharper same-language matching, and/or replace the absolute floor with a query-relative (margin/z-score) gate. Restore the code with `git checkout backup/realflow-arabic-wip`. Current main: **772 green**, BGE-only.
- **DOC #4 INGESTED — PDPL Implementing Regulation (SDAIA), 38 articles:** the proven pipeline, fourth document.
  - Saved PDF at `source_documents/external/ksa/pdpl-implementing-regulation/` (SHA-256 `fccdb1d9…`). Read the full 27-page SDAIA English publication (companion to the PDPL itself, `sa-pdpl-full`).
  - `features/sources/ingestion/fixtures/pdplImplementingRegulation.ts` — all 38 articles, sourceKey `sa-pdpl-ir-full`, article-based. **Art 28 (advertising/awareness consent)** + **Art 29 (direct marketing)** are the key claim-review anchors; intra-Regulation edges captured (e.g. 29→11 consent, 9→25, 33→32), references to "the Law" kept in text (cross-doc edges resolved separately). 9 conformance tests.
  - Grew the controlled vocab with 6 PDPL topics (`legitimate-interest`, `anonymization`, `pseudonymisation`, `automated-decision-making`, `data-protection-officer`, `complaints`); wired marketing/privacy topics into the `PRIVACY_CONFIDENTIALITY` hybrid boost so the IR's notice/consent/marketing articles surface. Added `PDPL_IR_DRAFT` to the seed runner.
  - 781 tests green, typecheck clean. Seeded → 38 units approved + embedded (org now 134 across 4 docs). Auto-appears in `/sources`, retrievable in the real flow + demo.
- **CITATION-PATH HARDENING (done) — the "go one step back" de-risk:**
  - **Floor-starvation fix:** the rule/AI attach path no longer passes the demo's 0.62 relevance floor. A rule firing already means there's a concern, so the finding keeps its best-matching articles; the floor answers a different question ("is there any violation in this text?") and belongs to the open-ended demo only. Removed `minScore: SEMANTIC_RELEVANCE_FLOOR` from `reviews/service.ts` + `ai-review/service.ts`.
  - Behavioral tests pin it (real engine + stub embedder): with floor 0.62 a real breach finding total ≈ 0.597 → 0 citations (starved); with no floor → cited. `architecture.test.ts` guard blocks re-adding the floor to the attach path.
  - **Deterministic citation coverage restored** (the guarantee the v1 lexical suite gave): a 4-category matrix (MISLEADING→ECL Art 11, PRIVACY→PDPL disclosure, REGULATORY→NCA ECC, COMMERCIAL→ECL delivery) pins that the hybrid engine cites the right anchor per finding category, via the lexical embedder. 788 tests green.
  - **Decision (Khaled):** keep NO floor on the attach path ("plausible bundle" — recall, the LLM/reviewer judges precision; the UI labels citations "to review against, not confirmed violations"). Accepted tradeoff: anchor-less findings (e.g. AI_HALLUCINATION) now show loosely-related citations instead of none. Live-verified: the previously-starved AI_HALLUCINATION finding now keeps citations; MISLEADING/PRIVACY clusters unchanged.
- **RETRIEVAL EVAL HARNESS (done) — a quality scorecard, so adding sources is measured not guessed:**
  - `scripts/evalRetrieval.ts` + `npm run eval:retrieval` — 20 gold ad/announcement snippets paired with expected article unitKeys, run through the REAL DB-backed BGE engine; reports recall@5 / recall@10 + the rank of each expected article. Offline only (model + DB), like the smoke/verify scripts; never in the request path or test suite.
  - Pure-semantic (no category boost, no floor) = the open-ended demo path, so it measures BASE recall. The real rule flow's hybrid boost does better for categorized findings.
  - **Baseline: recall@5 = 0.60, recall@10 = 0.78, 9/20 fully hit @5, 2/20 fully missed.** Quantifies the "BGE is noisy" finding: right articles are usually in the top-10 pool but not reliably top-5 → confirms "retrieval = recall, LLM = precision". Misses surfaced: `automated-decision`, `children-data` (lexical gap, "children"↛"legal guardian"); `sell-data`/`purpose-repurposing` ranked #8–10 (ranking, not coverage).
  - Workflow: run it, add a source, re-run — number up = the source helped, down = it added noise. **Gold labels are DRAFT** (a few misses may be label disagreements) — domain-review before treating as ground truth.
- **DOC #5 INGESTED — SDAIA Generative AI Guidelines (17 units): first GUIDELINES doc + first eval-measured addition.**
  - Saved PDF at `source_documents/external/ksa/genai-guidelines/` (SHA-256 `c4a2451c…`). SDAIA "Generative AI Guidelines for Public" (Doc SDAIA-P115E, May 2025).
  - `features/sources/ingestion/fixtures/genaiGuidelines.ts` — **section granularity**, sourceKey `sa-genai-guidelines`: 3 context (Definitions/Scope/Benefits) + 7 Principles (4.1–4.7) + 7 Risks (5.1–5.7). First **INTERPRETIVE** (non-binding) doc — the engine's weight prior already handles mixed BINDING/INTERPRETIVE corpora. Most relevant to AI-generated ad review: Principle 4.3 (transparency / disclose AI content), Risk 5.1 (deepfakes), 5.3 (hallucination), 5.6 (IP). 9 conformance tests.
  - Added 10 AI-governance topics; wired `ai-misinformation`/`deepfakes`/`ai-transparency` into the `MISLEADING_CLAIM` hybrid boost (AI-generated deceptive ads). 797 tests green. Seeded → 17 units embedded (org now **151 across 5 docs**).
  - **First addition measured by the eval harness (the whole point):** core 20 ad-review cases stayed **recall@5 0.60 / @10 0.78 — byte-identical to baseline** (the new domain did NOT displace existing articles / add noise), and 6 new GenAI gold cases scored **recall@5 1.00** (every AI scenario hits its section #1–3). Added the `genai` group to `scripts/evalRetrieval.ts`. Proof that adding a source was safe AND valuable — not a guess.
- **Still deferred (ingestion):** PDF→text extraction in code (parser + guardrail tweak — offline only), the human-verification UI screen.
- **Still deferred (other pillars):** 4c per-sentence coverage, human-verify of the 43 PDPL texts (pillar 2), AI grounding-context migration to semantic, Arabic binding-text storage + persisted E5 re-seed, 13 npm vulns, ~10–33s deepseek latency.
