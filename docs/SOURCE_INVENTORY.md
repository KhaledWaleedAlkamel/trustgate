# Trust Gate — Source Document Inventory

This document catalogs the planned source documents for the Trust Gate citation pipeline.
It is not legal advice. Sources listed here are used to surface policy/risk triggers and
escalation guidance for human reviewers — they are not used to produce automatic legal
conclusions. "Approved" means retrieval/citation eligibility only (see
[SOURCE_INGESTION_STRATEGY.md](SOURCE_INGESTION_STRATEGY.md)).

---

## Source document table

## Current live / planned distinction

Current seeded source material:

- **Saudi E-Commerce Law (`sa-ecommerce-law`)** — seeded for citation-pipeline grounding; article text is still placeholder text pending ingestion review.
- **`[DEMO] Draft Internal Proposal & Commercial Commitments Policy`** — demo/draft source material only. It demonstrates internal-policy grounding for proposal and commercial-commitment findings in local/demo modes. It is not an approved real company policy, must not be presented as official policy, and is excluded from production citation retrieval by default based on source profile metadata.
- **SDAIA Personal Data Protection Law (`sa-pdpl`)** — verified-for-demo source units are live from the official English SDAIA PDF. PDPL is `ACTIVE_SELECTIVE` and partially implemented. Seeded units include Article 1 definition source units, Article 5 consent, Article 10 collection/purpose limitation, Article 12 privacy policy/transparency, Article 13 notice at collection, Article 15 disclosure, Article 19 safeguards, and Article 20 breach notification. Production retrieval allows these official PDPL source units.
- **NCA Essential Cybersecurity Controls ECC-2:2024 (`sa-nca-ecc-2024`)** — first selective demo/internal retrieval source units are live. NCA ECC is `ACTIVE_SELECTIVE` and partially implemented. Seeded units include scope/applicability, Control 2.2 identity and access management, Control 2.7 data/information protection, Control 2.13 incident/threat management, and Control 4.1 third-party cybersecurity.

Current planning artifacts:

- **PDPL source profile and article map** — [`source_profiles/PDPL_SOURCE_PROFILE.md`](source_profiles/PDPL_SOURCE_PROFILE.md), [`source_profiles/PDPL_SOURCE_UNITS_PLAN.md`](source_profiles/PDPL_SOURCE_UNITS_PLAN.md), and [`source_profiles/PDPL_ARTICLE_MAP.md`](source_profiles/PDPL_ARTICLE_MAP.md) track the verified-for-demo seed and remaining planned PDPL work.
- **NCA ECC profile and control map** — [`source_profiles/NCA_ECC_SOURCE_PROFILE.md`](source_profiles/NCA_ECC_SOURCE_PROFILE.md), [`source_profiles/NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md`](source_profiles/NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md), and [`source_profiles/NCA_ECC_CONTROL_MAP.md`](source_profiles/NCA_ECC_CONTROL_MAP.md) track selective KSA cybersecurity-control work.
- **NIST AI RMF source package** — [`source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md`](source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md) is ready as a future selective planning package. It is not implemented and is not production eligible.
- **OWASP LLM Top 10 source package** — [`source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md`](source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md) is ready as a future selective planning package. It is not implemented and is not production eligible.
- **This inventory** — catalogs planned sources and ingestion order. It does not mean the listed sources are already available for retrieval.

No PDF upload flow or source workbench exists.

## Seven-source status plan

| # | Source | Status | Current implementation state |
|---|---|---|---|
| 1 | PDPL | `ACTIVE_SELECTIVE` | Partially implemented; official English PDF verified for demo; Arabic governing text verification and pilot approval remain pending. |
| 2 | PDPL Implementing Regulation | `PENDING_DEPENDENCY` | Source package ready; not implemented; production_eligible=false; wait for a specific PDPL article dependency and exact location verification. |
| 3 | NCA ECC 2-2024 | `ACTIVE_SELECTIVE` | Partially implemented; first five selective source units seeded; Arabic binding interpretation and owner approval remain pending. |
| 4 | MoC Trader's Guide / e-advertising / misleading-advertising reference | `REFERENCE_ONLY` | Source package ready; not implemented; citation_eligible=false; production_eligible=false; illustrative only, not binding law. |
| 5 | NIST AI RMF | `FUTURE_SELECTIVE` | Source package ready; not implemented; production_eligible=false; no seed data or retrieval behavior implemented. |
| 6 | OWASP LLM Top 10 | `FUTURE_SELECTIVE` | Source package ready; not implemented; production_eligible=false; no seed data or retrieval behavior implemented. |
| 7 | ISO/IEC 42001 | `EXCLUDED` | Licensed standard; not ingested unless access rights are obtained; no source units; citation_eligible=false; production_eligible=false. |

