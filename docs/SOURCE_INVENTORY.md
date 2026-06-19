# Trust Gate — Source Document Inventory

This document catalogs the source documents for the Trust Gate citation pipeline.
It is not legal advice. Sources listed here are used to surface policy/risk triggers and
escalation guidance for human reviewers — they are not used to produce automatic legal
conclusions. "Approved" means retrieval/citation eligibility only (see
[SOURCE_INGESTION_STRATEGY.md](SOURCE_INGESTION_STRATEGY.md)).

---

## Current live ingested corpus

Five documents are ingested, approved, embedded (BGE-small on-device vectors), and
**live for semantic retrieval** — **151 source units total**. This is the real corpus
shown on the `/sources` page (read live from the database), not a forward plan.

- **Personal Data Protection Law — PDPL (`sa-pdpl-full`)** — 42 source units, `BINDING`.
  Official English SDAIA PDF. Live for retrieval/citation.
- **PDPL Implementing Regulation (`sa-pdpl-ir-full`)** — 38 articles, `BINDING`. Companion
  to the PDPL; Article 28 (advertising/awareness consent) and Article 29 (direct marketing)
  are the key claim-review anchors. Live for retrieval/citation.
- **Saudi E-Commerce Law (`sa-ecommerce-law-full`)** — 26 articles, `BINDING`
  (Royal Decree M/126). Commercial-commitment and consumer-claim grounding. Live for
  retrieval/citation.
- **NCA Essential Cybersecurity Controls ECC-2:2024 (`sa-nca-ecc-full`)** — 28 source
  units, `BINDING`. Selective KSA cybersecurity-control coverage. Live for retrieval/citation.
- **Generative AI Guidelines for Public — SDAIA (`sa-genai-guidelines`)** — 17 source
  units, `INTERPRETIVE` (non-binding guidance). 3 context units (Definitions/Scope/Benefits),
  7 Principles (4.1–4.7), and 7 Risks (5.1–5.7). Live for retrieval/citation.

Approval and embedding control **retrieval/citation eligibility only** — not legal approval,
not compliance certification. Source text remains pending human verification, and the human
reviewer records the final internal decision.

A non-retrieval demo artifact also exists:

- **`[DEMO] Draft Internal Proposal & Commercial Commitments Policy`** — demo/draft source
  material only. It demonstrates internal-policy grounding for proposal and
  commercial-commitment findings in local/demo modes. It is not an approved real company
  policy, must not be presented as official policy, and is excluded from production citation
  retrieval by default based on source profile metadata.

---

## Live / active source corpus status

All five ingested sources are `ACTIVE_SELECTIVE` and **live for retrieval**. Treatment
matches the `/sources` page. "Selective" means a curated, approved-only corpus — not full
legal coverage.

| # | Source | sourceKey | Units | Status |
|---|---|---|---|---|
| 1 | Personal Data Protection Law (PDPL) | `sa-pdpl-full` | 42 | `ACTIVE_SELECTIVE` — approved, embedded, live for retrieval |
| 2 | PDPL Implementing Regulation | `sa-pdpl-ir-full` | 38 | `ACTIVE_SELECTIVE` — approved, embedded, live for retrieval |
| 3 | Saudi E-Commerce Law | `sa-ecommerce-law-full` | 26 | `ACTIVE_SELECTIVE` — approved, embedded, live for retrieval |
| 4 | Essential Cybersecurity Controls (ECC-2:2024) | `sa-nca-ecc-full` | 28 | `ACTIVE_SELECTIVE` — approved, embedded, live for retrieval |
| 5 | Generative AI Guidelines for Public (SDAIA) | `sa-genai-guidelines` | 17 | `ACTIVE_SELECTIVE` — approved, embedded, live for retrieval (interpretive) |

Active coverage is selective and source-backed. It is not full legal or compliance coverage.
Source approval means retrieval/citation eligibility only. Arabic governing text remains the
binding interpretation for the KSA sources; the English text is used for demo/internal
grounding. Pilot owner sign-off remains pending.

---

## Out-of-scope / future candidates (NOT ingested, NOT live)

These remain documented for forward planning only. **None is ingested, embedded, or eligible
for retrieval today.** They are kept clearly separated from the live corpus above and do not
affect the active status of the five ingested sources.

