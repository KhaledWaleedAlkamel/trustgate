# Trust Gate — Future Direction

Status: planning document. Captures the post-MVP roadmap and the honest
reasons each piece is not being implemented today. Supersedes the earlier
working drafts (`BOUNDED_AGENTIC_RAG_PLAN.md`, `SMART_RETRIEVAL_PLAN.md`,
`PDF_INGESTION_PIPELINE.md`) which are being archived.

This document does not change any code, schema, or behaviour.

---

## Executive summary

After Stage 1 MVP ships and stabilises, Trust Gate has two natural
expansion tracks:

1. **Smarter retrieval** — evolve the current rule-and-pruner pipeline
   into a bounded hierarchical retrieval planner with deterministic
   guard rails and an LLM rerank step.
2. **Broader source coverage** — ingest more regulatory and policy
   documents through a deterministic PDF pipeline with human approval
   gates.

Both tracks are deliberately deferred. The reasons are at the bottom
of this document and are honest: timeline, measurement, safety, and
the priority order that keeps Stage 1 reliable while Stage 2 is built.

---

## 1. Bounded Hierarchical Retrieval Planning

### What it is

A controlled hybrid pipeline that replaces today's category-seeded
retrieval with a layered, auditable plan:

```
input text
  -> claim extraction          (deterministic v1; AI-assisted later)
  -> issue classification      (from a controlled taxonomy)
  -> document-family shortlist (deterministic table; LLM tie-breaker)
  -> group routing             (LLM picks from a closed enumeration)
  -> candidate retrieval       (SQL over approved units)
  -> source-unit ranker        (LLM assigns roles within the pool)
  -> validation gate           (non-bypassable, deterministic floors)
  -> attachment with roles     (primary / required_context / related)
  -> AI advisory output        (supplemental, unchanged)
```

### Why it would help

- **Paraphrase handling.** Today's rules match literal patterns. A
  retrieval planner with a small LLM step can match the spirit of a
  claim across novel wording.
- **Multi-issue text.** A sentence that touches both purpose change
  and disclosure today forces the lock chain to pick one. A planner
  can return both groups.
- **Auditable reasoning.** Each retrieval would produce a structured
  `RetrievalPlan` row — what was considered, what was attached, what
  was rejected and why. Reviewers see explicit reasoning.
- **Anti-dumping by design.** Group-level routing has bounded member
  sets. The "show every privacy article when one fires" failure mode
  cannot happen.

### What it would change

- **New tables:** `SourceGroup`, `SourceUnitGroup` (many-to-many),
  `RetrievalPlan`.
- **New columns on `SourceUnit`:** `articleNumber`, `issueTypes`,
  `summary`, `examples`, `negativeExamples`, `obligations`,
  `appliesTo`, `language`, `embeddingVersion` (nullable, populated
  later if/when embeddings land).
- **New column on `FindingSourceCitation`:** `role` enum (PRIMARY /
  REQUIRED_CONTEXT / RELATED / REJECTED_CANDIDATE). Existing rows
  backfill to PRIMARY.
- **Three LLM call points per review** (router + ranker + advisory)
  with one `PromptRun` row each.

### Non-negotiable guard rails

These are the conditions that make the architecture safe. If we ship
the planner without them, we ship something worse than what we have.

- The LLM never picks from the full corpus. Always from a short
  registry-controlled menu.
- Every LLM output is re-validated by deterministic code (id exists,
  id is in the supplied pool, id is APPROVED, role is in the enum,
  forbidden wording stripped).
- The deterministic PRIMARY floor — the LLM cannot mark a unit
  PRIMARY unless its `issueTypes` overlap the claim's primary issue.
- The human reviewer still records `finalDecision`.
- Falls back to today's deterministic path on any LLM failure mode.

### What it would NOT do

- No autonomous agent loop. No tool-using model. Single-shot calls
  with bounded inputs.
- No whole-document LLM retrieval — proven unreliable, breaks the
  allowlist guarantee.
