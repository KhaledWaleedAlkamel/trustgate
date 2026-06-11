# Source Ingestion Strategy

This document is the source ingestion constitution for LeenAI Trust Gate. It is referenced from `TRUST_GATE_SCOPE.md` and constrains every source document we ever ingest.

## Why this exists

Our source corpus is small (~15 documents) but structurally heterogeneous:

- Some documents have no chapters; some have chapters.
- Some are article-based; some are section-based.
- Some include worked examples; some include definitions; some include exceptions.
- Some articles only make sense alongside other articles.
- Some sections (definitions, scope, cross-law references) are global context for the whole document — or for a related document.

A one-size-fits-all chunker would silently destroy legal meaning. So we do **not** chunk.

## Hard rules

1. **No universal chunking.** We do not use a fixed token, sentence, paragraph, or character splitter. There is no global "chunk size" knob. If a contributor proposes one, this document is the rejection.
2. **Each document must have a document profile** before ingestion. Profile fields: `sourceType`, `structureType`, `defaultUnitType`, `hasChapters`, `hasDefinitions`, `hasExamples`, `dependencyStrategy`, `citationStyle`, `governingTextNote`, `profileNotes`. The profile lives on `PolicySource.profile`.
3. **SourceUnits must preserve legal/compliance meaning.** A SourceUnit is the smallest unit that can be cited *without misleading the reviewer*. It may be one article, one section, one clause, one definition block, one paragraph group, one combined article group, one cross-law context block, or one illustrative example block — whichever is true for that document.
4. **Dependencies must be explicit.** If Article X is only meaningful with Article Y, that link is a `SourceDependency` row, not a guess. Relation types include `DEFINES`, `DEPENDS_ON`, `EXCEPTION_TO`, `PENALTY_FOR`, `RELATED_TO`, `CONTEXT_FOR`, `CROSS_REFERENCES`.
5. **Definitions may be global context.** A unit marked `isGlobalContext = true` (typically `unitType = DEFINITIONS` or `CROSS_LAW_CONTEXT`) is attached automatically when any other unit it defines/depends-on is cited.
6. **Examples are illustrative, not binding.** Units with `unitType = EXAMPLE` carry `legalWeight = ILLUSTRATIVE`. Citation surface must visibly mark them so reviewers do not treat them as rules.
7. **Some articles may need to be combined when they only make sense together.** A `unitType = COMBINED_UNIT` represents an explicit, profile-approved combination of articles. We do not auto-merge.
8. **Retrieval must include required dependencies/context.** A retrieval result is not a single unit — it is the unit plus any unit linked by `DEFINES`, `DEPENDS_ON`, or `CONTEXT_FOR`. Reviewers should never see Article 5 (privacy) without Article 1 (definitions).
9. **Approval means retrieval/citation eligibility only.** `approvalStatus = APPROVED` permits a unit to appear in retrieval and citations. It is *not* legal approval, compliance certification, or sign-off on the underlying document. The same caveat applies to every cited excerpt.
10. **UI vocabulary.** Refer to retrieved excerpts as "source unit", "source passage", "citation unit", or "approved excerpt". Do not use the words "chunk" or "random chunk".

## Profile fields (PolicySource.profile)

| Field | Purpose |
|---|---|
| `sourceType` | LAW / REGULATION / STANDARD / INTERNAL_POLICY / GUIDANCE |
| `structureType` | ARTICLE_BASED / SECTION_BASED / CHAPTER_BASED / CLAUSE_BASED / MIXED |
| `defaultUnitType` | The unit type used when no profile override applies |
| `hasChapters` | Whether the document is grouped into chapters |
| `hasDefinitions` | Whether the document has a definitions block |
| `hasExamples` | Whether the document contains worked examples |
| `dependencyStrategy` | MANUAL_DEPENDENCY_MAP / INHERIT_FROM_PARENT / NONE |
| `citationStyle` | ARTICLE_AND_PAGE / SECTION_AND_PAGE / CHAPTER_AND_PAGE / CUSTOM |
| `governingTextNote` | E.g. "English translation is for guidance; Arabic text governs." |
| `profileNotes` | Free-form notes for the ingestion reviewer |

## Suggested unit types

`ARTICLE`, `SECTION`, `CHAPTER`, `CLAUSE`, `DEFINITIONS`, `EXAMPLE`, `EXCEPTION`, `CONTROL`, `PARAGRAPH_GROUP`, `COMBINED_UNIT`, `CROSS_LAW_CONTEXT`.

## Suggested legal weights

`BINDING`, `INTERPRETIVE`, `ILLUSTRATIVE`, `INTERNAL_POLICY`, `CONTEXT_ONLY`.

## Suggested dependency relations

`DEFINES`, `DEPENDS_ON`, `EXCEPTION_TO`, `PENALTY_FOR`, `RELATED_TO`, `CONTEXT_FOR`, `CROSS_REFERENCES`.

## What is explicitly NOT in scope here

- Automatic chunking, embeddings, or vector search.
- Dynamic PDF parsing during retrieval.
- Treating "approved" as equivalent to legal advice or compliance certification.
- Cross-document automatic dependency inference.

## Prioritization

Not every source document deserves the same ingestion depth. Use
[`SOURCE_INGESTION_PRIORITY_MATRIX.md`](SOURCE_INGESTION_PRIORITY_MATRIX.md) to
classify sources as `DEEP`, `SELECTIVE`, `REFERENCE_ONLY`, or `DEFERRED` before
writing any seed data. Current strategy: PDPL remains the only `DEEP` source and
must still expand slowly; NCA ECC is `SELECTIVE` for KSA compliance-oriented
cybersecurity controls and should not be fully ingested. After the first NCA ECC
selective source units, return to PDPL MVP completion before expanding more NCA
controls; keep NCA incident management deferred until explicitly selected.
After PDPL Article 19 safeguards, continue with Article 10 collection/purpose
limitation, then Article 13 notice details, then Article 25/26 marketing
communications/marketing consent. Do not start Article 29 yet.

## How a new document is ingested

1. Read the document end-to-end.
2. Author its profile (`PolicySource.profile`).
3. Decide unit boundaries — defaulting to the profile's `defaultUnitType`, but splitting or combining where meaning requires it.
4. Mark definitions/cross-law sections as `isGlobalContext`.
5. Mark examples as `unitType = EXAMPLE`, `legalWeight = ILLUSTRATIVE`.
6. Author explicit `SourceDependency` rows for every cross-unit relationship.
7. Submit each unit for retrieval-eligibility approval (`approvalStatus = APPROVED`).
8. Retrieval testing: run representative queries and verify the returned bundle still preserves legal meaning.
