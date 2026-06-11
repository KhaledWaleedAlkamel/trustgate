# Source Ingestion Priority Matrix

This document prevents Trust Gate from spending the same amount of ingestion
effort on every source document. It classifies planned sources by MVP value,
recommended ingestion depth, rights/approval needs, and next action.

This is a planning artifact, not legal advice, production readiness, or a source
approval decision. Source approval means retrieval/citation eligibility only.
Demo or draft sources must not be used as production authority.

Read with:

- [`SOURCE_INVENTORY.md`](SOURCE_INVENTORY.md)
- [`SOURCE_INGESTION_STRATEGY.md`](SOURCE_INGESTION_STRATEGY.md)
- [`source_profiles/PDPL_SOURCE_PROFILE.md`](source_profiles/PDPL_SOURCE_PROFILE.md)
- [`source_profiles/PDPL_SOURCE_UNITS_PLAN.md`](source_profiles/PDPL_SOURCE_UNITS_PLAN.md)
- [`source_profiles/PDPL_ARTICLE_MAP.md`](source_profiles/PDPL_ARTICLE_MAP.md)
- [`source_profiles/PDPL_SOURCE_ACQUISITION_CHECKLIST.md`](source_profiles/PDPL_SOURCE_ACQUISITION_CHECKLIST.md)

---

## Depth Definitions

| Depth | Meaning | Required work |
|---|---|---|
| `DEEP` | The source is central to Trust Gate's MVP citation value and should be modeled carefully over time. | Source profile, article/control map, verified source units, explicit dependencies, retrieval tests, and owner approval for retrieval/citation eligibility. |
| `SELECTIVE` | The source is useful, but only a few high-value provisions should be ingested first. | 3-5 source units, minimal profile, focused dependency mapping, and targeted retrieval tests. No full document map unless a later source unit needs it. |
| `REFERENCE_ONLY` | The source is useful for metadata, context, or reviewer orientation, but should not be primary citation text yet. | Source metadata, scope notes, rights notes, and optional context-only source units. Do not copy full text unless rights and approval are clear. |
| `DEFERRED` | The source should not be ingested yet. | Wait for official text, owner approval, rights clearance, or a concrete product need. |

---

## Matrix