| Source | Treatment | State |
|---|---|---|
| MoC Trader's Guide / e-advertising / misleading-advertising reference | `REFERENCE_ONLY` | Source package ready; not implemented; citation_eligible=false; production_eligible=false; illustrative only, not binding law. |
| NIST AI RMF | `FUTURE_SELECTIVE` | Source package ready; not implemented; production_eligible=false; no seed data or retrieval behavior implemented. |
| OWASP LLM Top 10 | `FUTURE_SELECTIVE` | Source package ready; not implemented; production_eligible=false; no seed data or retrieval behavior implemented. |
| ISO/IEC 42001 | `EXCLUDED` | Licensed standard; not ingested unless access rights are obtained; no source units; citation_eligible=false; production_eligible=false. |

OWASP and NIST are non-binding international guidance. They do not prove KSA
legal or regulatory compliance, and they are not production eligible until
source custody/version verification and owner approval are complete. Source
approval means retrieval/citation eligibility only. Trust Gate does not provide
legal advice or compliance certification, and the human reviewer records the
final internal decision.

---

# Live ingested sources — detail

### 1. SDAIA — Personal Data Protection Law (PDPL)

| Field | Value |
|---|---|
| **Source name** | Saudi Data & AI Authority (SDAIA) — Personal Data Protection Law (PDPL) |
| **sourceKey** | `sa-pdpl-full` |
| **Source type** | `EXTERNAL_REGULATION` |
| **Authority level** | `OFFICIAL_KSA_REGULATION` |
| **Jurisdiction / scope** | Saudi Arabia; applies to personal data processing of natural persons |
| **Primary risk categories** | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Chapter-based with numbered articles; Arabic text governs; official English translation available |
| **Suggested source unit type** | `ARTICLE` (main body); `DEFINITIONS` (Chapter 1 terms); `CROSS_LAW_CONTEXT` (SDAIA implementing regulation references) |
| **Status** | `ACTIVE_SELECTIVE` — **live**. 42 source units ingested, approved, and embedded for semantic retrieval. |
| **Ingestion complexity** | Medium — bilingual; definitions section is a global-context unit; several articles depend on Article 1 definitions |
| **Approval needed before retrieval?** | Approved + embedded for demo/internal retrieval/citation eligibility; pilot owner approval and Arabic governing-text verification remain pending |
| **Notes / limitations** | Ingested from the official English SDAIA PDF (`V2 — amended by Royal Decree M/148`). Arabic governing text verification remains pending. Do not treat the English translation as the authoritative Arabic text or as legal advice. Coverage is selective/curated, not full legal coverage. |

---

### 2. SDAIA — PDPL Implementing Regulation

| Field | Value |
|---|---|
| **Source name** | Saudi Data & AI Authority (SDAIA) — Implementing Regulation of the Personal Data Protection Law |
| **sourceKey** | `sa-pdpl-ir-full` |
| **Source type** | `EXTERNAL_REGULATION` |
| **Authority level** | `OFFICIAL_KSA_AUTHORITY_MATERIAL` |
| **Jurisdiction / scope** | Saudi Arabia; supplements and clarifies the PDPL |
| **Primary risk categories** | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Article-based; companion to the PDPL (M/19, amended by M/148) |
| **Suggested source unit type** | `ARTICLE`; `CROSS_LAW_CONTEXT` for articles that define PDPL terms; `DEFINITIONS` for the regulation's own terms |
| **Status** | `ACTIVE_SELECTIVE` — **live**. All 38 articles ingested, approved, and embedded for semantic retrieval. |
| **Ingestion complexity** | High — cross-law dependency mapping to the parent PDPL is non-trivial; intra-Regulation edges captured |
| **Approval needed before retrieval?** | Approved + embedded for retrieval/citation eligibility; Arabic binding interpretation verification remains pending |
| **Notes / limitations** | Article 28 (advertising/awareness consent) and Article 29 (direct marketing) are the key claim-review anchors. References to "the Law" are kept in text; cross-document edges to PDPL articles are resolved separately. Arabic text governs. |

---

### 3. Saudi E-Commerce Law

