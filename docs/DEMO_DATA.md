# Demo Data

This document describes the synthetic demo seed used for internal demos. It exists for one reason: so a presenter can show the full Trust Gate review → analyze → decide → report loop without typing anything live and without ever touching real client data.

> **Warning.** The seed is synthetic-only. Do not edit it to add real client names, real customer messages, real personal data, real legal matters, or any real confidential content. The structural tests in [`features/reviews/seed/tests/demoData.test.ts`](../features/reviews/seed/tests/demoData.test.ts) will fail the build if recognisable real-looking data drifts in. That is the intended behavior.

---

## What is seeded

The seed runs in two phases, both idempotent.

### Phase 1 — Saudi E-Commerce Law source corpus

[`features/sources/seed/ecommerceLaw.ts`](../features/sources/seed/ecommerceLaw.ts)

- One `PolicySource` (`sa-ecommerce-law`) for the demo organization (`dev-org-1`).
- 26 `SourceUnit` rows mapped to the law's articles (article texts are placeholder strings — see the source-ingestion strategy doc).
- 8 `SourceDependency` rows describing `DEPENDS_ON` / `RELATED_TO` relations between articles.
- All units are seeded as `APPROVED` (retrieval / citation eligibility only — **not** legal approval, **not** compliance certification).

Skipped if the source key already exists for the demo org.

### Phase 2 — Synthetic demo reviews

[`features/reviews/seed/demoData.ts`](../features/reviews/seed/demoData.ts)

Five reviews are created under `dev-org-1` as `dev-user-1`. Every title starts with `[DEMO]`. Every input contains an obvious synthetic marker (`ExampleCo`, `@example.test`, `0500000000`, `Demo User`, or `DEMO-ONLY`).

| # | Title | Mode | Status | What it demonstrates |
|---|---|---|---|---|
| 1 | `[DEMO] ExampleCo landing page — superlatives` | `PUBLIC_CLAIMS_REVIEW` | DRAFT | Misleading-claim rules firing on "the best" / "fastest". |
| 2 | `[DEMO] Outbound message — personal data exposure` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` | DRAFT | Privacy/confidentiality rules firing on a phone number and email. |
| 3 | `[DEMO] ExampleCo enterprise proposal — commercial commitments` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` | DRAFT | Commercial-commitment rules firing on "guaranteed delivery" / "SLA" / "free support forever". |
| 4 | `[DEMO] AI-generated FAQ — weak source grounding` | `AI_OUTPUT_SOURCE_REVIEW` | DRAFT | AI hallucination rules firing on "according to research" / "studies show" / unsourced percentages. |
| 5 | `[DEMO] Press release — decided (needs revision)` | `PUBLIC_CLAIMS_REVIEW` | **DECIDED** with `finalDecision = NEEDS_REVISION` | A fully traversed review with two seeded findings, two seeded recommendations, citations (when the ECL corpus is also seeded), and an `ApprovalRecord` with a reviewer note. Use this one to open `/reviews/[id]/report`. |

Reviews 1–4 are left in `DRAFT` on purpose — the presenter clicks "Run rule-based analysis" live so the deterministic pipeline is visible.

Skipped on subsequent runs: if any review with the `[DEMO]` title marker already exists in the demo organization, the entire phase 2 seed is a no-op.

---

## How to run

```sh
# 1. Make sure DATABASE_URL points at a development database.
# 2. Apply schema.
npx prisma migrate dev
# 3. Seed.
npx prisma db seed
# (Equivalent: npm run db:seed)
```

The seed runner is configured under `package.json#prisma.seed` using `npx tsx prisma/seed.ts`. No new direct dependency is added — `tsx` is fetched on demand by `npx`.

## How to reset

```sh
# Drop and recreate the dev DB (destroys all local data, not just seed data).
npx prisma migrate reset
# Then seed again.
npx prisma db seed
```

For a softer reset that only removes the seeded demo reviews — delete every `ReviewRequest` whose title starts with `[DEMO]` in the demo org and re-run the seed. The same idempotency check that prevents duplication will let it run again.

---

## Safety rails

The seed contract is enforced by [`features/reviews/seed/tests/demoData.test.ts`](../features/reviews/seed/tests/demoData.test.ts). The tests fail the build if:

- Any seeded title is missing the `[DEMO]` marker.
- Any seeded `inputText` is missing an obvious synthetic marker.
- Any seeded `inputText` contains a real-looking email (`@gmail.com`, `@hotmail.com`, `@outlook.com`, `@yahoo.com`, `@icloud.com`, `@protonmail.com`).
- Any seeded `inputText` contains a phone number other than the obvious fake `0500000000`.
- Any **advisory** string (title, audience, claim text, finding title/explanation/evidence, recommendation text, decision comment) contains a banned word: `legally approved`, `compliant`, `certified`, `legal opinion`, `automatic approval`, or the standalone word `safe` — or the source-strategy-banned word `chunk`.
- The seed creates any `PromptRun` (no AI is invoked by the seed).
- The seed module imports an AI provider, calls `fetch(`, or references any forbidden external-action verb.
- Any decided review's `finalDecision` falls outside `{APPROVED_FOR_USE, NEEDS_REVISION, ESCALATE_TO_LEGAL, REJECTED}`.
- Any seeded record lands outside the demo organization.

Note that the **content under review** (`inputText`) intentionally contains risky phrases — that is exactly what a review pipeline is supposed to flag. The advisory layer that wraps that content stays clean.

---

## Do not

- Do not run the demo seed against a production database.
- Do not edit it to embed real client content "just for one demo".
- Do not add a "use real customer data for demo" toggle.
- Do not extend it to seed `PromptRun` rows for non-mock providers — `PromptRun` persists hashes only, and the seed should not pretend an AI run happened.
- Do not silence the structural tests if they start failing. They are the contract.