| Source | Source type | Authority level | Depth | MVP value | Trust Gate use case | First candidate source units | Dependencies expected? | Rights/licensing review? | Manager/legal owner approval? | Suggested next action | Do not do yet |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SDAIA PDPL / Data Protection materials | `EXTERNAL_REGULATION` | `OFFICIAL_KSA_REGULATION` | `DEEP` | Highest for privacy/confidentiality and KSA data-protection review. | Ground findings about personal data, consent, transparency, disclosure, transfer, safeguards, and data-subject rights. | Article 1 definitions; Article 5 consent; Article 12 privacy policy/transparency; Article 15 disclosure; next candidates: Article 4 rights, Article 6 non-consent cases, Article 10 collection/purpose, Article 19 safeguards, Article 29 transfer. | Yes. Definitions, exceptions, penalties, disclosure limits, transfer rules, and future Implementing Regulation context need explicit `SourceDependency` rows. | Yes. Official source verification is required; Arabic governing text verification remains a blocker for pilot use. | Yes. Pilot owner/legal-data owner approval is required before pilot reliance. | Continue slowly from current verified-for-demo seed. Add only the next highest-value PDPL source unit with tests and dependency review. | Do not bulk-ingest the full PDPL. Do not treat English reference text as authoritative Arabic text. Do not present demo verification as pilot approval. |
| SDAIA PDPL Implementing Regulation | `EXTERNAL_REGULATION` | `OFFICIAL_KSA_AUTHORITY_MATERIAL` | `SELECTIVE` | High, but only when a PDPL article needs implementation detail. | Provide context for specific PDPL obligations, especially transfer, disclosure, consent exceptions, notification, and safeguards. | Regulation sections tied to PDPL Article 29 transfer; Article 15 disclosure procedures; Article 20 breach notification; Article 19 safeguards; any definitions that clarify controller/processor duties. | Yes. Most source units should `DEPENDS_ON` or provide `CONTEXT_FOR` specific PDPL article source units. | Yes. Use only official SDAIA or National Data Governance Platform sources. | Yes. Needs data-protection owner approval per source unit. | Wait until a current PDPL source unit requires implementation detail, then ingest only the relevant regulation section. | Do not map the full regulation before the PDPL unit graph is stable. Do not cite regulation text without the parent PDPL article where needed. |
| NCA Essential Cybersecurity Controls ECC 2-2024 | `EXTERNAL_CONTROL_FRAMEWORK` | `OFFICIAL_KSA_CONTROL_FRAMEWORK` | `SELECTIVE` | High for cybersecurity and regulatory-compliance language, but too broad for full MVP ingestion. | Ground proposal or legal-pre-review findings about cybersecurity controls, data safeguards, access control, incident management, and governance commitments. | Access control requirement; data protection/security control; incident response/reporting control; third-party/cloud security control; governance/accountability control. | Yes. Control hierarchy matters; leaf controls may need parent domain/subdomain context. | Yes. Verify official NCA edition, language, and reproduction terms. | Yes. Security/compliance owner should approve retrieval eligibility. | Author a small ECC profile and choose 3-5 controls that match actual Trust Gate review scenarios. | Do not ingest the whole ECC catalog. Do not imply every control applies to every private-sector proposal. |
| Saudi Ministry of Commerce misleading advertising enforcement example | `ENFORCEMENT_EXAMPLE` | `ILLUSTRATIVE_ENFORCEMENT_EXAMPLE` | `REFERENCE_ONLY` | Medium-low. Useful for pattern recognition, not binding authority. | Help reviewers recognize misleading advertising patterns and consumer-claim risk. | One enforcement-example metadata unit; facts summary; cited-law reference; outcome/remedy summary if publicly available and rights-cleared. | Light. May `RELATED_TO` E-Commerce Law advertising/source units. | Yes. Confirm public availability and reproduction rights. | Yes, but approval should mark illustrative use only. | Capture metadata and a short non-authoritative summary first. | Do not treat as binding law. Do not use it as the primary citation for a legal obligation. Do not overfit rules to one case. |
| NIST AI Risk Management Framework | `INTERNATIONAL_FRAMEWORK` | `INTERNATIONAL_GUIDANCE` | `SELECTIVE` or `REFERENCE_ONLY` | Medium. Useful governance vocabulary for AI review, less direct for KSA obligations. | Support AI-output review findings about risk identification, measurement, governance, documentation, and human oversight. | Govern function overview; Map function risk identification; Measure function evaluation; Manage function mitigation; glossary terms if needed. | Moderate. NIST functions relate to each other, but MVP can start with independent guidance units. | Yes, though NIST publications are generally public; confirm edition-specific terms. | Product/security owner approval recommended. | Keep as `REFERENCE_ONLY` until a concrete AI governance finding needs it; then ingest 3-5 `SELECTIVE` units. | Do not cite NIST as KSA law. Do not use it to claim compliance certification. |
| OWASP Top 10 for Large Language Model Applications | `EXTERNAL_CONTROL_FRAMEWORK` | `INTERNATIONAL_GUIDANCE` | `SELECTIVE` | High for Trust Gate's own AI/security layer and future real-provider readiness. | Ground findings about hallucination, prompt injection, insecure output handling, sensitive information disclosure, and supply-chain style AI risks. | Prompt injection; sensitive information disclosure; insecure output handling; excessive agency; misinformation / overreliance if present in the selected edition. | Light to moderate. Some entries may reference shared mitigations, but each risk entry can usually stand alone. | Yes. Confirm edition and license before copying text. | Security/product owner approval recommended. | Recommended next source after current PDPL work: selectively ingest 3-5 OWASP LLM Top 10 source units with retrieval tests. | Do not ingest all editions or mix versions. Do not treat OWASP guidance as law or as an approved AI-provider policy. |
| ISO/IEC 42001:2023 AI management systems | `INTERNATIONAL_STANDARD` | `INTERNATIONAL_STANDARD_REFERENCE` | `REFERENCE_ONLY` | Medium for enterprise AI governance language, but rights risk is high. | Provide reference metadata for AI management-system concepts when reviewers need to know a standard may be relevant. | Clause metadata only: scope; terms/definitions reference; planning/risk clause reference; operational control reference; performance evaluation reference. | Possible, but defer detailed dependency mapping until rights are cleared. | Yes, mandatory. ISO/IEC standards are copyrighted and full text must not be copied without a valid license. | Yes. Legal/standards owner approval required before any text ingestion. | Record metadata only and instruct reviewers to consult the official licensed standard. | Do not copy clause text. Do not imply ISO certification or legal obligation unless a contract or regulation explicitly requires it. |
| Future manager-approved internal company policy PDFs | `INTERNAL_POLICY` | `MANAGER_APPROVED_INTERNAL_POLICY` after approval | `DEFERRED` | Potentially high for commercial commitments and internal governance, but currently unsafe without official owner-approved text. | Ground proposal, authority-to-commit, escalation, external authorization, data-handling, and support-commitment findings. | Delivery promises; support commitments; liability/responsibility language; external authorization; escalation requirements. | Yes. Internal policy sections may depend on approval matrix, delegation rules, and escalation pathways. | Usually internal rights are manageable, but document ownership and confidentiality must be confirmed. | Yes, mandatory. Named manager/source owner approval is required before retrieval eligibility. | Wait for written manager-approved policy text and owner sign-off; then seed only 3-5 high-value units. | Do not use demo/draft internal policy as production authority. Do not ingest unofficial drafts, Slack messages, or unapproved PDFs. |