- No `finalDecision` automation.
- No silent prompt or embedding version mixing.
- No new source families until measured retrieval quality is in hand.

---

## 2. Source corpus expansion

### What it is

A deterministic offline pipeline that turns regulatory PDFs into
reviewed `SourceUnit` rows, without spending premium LLM tokens on
raw PDF reading.

```
PDF
  -> deterministic text extraction (pdftotext / pdfplumber)
  -> Unicode + RTL normalization
  -> heading-based article splitting
  -> structure validation
  -> Markdown draft artifacts (Git-tracked)
  -> human structure review
  -> cheap LLM metadata enrichment (one unit at a time)
  -> human metadata approval
  -> deterministic DB load
```

### Why it matters

- Today's registry shows seven families, two of which are `ACTIVE_SELECTIVE`
  (PDPL, NCA ECC). The other four are reference-only or future-selective.
  Pilot adoption likely depends on broader live coverage.
- The PDPL Implementing Regulation is the first natural addition — it
  already has dependency relationships from PDPL articles already cited.
- NIST AI RMF and OWASP LLM Top 10 are non-binding but useful for AI
  Output Source Review framing.

### Hard rules

- **No premium LLM scans whole PDFs.** PDF extraction is solved by free
  tooling. LLM tokens are reserved for per-unit metadata judgment.
- **Markdown drafts in Git first.** Approval is a Git commit, not a
  click. This makes the source corpus reviewable and diffable when
  regulations update.
- **Human approval before citation eligibility.** AI-suggested
  metadata is draft. A human reviewer is the source of truth for
  whether a unit can appear as a citation.
- **Arabic gets dedicated handling.** Arabic PDFs need different
  extraction tooling and post-processing. We do not pretend one
  pipeline handles both languages well.

### What it would NOT do

- No real-time PDF parsing during retrieval.
- No live web scraping of regulator sites.
- No automatic approval based on AI confidence.
- No retrieval over unapproved source material.

---

## 3. Why we are not implementing either of these now

The honest list. Each item is a real constraint, not a wishlist excuse.

### Stage 1 MVP is the priority

The blueprint defines Stage 1 as a generic Trust Gate with three core
review modes, structured findings, source citations, approval queue,
and audit log. We have that. The remaining MVP gaps (upload, dedicated
export, README, second gold-case fixture, real auth) are higher
priority than Stage 2 sophistication because they directly affect
pilot adoption.

### Measurement comes before architecture

Today we do not have measured retrieval quality. We have manual
spot-checks and pilot scenarios. Building a smart retrieval system
without an evaluation harness means we cannot tell if it improves
anything. The first piece of any Stage 2 work is the harness, not
the architecture.

### Schema migrations under deadline pressure are dangerous

The retrieval planner needs new tables, new columns on existing
tables, and a backfill of citation roles. A rushed migration risks
breaking the 660 passing tests that prove today's safety guarantees.
We do not gamble that for an unfinished improvement.

### Token and cost discipline

Three LLM calls per review (router + ranker + advisory) compound
quickly. Adding them without measurement and without per-stage cost
budgets is how bills surprise teams. The eval harness needs to
include latency and token-cost metrics from day one.

### Real auth is a more important pilot blocker

Today's dev session makes every local user effectively an admin.
Before any external pilot, real auth + RBAC verification matters more
than smarter retrieval. A clever planner behind a broken auth wall
is not a pilot-ready product.

### Arabic is a real gap

PDPL is Arabic-binding. The current build is English-only and
silently returns zero findings for Arabic input. That is dishonest
behaviour. Either an "English-only review" notice lands first, or
Arabic claim extraction lands — but pretending Arabic works is not
acceptable.

### Source approval is a process, not code

Even if we ingest more PDFs tomorrow, the units cannot become
citation-eligible until a human reviewer with the right authority
approves them. That gating is intentional. Engineering can build the
pipeline, but adoption depends on the approval process being in
place.