OWASP and NIST are non-binding international guidance. They do not prove KSA
legal or regulatory compliance, and they are not production eligible until
source custody/version verification and owner approval are complete. Source
approval means retrieval/citation eligibility only. Trust Gate does not provide
legal advice or compliance certification, and the human reviewer records the
final internal decision.

---

### 1. SDAIA — Personal Data Protection Law (PDPL)

| Field | Value |
|---|---|
| **Source name** | Saudi Data & AI Authority (SDAIA) — Personal Data Protection Law (PDPL) |
| **Source type** | `EXTERNAL_REGULATION` |
| **Authority level** | `OFFICIAL_KSA_REGULATION` |
| **Jurisdiction / scope** | Saudi Arabia; applies to personal data processing of natural persons |
| **Primary risk categories** | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Chapter-based with numbered articles; Arabic text governs; official English translation available |
| **Suggested source unit type** | `ARTICLE` (main body); `DEFINITIONS` (Chapter 1 terms); `CROSS_LAW_CONTEXT` (SDAIA implementing regulation references) |
| **Ingestion priority** | 1 — highest; `ACTIVE_SELECTIVE`, partially implemented |
| **Ingestion complexity** | Medium — bilingual; definitions section is a global-context unit; several articles depend on Article 1 definitions |
| **Approval needed before retrieval?** | Seeded units are approved for demo retrieval/citation eligibility only; pilot owner approval remains pending |
| **Notes / limitations** | Verified for demo only from the official English SDAIA PDF. Seeded coverage includes Article 1 definitions, Article 5 consent, Article 10 collection/purpose limitation, Article 12 transparency, Article 13 notice at collection, Article 15 disclosure, Article 19 safeguards, and Article 20 breach notification. Arabic governing text verification remains pending. The full PDPL is not ingested. Do not treat the English translation as the authoritative Arabic text or as legal advice. |

---

### 2. SDAIA — PDPL Implementing Regulation

| Field | Value |
|---|---|
| **Source name** | Saudi Data & AI Authority (SDAIA) — PDPL Implementing Regulation |
| **Source type** | `EXTERNAL_REGULATION` |
| **Authority level** | `OFFICIAL_KSA_AUTHORITY_MATERIAL` |
| **Jurisdiction / scope** | Saudi Arabia; supplements and clarifies the PDPL |
| **Primary risk categories** | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Section-based; often maps chapter-by-chapter to the parent PDPL |
| **Suggested source unit type** | `SECTION`; `CROSS_LAW_CONTEXT` for sections that define PDPL terms; `DEFINITIONS` for the regulation's own terms |
| **Ingestion priority** | 2 |
| **Ingestion complexity** | High — every section should carry a `DEPENDS_ON` or `CONTEXT_FOR` link to the corresponding PDPL article; cross-law dependency mapping is non-trivial |
| **Approval needed before retrieval?** | Yes |
| **Notes / limitations** | Must be ingested after the PDPL so that cross-law `SourceDependency` rows can reference PDPL unit IDs. Arabic text governs. |

---

### 3. NCA — Essential Cybersecurity Controls (ECC-2:2024)

| Field | Value |
|---|---|
| **Source name** | National Cybersecurity Authority (NCA) — Essential Cybersecurity Controls ECC-2:2024 |
| **Source type** | `EXTERNAL_CONTROL_FRAMEWORK` |
| **Authority level** | `OFFICIAL_KSA_CONTROL_FRAMEWORK` |
| **Jurisdiction / scope** | Saudi Arabia; mandatory for government entities and critical national infrastructure; reference for private sector |
| **Primary risk categories** | `REGULATORY_COMPLIANCE`, `PRIVACY_CONFIDENTIALITY` |
| **Relevant review modes** | `LEGAL_PRE_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` |
| **Expected document structure** | Domain/control hierarchy (domains → subdomains → controls); each control is a discrete, citable requirement |
| **Suggested source unit type** | `CONTROL` for individual controls; `CHAPTER` for domain-level context; `DEFINITIONS` for the glossary |
| **Ingestion priority** | 3 |
| **Ingestion complexity** | Medium-high — the control hierarchy is two or three levels deep; parent-level context is needed to interpret leaf controls; `isGlobalContext` on domain headers may be appropriate |
| **Approval needed before retrieval?** | First five units are approved for demo/internal retrieval/citation eligibility only; security/compliance owner approval remains pending |
| **Notes / limitations** | NCA ECC is `ACTIVE_SELECTIVE`, partially implemented. Seeded units: `NCA_ECC_SCOPE_APPLICABILITY`, `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT`, `NCA_ECC_2_7_DATA_INFORMATION_PROTECTION`, `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT`, and `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY`. English version is available; Arabic version is binding for meaning/interpretation. Do not claim compliance certification. |

