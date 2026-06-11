# PDPL Source Units Plan v1

**Status:** First demo seed completed. Exactly three PDPL source units have been
seeded from the locally verified official English SDAIA PDF:
`PDPL_ARTICLE_1_DEFINITIONS`, `PDPL_ARTICLE_5_CONSENT`, and
`PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY`. No PDF upload exists, the full
PDPL is not ingested, pilot owner approval remains pending, and Arabic governing
text verification remains pending.

This plan now records the first small manual PDPL source units that were added
for demo retrieval, plus candidates to add later after official-text verification
and internal retrieval-eligibility approval.
It is not legal advice and does not determine whether reviewed content complies
with the PDPL.

Read with:

- [`../SOURCE_INVENTORY.md`](../SOURCE_INVENTORY.md)
- [`PDPL_SOURCE_PROFILE.md`](PDPL_SOURCE_PROFILE.md)

---

## Ground Rules

- Use placeholders only for future units until official SDAIA-published text is verified.
- Arabic text governs. Any English reference text must carry that caveat.
- Each planned source unit must preserve legal meaning and citeability.
- Source approval means retrieval/citation eligibility only.
- PDPL citations surface relevant source units for human reviewers; they do
  not provide legal advice, legal approval, or compliance certification.
- Do not seed additional units until source text, version, boundaries,
  dependencies, and owner approval are confirmed.

## Seeded Source Units