---

## Recommended Next Source After Current PDPL Work

Recommended next source: **OWASP Top 10 for Large Language Model Applications**
with `SELECTIVE` ingestion.

Why:

- It supports Trust Gate's own AI/security review layer before any real AI
  provider is integrated.
- It is well structured, so 3-5 source units can be added without a full source
  workbench.
- It improves `AI_OUTPUT_SOURCE_REVIEW` and AI hallucination/security findings
  without claiming legal authority.
- It helps define safer boundaries before policy work around real AI providers.

Suggested first OWASP source units:

1. Prompt injection.
2. Sensitive information disclosure.
3. Insecure output handling.
4. Excessive agency.
5. Misinformation / overreliance, if present in the selected edition.

Alternative priority: if the manager wants KSA compliance coverage before
AI/security guidance, ingest **NCA ECC 2-2024** selectively before OWASP. Keep it
to 3-5 controls tied to actual Trust Gate findings.

---

## Cross-Source Guardrails

- Use "source unit," not "chunk."
- Do not claim legal advice, legal approval, production readiness, or compliance
  certification.
- Do not treat international guidance as KSA law.
- Do not treat enforcement examples as binding rules.
- Do not use demo/draft sources as production authority.
- Do not add upload, PDF parsing, source workbench, embeddings, vector search,
  or real AI provider work as part of source prioritization.
- Retrieval should choose the best citation bundle per finding, not one whole
  document for a whole review.
- Dependencies should be explicit in `SourceDependency` rows when source meaning
  depends on definitions, parent controls, exceptions, penalties, or
  cross-document context.

---

## Unresolved Decisions

- Whether PDPL can move from verified-for-demo to verified-for-pilot after
  Arabic governing text verification and owner approval.
- Which 3-5 OWASP edition-specific source units should be selected first.
- Whether KSA compliance coverage should prioritize NCA ECC before OWASP.
- Who owns approval for internal company policy source units.
- Whether ISO/IEC 42001 text rights will ever be available, or whether it stays
  metadata-only.
