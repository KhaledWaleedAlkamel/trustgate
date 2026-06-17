# Semantic Retrieval + LLM-Assisted Ingestion — Build Design

Status: **approved design, not yet built.** This is the concrete build spec for
adopting vector semantic retrieval and per-PDF LLM-assisted ingestion.

It activates the two deferred tracks in [FUTURE_DIRECTION.md](FUTURE_DIRECTION.md)
and **amends** [SOURCE_INGESTION_STRATEGY.md](SOURCE_INGESTION_STRATEGY.md)
(the "no embeddings / no vector search" line). Everything else in the ingestion
constitution stays in force.

---

## 1. Goal and operating constraints

**Product goal.** A user submits an advertisement / announcement. If it contains a
risk, it is flagged, and the UI shows the **violated article number + document
name**. Hovering the article number reveals that article's **exact text** (what
regulation was violated).

**Constraints that shape the design (from Khaled, 2026-06-16):**

| Constraint | Consequence for the design |
|---|---|
| ≤ 10 documents, ~25–50 articles each (~250–500 units total) | Tiny corpus. No external vector DB. `pgvector` or even in-memory cosine is enough. |
| "Plausible, not 100% efficient" — a bundle of ~5 related articles is fine, even desired | Retire the precision **collapse-locks**. Return semantic top-K as a bundle. |
| "Efficient but real at the same time" | Selection is flexible (semantic); cited **text is always exact + human-verified**. Flexibility is in *which* articles, never in fabricating their text. |
| Upload one PDF at a time; the system decides which articles go together | LLM-assisted ingestion drafts units + topic clusters + dependency edges + global flags; a human verifies before `APPROVED`. |

**Design principle:** *Semantic = recall. Deterministic = sensible ordering +
guard rails. Human-verified `SourceUnit.text` = the citation.* A compliance tool
may bundle loosely, but it must never cite wording it cannot show verbatim.

---

## 2. What changes vs. the current build