| Field | Value |
|---|---|
| **Source name** | Saudi E-Commerce Law |
| **sourceKey** | `sa-ecommerce-law-full` |
| **Source type** | `EXTERNAL_REGULATION` |
| **Authority level** | `OFFICIAL_KSA_REGULATION` |
| **Jurisdiction / scope** | Saudi Arabia; e-commerce, consumer protection, advertising, and commercial commitments |
| **Primary risk categories** | `MISLEADING_CLAIM`, `COMMERCIAL`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Numbered articles; Article 1 = definitions (global context) |
| **Suggested source unit type** | `ARTICLE`; `DEFINITIONS` for Article 1 |
| **Status** | `ACTIVE_SELECTIVE` — **live**. 26 articles ingested, approved, and embedded for semantic retrieval. |
| **Ingestion complexity** | Low-medium — well-structured numbered articles; the misleading-advertising article (Art 11) and delivery/commitment articles are primary citation anchors |
| **Approval needed before retrieval?** | Approved + embedded for retrieval/citation eligibility |
| **Notes / limitations** | Published by the Bureau of Experts at the Council of Ministers (Royal Decree M/126, 10/07/2019). Selective/curated coverage; not full legal coverage. |

---

### 4. NCA — Essential Cybersecurity Controls (ECC-2:2024)

| Field | Value |
|---|---|
| **Source name** | National Cybersecurity Authority (NCA) — Essential Cybersecurity Controls ECC-2:2024 |
| **sourceKey** | `sa-nca-ecc-full` |
| **Source type** | `EXTERNAL_CONTROL_FRAMEWORK` |
| **Authority level** | `OFFICIAL_KSA_CONTROL_FRAMEWORK` |
| **Jurisdiction / scope** | Saudi Arabia; mandatory for government entities and critical national infrastructure; reference for private sector |
| **Primary risk categories** | `REGULATORY_COMPLIANCE`, `PRIVACY_CONFIDENTIALITY` |
| **Relevant review modes** | `LEGAL_PRE_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` |
| **Expected document structure** | Domain/control hierarchy (domains → subdomains → controls); each control is a discrete, citable requirement |
| **Suggested source unit type** | `CONTROL` for individual controls; `CHAPTER` for domain-level context; `DEFINITIONS` for the glossary |
| **Status** | `ACTIVE_SELECTIVE` — **live**. 28 source units ingested, approved, and embedded for semantic retrieval. |
| **Ingestion complexity** | Medium-high — the control hierarchy is two or three levels deep; parent-level context is needed to interpret leaf controls |
| **Approval needed before retrieval?** | Approved + embedded for demo/internal retrieval/citation eligibility; security/compliance owner approval remains pending |
| **Notes / limitations** | English version is available; Arabic version is binding for meaning/interpretation. Do not claim compliance certification. Coverage is selective/curated; do not ingest all 108 controls or claim full ECC coverage. |

---

### 5. SDAIA — Generative AI Guidelines for Public

| Field | Value |
|---|---|
| **Source name** | Saudi Data & AI Authority (SDAIA) — Generative AI Guidelines for Public |
| **sourceKey** | `sa-genai-guidelines` |
| **Source type** | `EXTERNAL_GUIDANCE` |
| **Authority level** | `OFFICIAL_KSA_AUTHORITY_MATERIAL` (guidance) |
| **Jurisdiction / scope** | Saudi Arabia; non-binding guidance for responsible generative-AI usage |
| **Primary risk categories** | `MISLEADING_CLAIM`, `AI_HALLUCINATION`, `REPUTATION_CULTURAL`, `PRIVACY_CONFIDENTIALITY` |
| **Relevant review modes** | `AI_OUTPUT_SOURCE_REVIEW`, `PUBLIC_CLAIMS_REVIEW` |
| **Expected document structure** | Context (Definitions / Scope / Benefits), Principles (4.1–4.7), and Risks (5.1–5.7) |
| **Suggested source unit type** | `SECTION` per principle/risk; `DEFINITIONS` / `CROSS_LAW_CONTEXT` for context units |
| **Status** | `ACTIVE_SELECTIVE` — **live**. 17 source units ingested, approved, and embedded for semantic retrieval. First `INTERPRETIVE` (non-binding) document in the corpus. |
| **Ingestion complexity** | Low — well-structured sections; the engine's legal-weight prior handles the mixed `BINDING`/`INTERPRETIVE` corpus |
| **Approval needed before retrieval?** | Approved + embedded for retrieval/citation eligibility |
| **Notes / limitations** | Doc `SDAIA-P115E, Version 1 (May 2025)`. Most relevant to AI-generated ad/announcement review: Principle 4.3 (transparency / disclose AI content), Risk 5.1 (deepfakes), Risk 5.3 (hallucination), Risk 5.6 (IP). This is interpretive guidance — it supports the reading of binding rules; it does not itself impose legal obligations. |