---

### 4. Ministry of Commerce — e-advertising / misleading consumer advertising enforcement example

| Field | Value |
|---|---|
| **Source name** | Saudi Ministry of Commerce — e-advertising / misleading consumer advertising enforcement example |
| **Source type** | `ENFORCEMENT_EXAMPLE` |
| **Authority level** | `ILLUSTRATIVE_ENFORCEMENT_EXAMPLE` |
| **Jurisdiction / scope** | Saudi Arabia; consumer advertising |
| **Primary risk categories** | `MISLEADING_CLAIM`, `COMMERCIAL`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` |
| **Expected document structure** | Narrative enforcement summary; may include cited regulation, facts, finding, and outcome |
| **Suggested source unit type** | `EXAMPLE` — `legalWeight = ILLUSTRATIVE`; do not use `BINDING` or `INTERPRETIVE` |
| **Ingestion priority** | 6 |
| **Ingestion complexity** | Low — narrative text, no complex dependency tree; limited to illustrative use only |
| **Approval needed before retrieval?** | Yes |
| **Notes / limitations** | **This is an illustrative enforcement example, not primary law.** Citation surfaces must mark it as `ILLUSTRATIVE` and must not imply it is a binding regulation. Reviewers should treat it as context for pattern recognition only, not as a compliance determination. Confirm the source document is publicly available and not subject to reproduction restrictions before ingesting the full text. |

---

### 5. NIST — AI Risk Management Framework (AI RMF 1.0)

| Field | Value |
|---|---|
| **Source name** | NIST — AI Risk Management Framework (AI RMF 1.0) |
| **Source type** | `INTERNATIONAL_FRAMEWORK` |
| **Authority level** | `INTERNATIONAL_GUIDANCE` |
| **Jurisdiction / scope** | United States origin; internationally referenced voluntary guidance; not KSA regulation |
| **Primary risk categories** | `MISLEADING_CLAIM`, `AI_HALLUCINATION`, `REGULATORY_COMPLIANCE`, `REPUTATION_CULTURAL` |
| **Relevant review modes** | `AI_OUTPUT_SOURCE_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Part-based (Framing, Core, Profiles, Roadmap); Core has four functions (Govern, Map, Measure, Manage) each with categories and subcategories |
| **Suggested source unit type** | `SECTION` for Core functions/categories; `DEFINITIONS` for the glossary; `EXAMPLE` for worked examples |
| **Ingestion priority** | 5 — `FUTURE_SELECTIVE`; source package ready |
| **Ingestion complexity** | Medium — the Core structure is well-defined but cross-references between functions are numerous; scope-limiting by relevant function (Map, Measure, Manage) may be more practical than ingesting the full framework |
| **Approval needed before retrieval?** | Yes; source custody/version verification and owner approval are pending |
| **Notes / limitations** | Source package exists at `docs/source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md`, but no NIST seed data or retrieval behavior is implemented. **This is voluntary international guidance, not KSA law or regulation.** It must not be cited as if it imposes legal obligations in Saudi Arabia or proves KSA legal/regulatory compliance. Confirm custody, version, and edition-specific terms before any source unit becomes production eligible. |

---

### 6. OWASP — Top 10 for Large Language Model Applications

| Field | Value |
|---|---|
| **Source name** | OWASP — Top 10 for Large Language Model Applications |
| **Source type** | `EXTERNAL_CONTROL_FRAMEWORK` |
| **Authority level** | `INTERNATIONAL_GUIDANCE` |
| **Jurisdiction / scope** | International; voluntary security guidance for LLM application developers and reviewers |
| **Primary risk categories** | `AI_HALLUCINATION`, `MISLEADING_CLAIM`, `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` |
| **Relevant review modes** | `AI_OUTPUT_SOURCE_REVIEW`, `LEGAL_PRE_REVIEW` |
| **Expected document structure** | Numbered list of 10 risk categories; each entry contains description, examples, prevention guidance, and references |
| **Suggested source unit type** | `SECTION` per risk entry; `CROSS_LAW_CONTEXT` for preamble/scope; `EXAMPLE` for illustrative examples within each entry |
| **Ingestion priority** | 4 — `FUTURE_SELECTIVE`; source package ready |
| **Ingestion complexity** | Low — well-structured, numbered entries, no complex dependency tree; the 10 entries can each be one source unit |
| **Approval needed before retrieval?** | Yes; source custody/version verification and owner approval are pending |
| **Notes / limitations** | Source package exists at `docs/source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md`, but no OWASP seed data or retrieval behavior is implemented. OWASP is non-binding international security guidance, not law, and does not prove KSA legal/regulatory compliance. Confirm custody, version, edition, and license before any source unit becomes production eligible. |

