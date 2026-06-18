# Next-Session Handoff — UI/UX (RTL-ready) → Arabic input

Self-contained pickup notes for a fresh session. Full history lives in
[BUILD_PLAN.md](BUILD_PLAN.md); this file is the "what now."

## First actions (orient in 2 minutes)

```bash
npm test            # expect ~799 passing
npm run typecheck   # clean
npm run dev         # NOT AI_MODE=mock — uses .env.local DeepSeek for the AI-review step
```
- The **home page `/` is the retrieval demo** (the product's front door).
- If routes look stale after a pull, restart `npm run dev` (route files moved).

## Where the project is now

- **5 documents ingested, 151 retrievable units** (BGE-small on-device embeddings,
  Postgres `Float[]`): PDPL (42), PDPL Implementing Regulation (38), E-Commerce
  Law (26), NCA ECC (28), SDAIA GenAI Guidelines (17, interpretive).
- **Pipeline:** paste ad → semantic retrieval (cosine) → **hybrid category boost**
  (deterministic topic nudge) → grounded LLM review (DeepSeek) → citations with
  **verbatim hover text**. Real review flow wired (rule findings → semantic
  citations). Demo at `/`, marketing at `/welcome`.
- **Eval harness:** `npm run eval:retrieval` (recall@k vs. gold cases; current
  core 0.60/0.78, genai 1.00). Use it to prove any retrieval change helps.
- **State:** 799 tests green, typecheck clean, `next build` passes.

## Decided next steps (in priority order)

### 1. UI/UX enhancement — build RTL/bilingual-READY from the start
This is the agreed next move. Arabic is coming (input), so do NOT build
English-only or you'll redo layout for RTL.
- **Priority surface:** the home/demo at `app/(dashboard)/page.tsx` — it's the
  front door and currently plain (light cards/badges).
- **Aesthetic reference already in the repo:** `app/welcome/page.tsx` (polished
  dark "glass" hero: gradients, `tg-glass`, subtle animation, custom SVG icons).
  Decide whether to carry that look into the app or refine a calmer light system.
- **Design system:** `components/ui/*`, Tailwind. Keep it coherent end-to-end.
- **RTL readiness:** use logical CSS properties + a `dir` toggle so Arabic slots
  in with no rework. (Open question for the user: full bilingual UI chrome, or
  just RTL-correct rendering of Arabic *content*?)
- Skills available to help: `frontend-design`, `ui-ux-pro-max`.

### 2. Arabic — INPUT ONLY (user decision, 2026-06-18)
Scope is deliberately narrow: handle an **Arabic announcement pasted by the
user**. Match it cross-lingually against the existing **English** article text.
**No Arabic source PDFs, no Arabic citation text** — that's explicitly out of scope.
- The multilingual engine is **already built and preserved** on branch
  `backup/realflow-arabic-wip` (commit `0cc372b`) — use it as a reference, not a
  merge (that branch predates docs #4/#5 + later work, so re-apply, don't cherry-pick).
- **Re-apply (small):** in `lib/sources/fastembedEmbedder.ts` add
  `createMultilingualEmbedder()` (`EmbeddingModel.MLE5Large`, 1024-dim) +
  `createConfiguredEmbedder()` reading `EMBEDDING_MODEL` (bge|e5); make
  `lib/sources/retrievalConfig.ts` model-aware. Seed + query engine both call the
  configured embedder (they MUST share one model).
- **Activate:** `EMBEDDING_MODEL=e5 npm run db:seed:semantic` (downloads ~2.2 GB
  E5 model once, re-embeds 151 units to 1024-dim). Run the app with the same env.
- **KNOWN LIMITATION (don't re-discover it):** E5 cosines compress to ~0.86–0.91
  for everything, so the absolute relevance floor canNOT separate in/out-of-domain.
  Set the E5 floor to **0 (disabled)** and rely on the LLM for precision. Cross-
  lingual *recall* works (Arabic ad → right article in the pool); precision is the
  LLM's job. (All documented in BUILD_PLAN conclusions.)
- **Verify with the eval harness:** add a few Arabic gold cases to
  `scripts/evalRetrieval.ts` and confirm Arabic queries retrieve the right
  article; confirm the English `core` group is unchanged.

## Guardrails / preferences (also in persistent memory)

- **TDD:** tests first; the full suite stays green at every step boundary.
- **Match existing patterns** (especially doc ingestion: fixture + one
  conformance test + seed entry; no bespoke extras).
- **No relevance floor on the rule/AI attach path** — a fired finding must keep
  its best-matching citations. Guarded by `tests/architecture.test.ts`. (The
  0.62 floor is demo-only, on the home page.)
- **fastembed stays OUT of the test suite** — load it via dynamic `import()`;
  guarded by `tests/architecture.test.ts`.
- **Security (keep AS-IS for now):** there is **no real auth** — dev returns a
  hardcoded ADMIN session; production throws (`lib/auth/session.ts`). The data
  layer (org-isolation, RBAC, audit, no-external-action, Zod) is solid and tested.
  **Pre-deploy checklist before any public URL:** real auth → rate-limit the AI
  endpoint (DeepSeek) → security headers (CSP/HSTS/X-Frame). Not blocking local
  dev/UX work.

## Backups / restore points (LOCAL branches — no git remote configured)

| Branch | Commit | State |
|---|---|---|
| `backup/mvp-stable-pre-ui-arabic` | db67c4e | current stable (this handoff's base) |
| `backup/realflow-arabic-wip` | 0cc372b | the E5 Arabic engine reference |
| `backup/mvp-5docs-complete` | 54ff273 | 5-doc MVP |
| `backup/4docs-pre-citation-hardening` | a2585c1 | earlier |

⚠ No remote = backups survive bad edits but NOT disk loss. Push to a private
remote (or copy the folder off-machine) before risky work if that matters.

## Handy commands
```bash
npm run db:seed:semantic   # re-seed all docs (idempotent); EMBEDDING_MODEL=e5 for Arabic
npm run eval:retrieval     # retrieval quality scorecard (recall@k)
scripts/smokeRealFlowSemantic.ts   # live real-flow citation smoke test (npx tsx --env-file=.env)
```
