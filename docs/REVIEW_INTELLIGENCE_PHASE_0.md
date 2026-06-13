# Review Intelligence — Phase 0

Purpose: inventory the review intelligence that already exists in the codebase but is hidden, underused, or not clearly surfaced in the review detail UI. This is an audit-and-decision document. No code, schema, rules, retrieval, prompts, or sources are changed in Phase 0.

Scope of audit: `prisma/schema.prisma`, `features/risk-rules/rules/*`, `features/sources/citationRetrieval.ts`, `features/ai-review/{service,schemas,persist}.ts`, `app/(dashboard)/reviews/[id]/page.tsx`, existing `tests/` and feature tests.

---

## 1. Existing intelligence already present

The following fields and concepts are already implemented and persisted. They form the real starting point of the Review Intelligence Layer.

### Persisted fields (Prisma)

- `Claim.claimType` — string label per claim (e.g., AI-produced claim type).
- `Claim.confidence` — `Float?`, 0–1 on AI claims.
- `Claim.sourceStatus` — string; the AI advisory schema constrains it to `SUPPORTED | UNSUPPORTED | PARTIALLY_SUPPORTED | SOURCE_REQUIRED | NOT_APPLICABLE`.
- `Claim.text` — the extracted claim text.
- `RiskFinding.escalationRequired` — boolean per finding.
- `RiskFinding.evidence` — matched text quoted from the input.
- `RiskFinding.severity` — `GREEN | YELLOW | RED | BLACK`.
- `RiskFinding.category` — the seven risk categories used by retrieval seeding.
- `Recommendation.saferWording` — optional safer wording draft per recommendation.
- `Recommendation.action` — short action sentence.
- `Recommendation.ownerRole` — role expected to act.
- `PromptRun.{model, promptVersion, inputHash, resultHash, tokenInput, tokenOutput}` — provenance and reproducibility metadata for each AI run.
- `FindingSourceCitation.{quote, relevanceNote}` — per-citation context fields.
- `SourceUnit.{legalWeight, topicTags, approvalStatus, isGlobalContext}` — retrieval-relevant unit metadata.
- `SourceDependency.relationType` — `DEFINES / DEPENDS_ON / EXCEPTION_TO / PENALTY_FOR / RELATED_TO / CONTEXT_FOR / CROSS_REFERENCES`.

### Computed intelligence (runtime)

- `AIReviewOutputSchema.executiveSummary` — produced by the provider.
- `AIReviewOutputSchema.questionsForReviewer` — produced by the provider.
- `AIReviewOutputSchema.boundaryNotice` — produced by the provider.
- Citation retrieval bundle produces three groups: `primarySourceUnits`, `requiredContextUnits`, `relatedUnits` (`features/sources/citationRetrieval.ts`).
- Source dependency expansion is implemented: `DEFINES / DEPENDS_ON / CONTEXT_FOR` → required context; `PENALTY_FOR / RELATED_TO / CROSS_REFERENCES / EXCEPTION_TO` → related.
- Primary source-locking heuristics are implemented for several PDPL articles (Article 10 purpose limitation, 12 privacy-policy transparency, 13 notice at collection, 15 disclosure, 19 safeguards, 20 breach notification) and for NCA ECC unit selection.
- Mode-aware scoring: `MODE_CATEGORY_BOOST` boosts primaries when the finding category matches what a review mode emphasises.
- `LEGAL_WEIGHT_PRIOR` prior in retrieval scoring (BINDING > INTERPRETIVE > INTERNAL_POLICY > ILLUSTRATIVE > CONTEXT_ONLY).
- Demo/draft source filtering in production (`isSourceAllowedForRetrieval`).
- AI output sanitisation: citations referring to source unit ids not supplied to the provider are stripped (`sanitizeAIOutputSourceReferences`).
- AI deduplication: AI findings that duplicate an existing rule finding by category + normalised title (+ evidence overlap) are skipped at persist time (`isDuplicateOfExisting` in `features/ai-review/persist.ts`).
- One-AI-run-per-review guard: `AI_REVIEW_ALREADY_RUN`.

---

## 2. Hidden or underused intelligence