---

### 7. ISO/IEC 42001:2023 — AI Management Systems

| Field | Value |
|---|---|
| **Source name** | ISO/IEC 42001:2023 — Information technology — Artificial intelligence — Management system |
| **Source type** | `INTERNATIONAL_STANDARD` |
| **Authority level** | `INTERNATIONAL_STANDARD_REFERENCE` |
| **Jurisdiction / scope** | International; voluntary standard; applies to organizations deploying or procuring AI systems |
| **Primary risk categories** | `REGULATORY_COMPLIANCE`, `MISLEADING_CLAIM`, `AI_HALLUCINATION`, `REPUTATION_CULTURAL` |
| **Relevant review modes** | `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` |
| **Expected document structure** | Clause-based (ISO high-level structure); clauses 4–10 contain normative requirements; annexes are informative |
| **Suggested source unit type** | `CLAUSE` for normative requirements; `SECTION` for informative annexes; `DEFINITIONS` for clause 3 terms |
| **Ingestion priority** | 7 — reference metadata only unless proper rights are confirmed |
| **Ingestion complexity** | High — ISO standards are copyrighted; full text must not be copied without a valid license; only ingest reference metadata (clause numbers, titles, scope summaries) until proper rights are available |
| **Approval needed before retrieval?** | Yes — and rights/licensing confirmation required before ingesting clause text |
| **Notes / limitations** | **Copyright notice: ISO/IEC 42001:2023 is copyrighted by ISO and IEC.** Copying or reproducing clause text in the application without a valid license may infringe copyright. Until proper rights are confirmed: (a) ingest reference metadata only (clause number, title, short scope note), (b) mark all units `legalWeight = CONTEXT_ONLY`, (c) citation surfaces must instruct reviewers to consult the official standard directly. Do not treat this standard as imposing legal obligations unless a contract or regulation explicitly requires compliance with it. |

---

## Recommended ingestion order

Ingest sources in this order to build the dependency graph correctly and minimize
re-work as cross-law links are established:

1. **PDPL / SDAIA data protection materials** — highest relevance to privacy/confidentiality
   findings; foundational for all KSA data-related risk categories.
2. **PDPL Implementing Regulation** — depends on PDPL unit IDs for cross-law links; ingest
   immediately after the PDPL so dependency rows can reference live unit IDs.
3. **NCA ECC-2:2024** — cybersecurity controls for regulatory compliance findings; no
   dependency on the PDPL (independent ingestion path).
4. **OWASP Top 10 for LLM Applications** — low complexity, high relevance to
   `AI_OUTPUT_SOURCE_REVIEW` mode; quick win that immediately improves AI hallucination
   finding grounding.
5. **NIST AI RMF** — broader framework; useful for `AI_OUTPUT_SOURCE_REVIEW` and
   `REGULATORY_COMPLIANCE`; ingest after OWASP so reviewers can see the simpler risk
   list before the fuller framework.
6. **Ministry of Commerce enforcement example** — illustrative only; low complexity; ingest
   after binding-law sources so reviewers understand relative weight.
7. **ISO/IEC 42001 — reference metadata only** unless proper rights are confirmed and a
   valid license is in place; if rights are available, ingest clause text as a subsequent
   step after metadata ingestion is validated.
8. **Manager-approved internal company policy PDFs** — must wait for the internal owner
   to supply the policy text in writing; each PDF requires a named manager sign-off before
   it can be assigned `approvalStatus = APPROVED` on any source unit.

---

## Do not ingest yet

Bulk PDF upload is **not ready**. The following conditions must be satisfied before
any new source document (beyond what has been seeded manually) can be ingested:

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
5. **Tests written and passing.** Each new source file must have corresponding tests
   verifying structural properties (unit count, unit keys, topic tags, legal weights,
   approval status, cross-org isolation) before the seed function is merged.
6. **Retrieval bundle validated.** After ingestion, run representative queries for each
   primary risk category the source covers and verify that the returned bundle preserves
   the source's legal/compliance meaning.

Until these conditions are met, new source documents should be planned and profiled
(as this inventory documents), but not seeded or uploaded.

---

## Terminology reminder

Refer to retrieved passages as **source units**, **source passages**, **citation units**,
or **approved excerpts**. Source units are deliberately structured to preserve legal
meaning, not split by token count.

---

*This document is a planning artifact, not legal advice. All cited sources are used to
surface risk triggers and escalation guidance for human reviewers. Retrieval and citation
eligibility decisions are operational, not legal determinations.*