**Kept unchanged**
- `SourceUnit` is still the atom (one Article / Control / Clause) with exact text.
- Citation UX fields already exist: `SourceUnit.unitLabel` (article #),
  `PolicySource.name` (doc name), `SourceUnit.text` (+ `FindingSourceCitation.quote`
  / `relevanceNote`) for the hover. **The hover feature is display work, not schema work.**
- Org-scoping, `approvalStatus` gate, `legalWeight`, `topicTags`, `SourceDependency`
  graph, `isGlobalContext`, document `profile`.
- **No chunking.** Embeddings are computed over the *whole unit*, not arbitrary slices.

**Retired**
- The ~200 lines of collapse-locks in
  [features/sources/citationRetrieval.ts](../features/sources/citationRetrieval.ts)
  (`isBreachNotificationFinding`, `preferredNcaEccUnitKey`, the per-article forced
  collapse, `prunePrivacyPrimariesBySignal`). These optimise for pinpoint precision,
  which is explicitly not wanted.
- `CATEGORY_TO_UNIT_KEYS` as the **primary** seed. Demoted to an optional soft boost.
- The no-embeddings assertions in
  [tests/no-chunking.test.ts](../tests/no-chunking.test.ts) (see §8).

**Added**
- A vector embedding per unit (`pgvector`).
- A local embedding step at ingest and at query time (`fastembed`, on-box, free).
- An LLM-assisted ingestion pass (drafts units, groupings, dependencies; human-approved).

---

## 3. Architecture

```
INGEST (per PDF, one-time, human-approved)        RETRIEVE (per ad/announcement)
──────────────────────────────────────────       ──────────────────────────────────
PDF + SHA-256  ──► PolicySource (+ profile)        input text (or flagged sentence)
   │                                                 │
   ▼                                                 ▼
LLM split  ──► draft SourceUnits                   embed (fastembed, local)
   + topicTags (controlled vocab)                    │
   + isGlobalContext (definitions/scope)             ▼
   + dependency edges ("which go together")        cosine top-K (K≈5) over org units
   + legalWeight                                     │
   │                                                 ▼
   ▼                                                + union global/definition deps of top hit(s)
HUMAN VERIFY in review screen                        │
   │  (fix splits, tags, links, weights)             ▼
   ▼                                                soft sort by legalWeight (BINDING first)
APPROVED  ──► embed each unit  ──► store vector       + optional soft category boost
                                                     │
                                                     ▼
                                                   bundle of ~5 units
                                                     │
                                                     ▼
                                                   CITE: "PDPL — Article 10"
                                                     hover = exact verified text
```

---

## 4. Schema changes (Prisma + migration)

### 4.1 Enable pgvector

```sql
-- migration: enable extension
CREATE EXTENSION IF NOT EXISTS vector;
```

### 4.2 `SourceUnit` gains an embedding + bookkeeping

`prisma/schema.prisma` (Prisma has no native `vector` type — declare via
`Unsupported` and index in raw SQL):

```prisma
model SourceUnit {
  // ...existing fields...
  embedding        Unsupported("vector(384)")?   // bge-small-en-v1.5 = 384 dims
  embeddingModel   String?                        // e.g. "bge-small-en-v1.5"
  embeddedAt       DateTime?
}
```

```sql
-- migration: ANN index (cosine). IVFFlat is fine; at ~500 rows even a seq scan is instant.
CREATE INDEX source_unit_embedding_idx
  ON "SourceUnit" USING ivfflat (embedding vector_cosine_ops) WITH (lists = 10);
```

> At ~500 rows the index is optional — a full cosine scan in SQL or JS is sub-millisecond.
> Add it for cleanliness / future growth, not necessity.

### 4.3 Topic taxonomy (controlled vocabulary)

`topicTags` stays as the per-unit tag array, but tags must come from a **shared,
controlled list** so they pivot across documents. Lightweight option (no new table):
a `lib/sources/topics.ts` constant the ingestion UI validates against. Heavier option
(if topics need descriptions/ownership): a `Topic` table keyed by slug. **Recommended:
start with the constant; promote to a table only if topics need metadata.**

```ts
// lib/sources/topics.ts
export const TOPICS = [
  "purpose-limitation", "consent", "disclosure-to-third-parties",
  "breach-notification", "security-safeguards", "notice-at-collection",
  "misleading-claims", "delivery-commitments", "liability-admission",
  // ...one controlled list across all docs...
] as const;
export type Topic = (typeof TOPICS)[number];
```

---

## 5. Ingestion pipeline (the "one PDF at a time" idea)

A new flow: `features/sources/ingestion/`. Each PDF is processed alone, drafted by
an LLM, then **human-verified before anything becomes retrievable**.

**Step 1 — Register the document.** Upload PDF → compute SHA-256 → create
`PolicySource` with a `profile` (structureType, defaultUnitType…). Profile may itself
be LLM-suggested and human-confirmed.

**Step 2 — LLM draft ("decide which articles go together").** Send the document text
to the advisory LLM with a structured-output schema. It returns, per article:
- `unitKey`, `unitLabel`, `title`, exact `text`, `unitType`, `legalWeight`
- `topicTags` (must be from the controlled list; may propose additions for review)
- `isGlobalContext` (true for definitions / scope / general principles)
- proposed `dependencies`: edges to other units (`DEFINES`, `DEPENDS_ON`,
  `EXCEPTION_TO`, `RELATED_TO`, `CONTEXT_FOR`) — **this is the "which articles go
  together" grouping.**

The LLM **drafts**; it never approves. Output lands as `approvalStatus: DRAFT`.

**Step 3 — Human verification screen.** Reviewer fixes article boundaries, corrects
the exact text against the PDF, adjusts tags/weights, and accepts/edits the proposed
dependency edges and global flags. This is the realism gate: the LLM proposes the
clustering, a human signs off. (Matches the constitution's "dependencies must be
explicit" — now LLM-drafted, human-confirmed.)

**Step 4 — Approve + embed.** On approval: set `approvalStatus: APPROVED`, embed
`title + "\n" + text + "\n" + topicTags.join(" ")` with `fastembed`, store the vector,
stamp `embeddingModel` + `embeddedAt`. Log an `AuditEvent`.

> Why LLM-draft + human-verify and not full auto: auto-extracted legal text can be
> subtly wrong, and a compliance gate must show verbatim wording. The human pass is
> cheap (one PDF, ~25–50 articles) and preserves the exact-text guarantee.

---

## 6. Retrieval pipeline (replaces collapse-locks)

New `features/sources/semanticRetrieval.ts`. Pure, org-scoped, deterministic given a
fixed embedding model + corpus (the only fuzziness is cosine ordering, which is stable).

```ts
interface SemanticRetrievalInput {
  organizationId: string;
  text: string;              // ad/announcement text, or the flagged sentence
  findingCategory?: string;  // optional soft boost
  k?: number;                // default 5
}

async function retrieveBundle(input): Promise<RetrievedUnit[]> {
  // 1. Embed the input (fastembed, local).
  const qv = await embed(input.text);

  // 2. Cosine top-K over APPROVED, in-org, retrieval-allowed units.
  //    SQL: ORDER BY embedding <=> $qv LIMIT k*2  (overfetch for filtering)
  let cands = await repo.nearestUnits(input.organizationId, qv, (input.k ?? 5) * 2);

  // 3. Soft re-rank: cosine score
  //      + legalWeight prior (BINDING > INTERPRETIVE > INTERNAL_POLICY > ILLUSTRATIVE)
  //      + small category boost if findingCategory matches a unit's tag/category.
  //    NO hard collapse. NO single-article lock.
  cands = softRank(cands, input.findingCategory).slice(0, input.k ?? 5);

  // 4. Bundle context: union in global/definition deps of the top hit(s)
  //    via existing SourceDependency expansion (DEFINES / DEPENDS_ON / CONTEXT_FOR).
  const bundle = await expandWithDependencies(cands, repo);  // reuse existing helper

  // 5. Enrich with PolicySource for the citation surface (doc name).
  return enrich(bundle, repo);
}
```

Notes:
- **K≈5 by default** → the "5 articles combined" behaviour you want.
- The existing `expandWithDependencies` in
  [features/sources/retrieval.ts](../features/sources/retrieval.ts) is reused as-is.
- Production demo/draft-source exclusion (`isSourceAllowedForRetrieval`) is preserved.
- `findingCategory` is **optional** — a soft nudge, not a filter, so a new doc with no
  category mapping still retrieves.

---

## 7. Citation + hover surface (mostly already built)

Attachment ([features/citations/attachmentService.ts](../features/citations/attachmentService.ts))
persists the bundle's units as `FindingSourceCitation` rows (extend it to persist the
context tier too, or keep primary-only initially). The UI renders, per cited unit:

- **Badge:** `${PolicySource.name} — ${SourceUnit.unitLabel}` → e.g. *"PDPL — Article 10"*.
- **Hover/tooltip:** `SourceUnit.text` (the exact regulation wording) and, when present,
  `FindingSourceCitation.quote` / `relevanceNote` to point at the violated span.

No schema change needed for the hover — it's a tooltip over existing fields.

---

## 8. Tests / guardrails

- **Amend** [tests/no-chunking.test.ts](../tests/no-chunking.test.ts): keep the
  "no random chunking" assertions (we still never chunk), **remove** the
  embeddings/`pgvector` ban, and **add** a positive assertion: *embeddings are computed
  per whole SourceUnit, never over sub-unit slices* (e.g. no splitter tokens, embedding
  input is the unit text).
- **New tests:**
  - exact-text invariant: a cited unit's displayed text === stored `SourceUnit.text`
    (no LLM rewriting at retrieval).
  - org-scope + approval: nearest-neighbour never returns cross-org or non-`APPROVED`
    units.
  - bundle size: retrieval returns ≤ K primaries + their declared dependencies.
  - determinism: same input + same corpus + same model → same ordered bundle.
  - ingestion: DRAFT units are never retrievable; approval is required before embedding.

---

## 9. Infrastructure / cost

- **Embedding model:** `fastembed` (ONNX, Node, CPU) with `BAAI/bge-small-en-v1.5`
  (384-dim). Local, free, on-box → the user's ad text never leaves the machine
  (satisfies "no external AI for confidential data"). ~30–100 MB model, one-time download.
- **Vector store:** `pgvector` in the existing Postgres. No Pinecone/Qdrant/Weaviate.
- **Cost:** embedding ~500 units ≈ seconds, $0. Per query ≈ one short embedding, $0.
- **Re-embed trigger:** whenever a unit's `text`/`title`/`topicTags` change, or the
  embedding model version changes (stamp `embeddingModel`).

---

## 10. Build order

1. Migration: enable `vector`, add `embedding`/`embeddingModel`/`embeddedAt` to `SourceUnit`.
2. `lib/sources/embedding.ts`: `embed(text): Promise<number[]>` wrapper over fastembed.
3. `lib/sources/topics.ts`: controlled topic list.
4. Backfill: embed existing seeded units (one script).
5. `features/sources/semanticRetrieval.ts` + repo `nearestUnits()` (raw SQL cosine).
6. Swap the attachment service to call semantic retrieval; delete collapse-locks.
7. Update `no-chunking.test.ts` + add the new tests (§8).
8. Ingestion flow (`features/sources/ingestion/`) + human-verify screen.
9. Hover/tooltip on the citation badge in the review detail UI.

Steps 1–7 deliver the retrieval engine on the current corpus. Step 8 delivers the
"upload one PDF at a time" pipeline. Step 9 is the visible payoff.

---

## 11. Open decisions

- **Query text granularity:** embed the whole ad, or per-flagged-sentence? Per-sentence
  gives tighter bundles; whole-ad gives broader recall. Recommend per-finding sentence,
  fall back to whole text.
- **Topic constant vs. `Topic` table:** start with the constant (§4.3); promote only if
  topics need descriptions/ownership.
- **Context tier persistence:** persist `requiredContext`/`related` citations (needs a
  `role` column on `FindingSourceCitation`) or keep primary-only for now.