These already exist in code or in persisted data but are **not surfaced clearly** on the review detail page (`app/(dashboard)/reviews/[id]/page.tsx`).

| Intelligence | Status today | Where it should appear |
|---|---|---|
| `Recommendation.saferWording` | Stored, not rendered. Only `rec.action` is shown in the AI recommendations list. | AI advisory section, labelled "Suggested wording for reviewer consideration". |
| `AIReviewOutputSchema.executiveSummary` | Returned, validated, not rendered. | Top of AI advisory section. |
| `AIReviewOutputSchema.questionsForReviewer` | Returned, validated, not rendered. | AI advisory section, "Reviewer questions". |
| `AIReviewOutputSchema.boundaryNotice` | Returned, validated, not rendered. | Footer of AI advisory section to make the supplemental boundary visible. |
| `Claim.confidence` (AI) | Persisted, not rendered. | Next to AI claim type / source status (already shown). |
| `Citation.requiredContextUnits` | Computed by retrieval, not exposed in the UI; review detail only renders the per-finding citation chip set from `FindingSourceCitation`. | A "Related source units to consider" panel under each finding. |
| `Citation.relatedUnits` | Computed by retrieval, not exposed in the UI. | Same panel, separate group label. |
| `FindingSourceCitation.quote` / `relevanceNote` | Persisted, not rendered. | Inside source-unit chip popover or expandable row. |
| `PromptRun.{inputHash, resultHash, tokenInput, tokenOutput}` | Persisted, partially rendered (model, promptVersion). | Provenance row in AI advisory section. |
| Retrieval debug bundle (`seedKeysFromCategory`, ranking breakdown, expansion path) | Computed and returned by `retrieveCitationsForFinding`, never persisted, never shown. | Out of scope for end users; useful for reviewer "Why this was flagged" diagnostics if exposed behind a role flag. |

The pattern: **most of the supplemental advisory layer the team wants to build already exists at the data layer and is dropped at the render layer.**

---

## 3. Do-not-duplicate rules

Phase 1 and beyond MUST reuse the following rather than introducing parallel concepts.

- **Source support vocabulary.** Reuse `SourceStatusSchema` (`SUPPORTED | UNSUPPORTED | PARTIALLY_SUPPORTED | SOURCE_REQUIRED | NOT_APPLICABLE`). Do not introduce a new "strong / partial / weak / none" enum. If `RiskFinding` needs a source-support field, mirror this enum.
- **Claim fields.** Reuse `Claim.claimType`, `Claim.text`, `Claim.confidence`, `Claim.sourceStatus`. Do not introduce a second "extractedClaims" entity.
- **Safer wording.** Reuse `Recommendation.saferWording`. Do not add a separate `SaferWordingSuggestion` entity.
- **Reviewer questions.** Reuse `AIReviewOutputSchema.questionsForReviewer`. Do not add a parallel field.
- **Executive summary / boundary notice.** Reuse the AI schema fields. Do not duplicate at the rule layer.
- **Citation groups.** Reuse `primarySourceUnits / requiredContextUnits / relatedUnits` from the citation retrieval bundle. Do not introduce a flat "sourceCandidates" list parallel to it.
- **Escalation.** Reuse `RiskFinding.escalationRequired`. Do not add a second `escalationNeed` column.
- **Severity.** Reuse `RiskSeverity`. Do not add a parallel red/yellow/green tag.
- **Dependency relations.** Reuse `SourceDependency.relationType`. Do not invent new relation names.

---

## Update — Privacy primary signal pruning (implemented)