### Adding sources without proven retrieval quality is theatre

Going from two active families to six adds breadth but not depth. If
retrieval keeps source-dumping or silently missing paraphrases, more
sources amplify the failure mode. Quality first, breadth second.

---

## 4. When we would start

Trigger conditions, not dates:

- **Stage 1 MVP pilot has run for at least 2 weeks** with real (or
  realistic) content from the LeenAI dogfooding loop (blueprint
  Section 18.1).
- **The remaining MVP gaps are closed** — upload + extraction, real
  auth, README, dedicated export.
- **An evaluation harness exists** with at least 30 fixtures across
  positive / negative / paraphrase / multi-issue / source-dumping
  cases, and baseline retrieval metrics published.
- **The PDPL Implementing Regulation source package is either
  approved or formally declined.** No half-states.

Until all four are true, the Stage 2 work is premature.

---

## 5. Suggested implementation order when we do start

Each stage gated by the eval harness showing no regression and a
measurable improvement.

1. **Schema + metadata backfill.** Add `SourceGroup`,
   `SourceUnitGroup`, the `SourceUnit` metadata columns,
   `FindingSourceCitation.role`. Backfill existing PDPL and NCA ECC
   units. No retrieval behaviour change.
2. **Eval harness wired in.** Baseline metrics on the current engine.
3. **Deterministic group routing.** Issue → group via SQL, replacing
   `CATEGORY_TO_UNIT_KEYS`. Existing locks + pruner kept as backstop.
   Behind a feature flag. Must show no regression.
4. **LLM group router.** Strict JSON schema. Allowlist re-validation.
   Falls back to deterministic on any failure mode.
5. **LLM ranker with role labels.** Deterministic PRIMARY floor.
   Falls back deterministically.
6. **UI surfaces roles + retrieval plan reasoning.** Reviewer-visible
   "Why this source was attached" panel.
7. **PDF ingestion pipeline.** First target: PDPL Implementing
   Regulation. Markdown drafts in Git, human approval, deterministic
   load.
8. **Arabic claim extraction.** Bilingual eval fixtures land first.

Embeddings (pgvector + curated unit summaries) come later, only if
group-router accuracy on paraphrase fixtures plateaus below ~85% and
the failure analysis points at paraphrase variance.

---

## 6. Cutlines — when we would stop

These are explicit permission-to-stop points. Each cutline is a
useful waypoint, not a failure:

- **After Stage 1**: a more honest, more auditable MVP. Pilot-ready
  for the dogfooding loop. Cut here if Stage 2 funding or time
  disappears.
- **After Stage 3 (deterministic routing)**: measurably better
  retrieval, no new model bills. Safe long-term shipping point.
- **After Stage 5 (LLM ranker)**: a smart bounded retrieval system on
  the pilot corpus. English-only, hand-seeded. Pilot-ready for
  English customers in regulated industries.
- **Full plan**: smart retrieval, broader sources, Arabic support,
  optional embeddings. This is the ambition, not the commitment.

---

## 7. What we explicitly will not do

Even when Stage 2 starts:

- No autonomous agent retrieval.
- No whole-document LLM scanning.
- No unapproved source retrieval.
- No AI-set `finalDecision`.
- No bypass of the validation gate.
- No new source families before measured quality.
- No silent prompt / embedding version mixing.
- No "the LLM said so" as an audit answer.
- No legal advice. No compliance certification. No automatic
  approval.

These are the same boundaries today's Stage 1 already enforces.
Stage 2 inherits them unchanged.

---

## 8. One-line summary

The future direction is a bounded hierarchical retrieval planner
plus a deterministic PDF ingestion pipeline. Both are deferred today
because the Stage 1 MVP is the priority, measurement comes before
architecture, real auth is a higher-priority pilot blocker, and
adding sources without proven retrieval quality amplifies failure
modes. When the four trigger conditions in Section 4 are met, the
implementation order in Section 5 starts.