---

# Out-of-scope / future candidates — detail

The following sources are **not ingested and not live**. They are documented to preserve
forward-looking planning value only.

### 6. Ministry of Commerce — e-advertising / misleading consumer advertising enforcement example

| Field | Value |
|---|---|
| **Source name** | Saudi Ministry of Commerce — e-advertising / misleading consumer advertising enforcement example |
| **Source type** | `ENFORCEMENT_EXAMPLE` |
| **Authority level** | `ILLUSTRATIVE_ENFORCEMENT_EXAMPLE` |
| **Treatment** | `REFERENCE_ONLY` — not ingested; citation_eligible=false; production_eligible=false |
| **Jurisdiction / scope** | Saudi Arabia; consumer advertising |
| **Primary risk categories** | `MISLEADING_CLAIM`, `COMMERCIAL`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` |
| **Expected document structure** | Narrative enforcement summary; may include cited regulation, facts, finding, and outcome |
| **Suggested source unit type** | `EXAMPLE` — `legalWeight = ILLUSTRATIVE`; do not use `BINDING` or `INTERPRETIVE` |
| **Notes / limitations** | **This is an illustrative enforcement example, not primary law.** Citation surfaces must mark it as `ILLUSTRATIVE` and must not imply it is a binding regulation. Reviewers should treat it as context for pattern recognition only. Confirm public availability and reproduction rights before any future ingestion. |

---

### 7. NIST — AI Risk Management Framework (AI RMF 1.0)

| Field | Value |
|---|---|
| **Source name** | NIST — AI Risk Management Framework (AI RMF 1.0) |
| **Source type** | `INTERNATIONAL_FRAMEWORK` |
| **Authority level** | `INTERNATIONAL_GUIDANCE` |
| **Treatment** | `FUTURE_SELECTIVE` — source package ready; not implemented; production_eligible=false |
| **Jurisdiction / scope** | United States origin; internationally referenced voluntary guidance; not KSA regulation |
| **Primary risk categories** | `MISLEADING_CLAIM`, `AI_HALLUCINATION`, `REGULATORY_COMPLIANCE`, `REPUTATION_CULTURAL` |
| **Relevant review modes** | `AI_OUTPUT_SOURCE_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Part-based (Framing, Core, Profiles, Roadmap); Core has four functions (Govern, Map, Measure, Manage) each with categories and subcategories |
| **Suggested source unit type** | `SECTION` for Core functions/categories; `DEFINITIONS` for the glossary; `EXAMPLE` for worked examples |
| **Notes / limitations** | Source package exists at `docs/source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md`, but no NIST seed data or retrieval behavior is implemented. **This is voluntary international guidance, not KSA law or regulation.** It must not be cited as if it imposes legal obligations in Saudi Arabia. Confirm custody, version, and edition-specific terms before any source unit becomes production eligible. |

---

### 8. OWASP — Top 10 for Large Language Model Applications

| Field | Value |
|---|---|
| **Source name** | OWASP — Top 10 for Large Language Model Applications |
| **Source type** | `EXTERNAL_CONTROL_FRAMEWORK` |
| **Authority level** | `INTERNATIONAL_GUIDANCE` |
| **Treatment** | `FUTURE_SELECTIVE` — source package ready; not implemented; production_eligible=false |
| **Jurisdiction / scope** | International; voluntary security guidance for LLM application developers and reviewers |
| **Primary risk categories** | `AI_HALLUCINATION`, `MISLEADING_CLAIM`, `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `AI_OUTPUT_SOURCE_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Numbered list of 10 risk categories; each entry contains description, examples, prevention guidance, and references |
| **Suggested source unit type** | `SECTION` per risk entry; `CROSS_LAW_CONTEXT` for preamble/scope; `EXAMPLE` for illustrative examples within each entry |
| **Notes / limitations** | Source package exists at `docs/source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md`, but no OWASP seed data or retrieval behavior is implemented. OWASP is non-binding international security guidance, not law, and does not prove KSA legal/regulatory compliance. Confirm custody, version, edition, and license before any source unit becomes production eligible. |

---

### 9. ISO/IEC 42001:2023 — AI Management Systems