Manual testing surfaced source dumping on plain privacy collection statements
(e.g. "We collect customer personal data during account setup to create and
manage the customer account."). The seed map for
`PRIVACY_CONFIDENTIALITY` carries 11 unit keys; when none of the
collapse-to-single lock heuristics fire, the top-`DEFAULT_LIMIT` ranked list
survives unfiltered, pulling in disclosure, safeguards, consent,
cybersecurity, and e-commerce units irrespective of signal support.

Fix: a deterministic signal-based pruner in
[features/sources/citationRetrieval.ts](../features/sources/citationRetrieval.ts),
scoped to `PRIVACY_CONFIDENTIALITY`, applied after the existing locks and
NCA ECC override. Each gateable unit declares the regex it needs in the
combined finding text to remain primary. Articles 12 and 13 stay exempt as
universal notice/transparency anchors. A defensive floor keeps the original
list if pruning would empty it.

- `CATEGORY_TO_UNIT_KEYS` is unchanged — sources remain retrievable and
  dependency-expandable.
- Lock heuristics for Article 10 / 13 / 15 / 19 / 20 are unchanged.
- Other categories pass through untouched.

Tests landed in
[features/sources/tests/citationRetrieval.test.ts](../features/sources/tests/citationRetrieval.test.ts)
cover: account-setup collection, plain personal-data reference (no lock),
purpose-change, partner disclosure, safeguards, non-privacy passthrough, and
the defensive empty-floor case.

---

## Update — PDPL Article 10 deterministic metadata v1 (implemented)

Phase 0 §5 defined a small English-only deterministic tag set for PDPL
Article 10 purpose-change findings. A follow-up decision gate approved
implementing v1.

**Scope shipped:**

- Storage: `RiskFinding.metadata Json?` (Option A from Phase 0 §4), Zod-validated
  in `features/findings/metadata.ts`. Migration:
  `20260613140000_add_risk_finding_metadata` — additive, nullable.
- Extractor: pure function keyed on rule id
  `PC.PERSONAL_DATA_PURPOSE_CHANGE`. Other rules return null; AI-persisted
  findings stay null.
- Eight rule-derived boolean tags as listed in §5.
- A short `detectedSignals` array (substrings actually present in the
  matched evidence) and a fixed `reviewerFocus` list (with the
  partner-related item appearing only when partner wording is detected).
- Render: a "Why this was flagged" panel inside the deterministic finding
  card, disclaiming the tags as rule-derived (not a risk score, not a
  compliance attestation).

**Why this was deliberately small:**

- All tags map to substring tests over the rule's already-captured
  evidence. No free-text semantic inference.
- v1 covers one rule. Other PDPL articles (13, 15, 19, 20) and NCA ECC
  items are deferred until this layer has shown its weight in pilot use.
- Render-side `parseFindingMetadata` re-validates the stored JSON, so
  tampered or stale rows render nothing rather than guessing.

**Why the risk matrix is still deferred:**

- Phase 0 §6 framed the matrix as *rule-attributed risk dimensions*, not
  measured scoring. With one rule shipped, there is no signal to justify
  rule-attributed dimensions beyond what severity / escalation already
  encode. Revisit when at least 3–4 rules carry metadata.

**Scope confirmed English-only.** Arabic binding work remains deferred
per Phase 0 §8.

---

## Update — AI-run advisory artifacts persistence (decision recorded)

After Phase 0 was first written, a follow-up decision gate evaluated persisting
`executiveSummary`, `questionsForReviewer`, and `boundaryNotice` — fields
produced by `AIReviewOutputSchema` but previously dropped at the persist step.

**Decision: implemented.** Justification:

- All three are required, Zod-validated fields on `AIReviewOutputSchema`, so
  they arrive on every successful run.
- They are AI-run-level artifacts (one per run), not per-finding or per-claim.
  PromptRun already holds AI-run-level provenance (`model`, `promptVersion`,
  `inputHash`, `resultHash`, `tokenInput`, `tokenOutput`); these three fields
  belong on the same row.
- No duplication with `Claim` / `RiskFinding` / `Recommendation`, which are
  per-item structures.
- Persisting them does not change `finalDecision`, retrieval, citation
  allowlist filtering, or AI safety constraints. The render layer keeps them
  in the supplemental AI advisory section behind the "Advisory only" framing.

**Storage shape chosen: Option A (typed columns on `PromptRun`).** Not the
JSON `advisoryMetadata` option, because:

- The three fields are stable schema contracts, not evolving metadata.
- `PromptRun`'s existing columns are all typed and queryable; consistency.
- `questionsForReviewer` maps cleanly to `String[]`, matching the existing
  `SourceUnit.topicTags` pattern.
- A typed JSON column was reserved (in Section 4) for the *evolving*
  rule-attributed risk dimensions on `RiskFinding`, which is a different
  use case.

Migration: `20260613130000_add_prompt_run_advisory_artifacts` — additive,
nullable for the two text fields, `DEFAULT ARRAY[]::TEXT[]` for the array
field. Existing `PromptRun` rows render safely because the UI guards each
field with a truthy / length check.

**What remains deferred:**

- Persisting any provider request/response payload beyond the validated
  output (out of scope and out of safety appetite).
- Persisting the citation retrieval bundle's group labels
  (`primarySourceUnits` / `requiredContextUnits` / `relatedUnits`); current
  `FindingSourceCitation` rows are still flat.
- Re-run policy changes: still one AI run per review (`AI_REVIEW_ALREADY_RUN`).

---

## 4. Storage decision options

The future Review Intelligence Layer will need somewhere to persist deterministic tags (Section 5) and rule-attributed risk dimensions (Section 6). Two options:

### Option A — Typed JSON metadata on `RiskFinding`

Add a single `metadata Json?` column on `RiskFinding`, typed in application code via Zod.

Pros:
- Single migration, no new table.
- Dimensions evolve without further migrations.
- Same tenancy/audit story as the parent finding.
- Reads piggy-back on the existing `RiskFinding` query path.

Cons:
- Not queryable as first-class columns (no per-dimension index).
- Schema drift risk if the Zod type and the stored JSON diverge.

### Option B — Separate `ReviewIntelligence` table

A new table keyed by `reviewRequestId` (and optionally `riskFindingId`) holding structured columns for each dimension and tag.

Pros:
- Queryable per dimension; analytics-friendly later.
- Cleaner separation of concerns.

Cons:
- New table, new migration, new repository, new tenancy checks, new audit shape.
- More moving pieces for a v1 whose dimensions are still being designed.

### Recommendation

**Option A (typed JSON on `RiskFinding`)** is the smallest pilot-safe option. Validate every read and write through a single Zod schema. Revisit and migrate to Option B only if and when analytics or per-dimension querying becomes a real requirement.

**Phase 0 does not implement either option.** This is a decision recorded for Phase 1.

---

## 5. Deterministic metadata scope (English-only v1, PDPL Article 10)

Limit v1 deterministic tags to what regex can reliably derive from the submitted text. No free-text semantic fields. No business-context narratives. The tag set below is the only scope for the first deterministic intelligence pass.

```
personalDataDetected: boolean
originalCollectionContextDetected: boolean
futurePurposeDetected: boolean
marketingUseDetected: boolean
analyticsUseDetected: boolean
partnerImplicationDetected: boolean
purposeExpansionDetected: boolean
noticeQuestionRaised: boolean
```

Rules:

- All fields are booleans. No confidence numbers at the tag layer.
- Each tag must be derivable from at least one named regex in `features/risk-rules/rules/privacy.ts` or a dedicated extractor next to it.
- Tags are scoped to PDPL Article 10 in v1. Other articles add their own tag sets in later phases.
- Tags MUST NOT include narrative strings like `topic: "secondary_use_of_personal_data"` or `businessContext: "..."`. Those are AI-shaped tasks and belong in the AI advisory layer, not the deterministic layer.

---

## 6. Risk matrix wording — "rule-attributed risk dimensions"

The first version of the matrix is a **rule-attributed table of risk dimensions**, not a measured risk score. Each dimension is a constant or simple boolean derived from the rule definition itself. Call it that in code, UI, and docs.

Suggested v1 dimensions:

```
regulatoryImpact        // low | medium | high
customerImpact          // low | medium | high
businessCommitmentRisk  // low | medium | high
sourceStatus            // reuse SourceStatusSchema
escalationNeed          // mirror RiskFinding.escalationRequired
```

Excluded from v1:

- `reversibility` — no reliable data source today; excluded until one exists.
- `confidence` — excluded unless and until it is derived from existing fields (e.g., number of independent rules firing, source support strength, evidence span coverage). A constant masquerading as a confidence number is worse than no number.

UI labelling must read "Rule-attributed risk dimensions" (or equivalent phrasing). Do not call it "measured risk" or "scored risk".

---

## 7. Re-run policy

Current behaviour: `runAIReviewForUser` throws `AI_REVIEW_ALREADY_RUN` if any `PromptRun` exists for the review. Effectively one AI run per review.

Recommendation for now: **keep the one-shot policy**. Reasons:

- Audit integrity: each review has a single, hashable AI input/output pair (`inputHash`, `resultHash` on `PromptRun`).
- Dedup logic in `persist.ts` assumes a one-pass AI pipeline.
- Prompt and provider input iteration during development belongs in the evaluation harness (Section 9), not in production reviews.

If controlled re-runs are needed later (e.g., after prompt or extraction-layer upgrades), introduce them explicitly:

- Require REVIEWER/ADMIN role.
- Create a new `PromptRun` row; never mutate the previous one.
- Mark prior AI artefacts as superseded rather than deleting.
- Log the re-run as a distinct audit action (e.g., `AI_REVIEW_RERUN`).

Phase 0 records this position; Phase 1 does not change it.

---

## 8. Bilingual scope

- **v1 is English-only.** All current risk rules in `features/risk-rules/rules/*` are English regexes. The deterministic tag set in Section 5 is English-only.
- **Arabic binding verification is deferred.** PDPL is Arabic-binding; that work remains a tracked pilot limitation.
- **Do not silently imply Arabic coverage.** If the input text is detected as non-English, the UI should not show "no findings" as if the system reviewed it. v1 may render an explicit "English-only review in this version" notice. (Implementation deferred — recorded as a constraint here.)

---

## 9. Evaluation plan (turn example cases into tests)

Example cases from earlier planning should land in `tests/evaluation/` (vitest), not in docs. Each case should assert on the deterministic and persisted layers only — never on free-text AI strings.

Recommended assertions per case:

- Rule id(s) fired (from `features/risk-rules/rules/*`).
- Primary source unit selected (`primarySourceUnits[0].unit.unitKey`).
- `requiredContextUnits` and `relatedUnits` unit keys, when relevant.
- `RiskFinding.severity`.
- `RiskFinding.escalationRequired`.
- `Claim.sourceStatus` (when claims are produced).
- Deterministic metadata tags from Section 5 (once Phase 1 implements them).

Seed cases for the suite:

1. **Clear purpose expansion** — "Customer registration data may be used for future marketing and partner offers." Expects rule `PC.PERSONAL_DATA_PURPOSE_CHANGE`, primary `PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION`, severity `RED`, `escalationRequired = true`.
2. **Notice at collection** — sensitive-data collection without notice/transparency wording. Expects primary `PDPL_ARTICLE_13_NOTICE_AT_COLLECTION`.
3. **Partner disclosure** — "We may share customer data with selected partners." Expects rule `PC.PARTNER_DATA_DISCLOSURE`, primary `PDPL_ARTICLE_15_DISCLOSURE`, severity `RED`, `escalationRequired = true`.

These cases protect the retrieval locking heuristics already in `citationRetrieval.ts` from regression.

Phase 0 records the plan; cases are wired up alongside Phase 1.

---

## 10. Recommended next implementation task

**Next task: expose existing hidden intelligence on the review detail page.**

This task adds zero new schema, zero new rules, zero new retrieval logic, zero new AI behaviour. It only renders fields that are already produced and persisted.

Scope (for the next task, not this one):

- Render `Recommendation.saferWording` under each AI recommendation, labelled "Suggested wording for reviewer consideration".
- Render `AIReviewOutputSchema.executiveSummary` at the top of the AI advisory section.
- Render `AIReviewOutputSchema.questionsForReviewer` as a "Reviewer questions" list.
- Render `AIReviewOutputSchema.boundaryNotice` as a footer line in the AI advisory section.
- Render `Claim.confidence` on AI claims (numeric or low/med/high band).
- Render `requiredContextUnits` and `relatedUnits` from the citation bundle as "Related source units to consider", grouped separately from the primary citation.
- Render `FindingSourceCitation.quote` / `relevanceNote` in the citation surface.

Out of scope for the next task:

- Adding deterministic metadata tags (Section 5).
- Adding rule-attributed risk dimensions (Section 6).
- Storage migration (Section 4).
- AI prompt or provider changes.
- Arabic support.

Phase 0 stops here. The exposure task is the next discrete deliverable.