| Seeded unit key | Unit purpose | Unit type | Risk categories | Review modes | Dependencies |
|---|---|---|---|---|---|
| `PDPL_ARTICLE_1_DEFINITIONS` | Provides global definitions/context for PDPL consent and transparency citations. | `DEFINITIONS` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | Global context for Article 5 and Article 12. |
| `PDPL_ARTICLE_5_CONSENT` | Grounds consent-related privacy findings. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` `PDPL_ARTICLE_1_DEFINITIONS`. |
| `PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY` | Grounds privacy notice and transparency findings. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `MISLEADING_CLAIM` | `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` `PDPL_ARTICLE_1_DEFINITIONS`. |

---

## Candidate Source Units

These are remaining candidates. They are not seeded yet.

| Priority | Planned unit key | Placeholder title | Unit purpose | Expected unit type | Risk categories | Review modes | Required dependencies |
|---|---|---|---|---|---|---|---|
| 1 | `PDPL_PERSONAL_DATA_DEFINITION` | Personal data definition | Ground findings that identify, disclose, collect, or reference personal data. Use this as the core definition unit when a finding depends on whether information is personal data. | `DEFINITIONS` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `CONTEXT_FOR` privacy, disclosure, consent, notice, rights, safeguards, and transfer units. |
| 2 | `PDPL_SENSITIVE_PERSONAL_DATA_DEFINITION` | Sensitive personal data definition | Ground heightened-risk findings involving health, biometric, genetic, financial, location, children, or other sensitive categories if the official text defines them separately. | `DEFINITIONS` or `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` or `CONTEXT_FOR` `PDPL_PERSONAL_DATA_DEFINITION`; `CONTEXT_FOR` sensitive-data obligations if separately ingested. |
| 3 | `PDPL_PROCESSING_DISCLOSURE_OBLIGATION` | Processing and disclosure obligation | Ground findings about collecting, processing, sharing, publishing, exposing, or disclosing personal data. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW` | `DEPENDS_ON` `PDPL_PERSONAL_DATA_DEFINITION`; may `DEPENDS_ON` `PDPL_LAWFUL_BASIS_REQUIREMENT` if the official article links disclosure to processing grounds. |
| 4 | `PDPL_LAWFUL_BASIS_REQUIREMENT` | Consent or lawful-basis requirement | Ground findings that claim personal data may be processed, retained, shared, or used without explaining a basis or consent path. Include consent here only if the official text treats it with lawful basis; otherwise create the separate consent unit below. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` `PDPL_PERSONAL_DATA_DEFINITION`; `CONTEXT_FOR` processing, disclosure, notice, and transfer units. |
| 5 | `PDPL_CONSENT_REQUIREMENT` | Consent requirement | Ground findings where customer-facing content mentions consent, opt-in, user permission, or processing based on consent. Create only if official text has a distinct consent article or independently citeable consent rule. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `LEGAL_PRE_REVIEW` | `DEPENDS_ON` `PDPL_PERSONAL_DATA_DEFINITION`; may `DEPENDS_ON` `PDPL_LAWFUL_BASIS_REQUIREMENT`. |
| 6 | `PDPL_PRIVACY_NOTICE_TRANSPARENCY` | Privacy notice and transparency requirement | Ground findings about privacy notices, public claims describing data practices, notice timing, purpose disclosure, or transparency to data subjects. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `MISLEADING_CLAIM` | `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` `PDPL_PERSONAL_DATA_DEFINITION`; may `DEPENDS_ON` `PDPL_LAWFUL_BASIS_REQUIREMENT`. |
| 7 | `PDPL_DATA_SUBJECT_RIGHTS` | Data subject rights | Ground findings about access, correction, deletion, objection, portability, or user rights. Split into smaller per-right units later if the official text separates the rights across multiple articles. | `ARTICLE` or `COMBINED_UNIT` with explicit justification | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PUBLIC_CLAIMS_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` `PDPL_PERSONAL_DATA_DEFINITION`; may `CROSS_REFERENCES` notice or controller-responsibility units. |
| 8 | `PDPL_CONTROLLER_RESPONSIBILITY_SAFEGUARDS` | Controller responsibility and safeguards | Ground findings involving controller duties, security safeguards, data handling responsibility, retention controls, or internal accountability. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `LEGAL_PRE_REVIEW`, `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` `PDPL_PERSONAL_DATA_DEFINITION`; may `CROSS_REFERENCES` sensitive-data or transfer units. |
| 9 | `PDPL_TRANSFER_DISCLOSURE_RULES` | Transfer and disclosure rules | Ground findings involving cross-border transfer, external sharing, cloud/SaaS processing, third-party disclosure, or disclosure outside the original context. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`, `LEGAL_PRE_REVIEW`, `PUBLIC_CLAIMS_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `DEPENDS_ON` `PDPL_PERSONAL_DATA_DEFINITION`; `DEPENDS_ON` or `CROSS_REFERENCES` `PDPL_PROCESSING_DISCLOSURE_OBLIGATION`; may need Implementing Regulation context later. |
| 10 | `PDPL_EXCEPTIONS_EXEMPTIONS` | Exceptions and exemptions | Ground findings where an exception may narrow or qualify a general PDPL obligation. Add only after the general obligation units it modifies are in place. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `LEGAL_PRE_REVIEW`, `AI_OUTPUT_SOURCE_REVIEW` | `EXCEPTION_TO` the relevant processing, disclosure, notice, rights, safeguards, or transfer units. |

---

## Placeholder Text Policy

When these units are eventually seeded, each planned unit should initially use a
clear placeholder until official text is copied from the verified source:

```text
(Placeholder only — official PDPL text must be verified and inserted by the ingestion reviewer.)
```

Do not copy legal text from unofficial summaries, law firm blogs, search-result
snippets, model output, or unverified translations.

---

## Dependency Ideas

Start with the smallest dependency graph that preserves meaning:

- `PDPL_PERSONAL_DATA_DEFINITION` should be global context for every unit that
  uses the concept of personal data.
- `PDPL_SENSITIVE_PERSONAL_DATA_DEFINITION` should provide context for any
  sensitive-data obligation once that obligation is ingested.
- `PDPL_PROCESSING_DISCLOSURE_OBLIGATION` should depend on the personal-data
  definition and may depend on the lawful-basis unit.
- `PDPL_LAWFUL_BASIS_REQUIREMENT` should provide context for processing,
  disclosure, consent, notice, and transfer units.