| Field | Value |
|---|---|
| **Source name** | ISO/IEC 42001:2023 — Information technology — Artificial intelligence — Management system |
| **Source type** | `INTERNATIONAL_STANDARD` |
| **Authority level** | `INTERNATIONAL_STANDARD_REFERENCE` |
| **Treatment** | `EXCLUDED` — licensed standard; not ingested unless access rights are obtained; no source units; citation_eligible=false; production_eligible=false |
| **Jurisdiction / scope** | International; voluntary standard; applies to organizations deploying or procuring AI systems |
| **Primary risk categories** | `REGULATORY_COMPLIANCE`, `MISLEADING_CLAIM`, `AI_HALLUCINATION`, `REPUTATION_CULTURAL` |
| **Relevant review modes** | `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` |
| **Expected document structure** | Clause-based (ISO high-level structure); clauses 4–10 contain normative requirements; annexes are informative |
| **Suggested source unit type** | `CLAUSE` for normative requirements; `SECTION` for informative annexes; `DEFINITIONS` for clause 3 terms |
| **Notes / limitations** | **Copyright notice: ISO/IEC 42001:2023 is copyrighted by ISO and IEC.** Copying or reproducing clause text in the application without a valid license may infringe copyright. Until proper rights are confirmed: (a) ingest reference metadata only (clause number, title, short scope note), (b) mark all units `legalWeight = CONTEXT_ONLY`, (c) citation surfaces must instruct reviewers to consult the official standard directly. Do not treat this standard as imposing legal obligations unless a contract or regulation explicitly requires compliance with it. |

---

## Ingestion order — done vs. future

The live corpus was built in this order to keep the dependency graph correct:

1. **PDPL** (`sa-pdpl-full`) — done (live).
2. **PDPL Implementing Regulation** (`sa-pdpl-ir-full`) — done (live); ingested as the PDPL
   companion so cross-law context resolves.
3. **Saudi E-Commerce Law** (`sa-ecommerce-law-full`) — done (live).
4. **NCA ECC-2:2024** (`sa-nca-ecc-full`) — done (live).
5. **Generative AI Guidelines for Public — SDAIA** (`sa-genai-guidelines`) — done (live);
   first interpretive document; addition measured by the retrieval eval harness.

Remaining **future candidates** (not started): OWASP Top 10 for LLM Applications,
NIST AI RMF, the Ministry of Commerce enforcement example, and ISO/IEC 42001
(reference metadata only, and only if licensing rights are confirmed).

---

## Do not ingest yet (applies to new sources beyond the live corpus)

Bulk PDF upload is **not ready**. The following conditions must be satisfied before
any new source document (beyond the live corpus above) can be ingested:

1. **Document profile authored and reviewed.** Every new `PolicySource` must have a
   complete `DocumentProfile` (all fields defined, including `dependencyStrategy`,
   `citationStyle`, and `governingTextNote`) before any source unit is created.
2. **Source-unit boundary rules decided.** The ingestion reviewer must decide unit
   boundaries for each document type before parsing begins — there is no automatic
   splitter. See `SOURCE_INGESTION_STRATEGY.md` rule 1 (no universal fixed-size splitting).
3. **Approval workflow confirmed.** The retrieval-eligibility approval step
   (`approvalStatus = APPROVED`) must be carried out per unit by the appropriate internal
   stakeholder. This is not automatic and is not the same as legal approval.
4. **Rights and licensing confirmed.** For international standards (ISO/IEC 42001) and any
   copyrighted material, confirm that a valid license is in place before the full text is
   ingested.
5. **Tests written and passing.** Each new source fixture must have a corresponding
   conformance test (unit count, unit keys, topic tags, legal weights, approval status,
   cross-org isolation) before the seed entry is merged.
6. **Retrieval bundle validated.** After ingestion, run representative queries (and the
   retrieval eval harness) for each primary risk category the source covers and verify that
   the returned bundle preserves the source's legal/compliance meaning.

---

## Terminology reminder

Refer to retrieved passages as **source units**, **source passages**, **citation units**,
or **approved excerpts**. Source units are deliberately structured to preserve legal
meaning, not split by token count.

---

*This document is a planning artifact, not legal advice. All cited sources are used to
surface risk triggers and escalation guidance for human reviewers. Retrieval and citation
eligibility decisions are operational, not legal determinations.*