- `PDPL_CONSENT_REQUIREMENT` should depend on the lawful-basis unit if consent
  is treated as one lawful basis in the official text.
- `PDPL_PRIVACY_NOTICE_TRANSPARENCY` should depend on the personal-data
  definition and may cross-reference data-subject-rights units.
- `PDPL_DATA_SUBJECT_RIGHTS` may need to be split later if the official text
  separates rights into multiple articles.
- `PDPL_TRANSFER_DISCLOSURE_RULES` may need a later cross-document dependency
  to PDPL Implementing Regulation source units.
- `PDPL_EXCEPTIONS_EXEMPTIONS` must link with `EXCEPTION_TO` rather than being
  merged into the obligation it qualifies.

Do not infer dependencies automatically. The ingestion reviewer must author each
`SourceDependency` row explicitly after reading the official text.

---

## Retrieval Scenarios

Use these scenarios later to validate that retrieval returns the right source
bundle for each finding. These are not tests yet.

| Scenario | Example finding shape | Expected source units |
|---|---|---|
| Personal data exposure | Content references a customer identifier, phone number, email, or account data. | `PDPL_PERSONAL_DATA_DEFINITION`, `PDPL_PROCESSING_DISCLOSURE_OBLIGATION`, and relevant disclosure/safeguards units. |
| Sensitive data mention | Content references health, biometric, genetic, financial, children-related, or other sensitive data if covered by official text. | `PDPL_SENSITIVE_PERSONAL_DATA_DEFINITION`, personal-data definition, and any heightened-obligation unit. |
| Consent claim | Content says users have consented or that consent is not needed. | Seeded: `PDPL_ARTICLE_5_CONSENT` with `PDPL_ARTICLE_1_DEFINITIONS`; later lawful-basis unit if relevant. |
| Privacy notice claim | Public copy claims privacy notice coverage or transparent data use. | Seeded: `PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY` with `PDPL_ARTICLE_1_DEFINITIONS`; later lawful-basis unit if relevant. |
| Data subject rights claim | Content describes access, deletion, correction, objection, or portability. | `PDPL_DATA_SUBJECT_RIGHTS`, personal-data definition, notice unit if relevant. |
| Controller safeguards | Proposal describes safeguards, controller responsibility, retention, or accountability. | `PDPL_CONTROLLER_RESPONSIBILITY_SAFEGUARDS`, personal-data definition, sensitive-data unit if applicable. |
| External disclosure or transfer | Proposal mentions sharing with vendors, cloud providers, affiliates, or cross-border transfer. | `PDPL_TRANSFER_DISCLOSURE_RULES`, processing/disclosure obligation, personal-data definition, later Implementing Regulation context if needed. |
| AI-generated PDPL summary | AI output summarizes PDPL requirements without source grounding. | Relevant PDPL unit bundle by topic; never one whole document for the whole review. |

---

## Official-Text Verification Before Ingestion

Before any additional source unit is created:

1. Confirm the official SDAIA source URL and version date.
2. Confirm whether the Arabic text, English translation, or both will be stored.
3. Confirm exact article numbers and titles for each planned source unit.
4. Confirm whether personal data and sensitive personal data are in one
   definitions unit or separate independently citeable units.
5. Confirm whether lawful basis and consent are one source unit or separate
   source units.
6. Confirm whether data subject rights should be one source unit or split by
   right.
7. Confirm whether transfer and disclosure rules require Implementing Regulation
   context before retrieval eligibility.
8. Confirm internal owner approval for retrieval/citation eligibility.
9. Write seed tests before merging any new seed module.
10. Validate representative retrieval bundles before any pilot use.

---

## Not in This Plan

This plan does not add schema, migrations, PDF upload, source workbench, real AI
provider, or retrieval logic. Production retrieval allows the official PDPL demo
units, but the source remains verified for demo only until pilot owner approval
and Arabic governing text verification are complete.
