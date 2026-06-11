# PDPL Article Map

**Status:** Planning map from verified local English PDF. The first PDPL demo
seed has been added with exactly three source units: `PDPL_ARTICLE_1_DEFINITIONS`,
`PDPL_ARTICLE_5_CONSENT`, and `PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY`.
The full PDPL is not ingested. No source units are created by this document.

This map is non-authoritative. It does not provide legal advice, legal approval,
or compliance certification. It exists to help plan future PDPL source units for
retrieval/citation eligibility review.

---

## Document Verification Summary

Source files used:

- Local PDF: `source_documents/external/ksa/pdpl/Personal Data English V2-23April2023- Reviewed.pdf`
- Local verification note: `source_documents/external/ksa/pdpl/SOURCE_VERIFICATION.md`

Verification metadata from the local note:

| Field | Value |
|---|---|
| Document title | Personal Data Protection Law |
| Authority / publisher | Saudi Data & AI Authority (SDAIA) |
| Source URL | `https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf` |
| Local file name | `Personal Data English V2-23April2023- Reviewed.pdf` |
| Language | English |
| Version/date shown in filename | V2 — 23 April 2023 — Reviewed |
| Download date | 2026-06-11 |
| SHA-256 | `f832f3024543ddf3efdbabbae14d6b302d07fcde8e3e9bb2ef7abbeb84b0790c` |
| Verification status | verified for demo |
| Verified by | Khaled Al-kamel |
| Pilot approver / owner | pending |

Important caveat: Arabic governing text verification is **pending**. Before any
pilot or production use, confirm the official Arabic text, current version, and
owner approval.

---

## Detected Structure

Local extraction detected:

- 16 PDF pages.
- 43 article markers: Article 1 through Article 43.
- No reliable chapter or section headings in the extracted English text.

Planning implication: start with article-level source units, with Article 1
handled as definitions/global context. Split or combine only after a human
reviewer confirms official text boundaries.

Current seed implication: Article 1 is global definitions/context. Article 5
and Article 12 depend on Article 1. Pilot owner approval and Arabic governing
text verification remain pending.

---

## Article Map

Legend:

- **First seed?** marks likely candidates for the first small manual seed.
- **Do not cite alone** means the source unit likely needs dependency context
  before it is useful to a reviewer.
- Summaries are short planning notes, not official legal summaries.

| Article | Short non-authoritative summary | Likely source-unit type | Candidate risk categories | Candidate dependencies | First seed? | Citation notes |
|---|---|---|---|---|---|---|
| 1 | Definitions for core PDPL terms such as personal data, processing, disclosure, transfer, sensitive data, controller, processor, and data subject. | `DEFINITIONS` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `CONTEXT_FOR` most PDPL obligation units. | Seeded | Global context; accompanies seeded Article 5 and Article 12 citations. |
| 2 | Scope of PDPL application, including processing connected to individuals in Saudi Arabia and personal/family-use exclusion. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1. | No | Useful for applicability; should not be used as the only citation for a specific processing obligation. |
| 3 | Relationship to stronger rights or protections under other laws or international agreements. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1; may `RELATED_TO` sector laws. | No | Context-only for most MVP findings. |
| 4 | Data subject rights, including information, access, copy/readable format, correction/update, and destruction requests. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1; `CROSS_REFERENCES` Articles 9 and 18. | Yes | May need later split if rights are cited separately. |
| 5 | Consent requirement and withdrawal of consent for personal data processing or purpose change. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1; `CONTEXT_FOR` Articles 6, 7, 10, 15, 24, 26. | Seeded | Core consent source unit; demo retrieval uses Article 1 as required context. |
| 6 | Cases where processing may proceed without the Article 5 consent requirement. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Articles 1 and 5. | Yes | Do not cite alone without Article 5 context. |
| 7 | Consent cannot be made a condition of a service unless directly related to the processing. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `COMMERCIAL` | `DEPENDS_ON` Articles 1 and 5. | No | Do not cite alone without consent context. |
| 8 | Controller responsibility for selecting and monitoring processors. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1; `RELATED_TO` Article 19. | No | Good later candidate for processor/vendor findings. |
| 9 | Limits on data subject access rights and cases where access must be prevented. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 4; `CROSS_REFERENCES` Article 16. | No | Do not cite alone; it modifies Article 4 access rights. |
| 10 | Collection directly from data subject and processing for original collection purpose, with listed exceptions. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Articles 1 and 5; `RELATED_TO` Articles 11 and 13. | Yes | Core collection/purpose source unit. |
| 11 | Collection purpose, collection methods, minimum necessary data, and no-longer-needed data handling. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `MISLEADING_CLAIM` | `DEPENDS_ON` Article 1; `RELATED_TO` Articles 10 and 18. | No | Strong later candidate for minimization and purpose-limitation findings. |
| 12 | Privacy policy availability before collection and information it should include. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `MISLEADING_CLAIM` | `DEPENDS_ON` Article 1; `RELATED_TO` Articles 4 and 13. | Seeded | Core transparency/notice source unit; demo retrieval uses Article 1 as required context. |
| 13 | Information to provide when collecting personal data directly from the data subject. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `MISLEADING_CLAIM` | `DEPENDS_ON` Articles 1, 10, and 12. | No | Do not cite alone if the issue is general privacy-policy availability. |
| 14 | Accuracy, completeness, timeliness, and relevance verification before processing. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | `DEPENDS_ON` Articles 1 and 11. | No | Narrow data-quality citation. |
| 15 | Situations where personal data may be disclosed. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Articles 1 and 5; `CONTEXT_FOR` Article 16. | Yes | Core disclosure source unit. |
| 16 | Situations where disclosure is barred despite Article 15 cases. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `EXCEPTION_TO` Article 15; `DEPENDS_ON` Article 1. | No | Do not cite alone; it qualifies disclosure cases. |
| 17 | Notification/availability of corrections to entities that received transferred data. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | `DEPENDS_ON` Articles 1 and 4; `RELATED_TO` Article 18. | No | Later candidate for correction/update workflows. |
| 18 | Destruction or retention after data is no longer needed, including retention cases. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Articles 1 and 4; `RELATED_TO` Article 11. | No | Strong later candidate for retention/destruction findings. |
| 19 | Organizational, administrative, and technical measures to protect personal data, including transfer. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1; `RELATED_TO` Articles 8 and 29. | Yes | Core safeguards source unit. |
| 20 | Notifications to authority and data subject for breach, damage, or illegal access. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Articles 1 and 19. | No | Later candidate for breach-notice scenarios. |
| 21 | Controller response to data subject rights requests. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | `DEPENDS_ON` Article 4. | No | Do not cite alone without Article 4 rights context. |
| 22 | Impact assessment for processing related to products or services. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `PRIVACY_CONFIDENTIALITY` | `DEPENDS_ON` Article 1. | No | Later candidate for high-risk product/service processing. |
| 23 | Additional controls for health data processing. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1; may `RELATED_TO` sector health sources. | No | Do not cite alone without sensitive/health-data definitions. |
| 24 | Additional controls for credit data processing. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Articles 1 and 5; may `RELATED_TO` credit information law. | No | Do not cite alone for general disclosure; credit-data-specific. |
| 25 | Restrictions and consent mechanism for advertising or awareness materials through personal communication channels. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `COMMERCIAL`, `REGULATORY_COMPLIANCE` | `DEPENDS_ON` Articles 1 and 5; `RELATED_TO` Article 26. | No | Good later candidate for marketing-message review. |
| 26 | Marketing processing of personal data, excluding sensitive data, when collected directly and consent is given. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `COMMERCIAL`, `REGULATORY_COMPLIANCE` | `DEPENDS_ON` Articles 1, 5, and 25. | No | Do not cite alone without Article 5 consent context. |
| 27 | Research/statistical processing without consent in specified situations. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `PRIVACY_CONFIDENTIALITY` | `DEPENDS_ON` Articles 1 and 5. | No | Narrow exception-like unit; not first seed. |
| 28 | Restrictions on copying official documents where data subjects are identifiable. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | `DEPENDS_ON` Article 1. | No | Narrow use case. |
| 29 | Transfer or disclosure of personal data outside the Kingdom and related conditions. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL`, `COMMERCIAL` | `DEPENDS_ON` Articles 1, 15, and 19; may need Implementing Regulation context. | Yes | Core transfer/cross-border source unit; may require regulation context before pilot use. |
| 30 | Competent Authority oversight and cooperation duties, including data protection officer context. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1. | No | Mostly authority/oversight context. |
| 31 | Records of personal data processing activities and information to include. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `PRIVACY_CONFIDENTIALITY` | `DEPENDS_ON` Articles 1 and 18; `RELATED_TO` Article 29. | No | Later candidate for audit/recordkeeping claims. |
| 32 | Repealed article. | `ARTICLE` | `REGULATORY_COMPLIANCE` | None. | No | Do not cite as substantive obligation. |
| 33 | Requirements, licensing, accreditation, audits, and checks related to personal data protection activities. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 30. | No | Mostly ecosystem/authority licensing context. |
| 34 | Data subject complaint route to the Competent Authority. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Articles 1 and 30. | No | Narrow complaint-process source unit. |
| 35 | Penalty for certain sensitive-data disclosure/publishing violations. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL`, `PRIVACY_CONFIDENTIALITY` | `PENALTY_FOR` sensitive-data and disclosure units; `DEPENDS_ON` Article 1. | No | Do not cite alone; penalty context only. |
| 36 | General warning/fine process for violations not covered by Article 35. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `PENALTY_FOR` general obligation units; `DEPENDS_ON` Article 30. | No | Do not cite alone as a primary obligation. |
| 37 | Inspection/control powers for employees/workers appointed by the authority. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 30. | No | Enforcement-process context. |
| 38 | Confiscation/publication of penalty judgment or decision summary. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `PENALTY_FOR` Articles 35 and 36. | No | Do not cite alone; enforcement consequence. |
| 39 | Discipline of public-entity employees for violations. | `ARTICLE` | `REGULATORY_COMPLIANCE`, `LEGAL` | `PENALTY_FOR` public-entity obligations. | No | Public-sector disciplinary context. |
| 40 | Compensation claim for damage from violations. | `ARTICLE` | `LEGAL`, `REGULATORY_COMPLIANCE` | `PENALTY_FOR` relevant violation units. | No | Do not cite alone; remedy context. |
| 41 | Confidentiality duty for anyone processing personal data, including after relationship ends. | `ARTICLE` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE`, `LEGAL` | `DEPENDS_ON` Article 1; `RELATED_TO` Article 19. | No | Good later candidate for confidentiality findings. |
| 42 | Regulation issuance timeline and coordination authorities. | `ARTICLE` | `REGULATORY_COMPLIANCE` | `RELATED_TO` Implementing Regulation source. | No | Administrative context; not usually citation target. |
| 43 | Effective-date provision. | `ARTICLE` | `REGULATORY_COMPLIANCE` | None. | No | Administrative context; not usually citation target. |

---

## First Manual Seed Candidates

Current first seed: 3 source units.

1. Article 1 — definitions/global context.
2. Article 5 — consent requirement.
3. Article 12 — privacy policy / transparency.

Recommended next candidates remain:

1. Article 4 — data subject rights.
2. Article 6 — non-consent lawful-basis cases.
3. Article 10 — collection and purpose limitation.
4. Article 15 — disclosure cases.
5. Article 19 — safeguards.

Possible swap-in depending on pilot scenarios:

- Article 29 — transfer/disclosure outside the Kingdom, if cloud/SaaS proposals
  are a pilot focus.

Do not seed penalty articles first. They should be linked later as
`PENALTY_FOR` context once the relevant obligation source units are stable.

---

## Articles That Should Not Be Cited Alone

These articles likely need dependency context before retrieval/citation use:

- Article 6: cite with Article 5.
- Article 7: cite with Article 5.
- Article 9: cite with Article 4 and Article 16 where applicable.
- Article 16: cite with Article 15.
- Article 17: cite with Article 4 and relevant transfer/disclosure context.
- Article 21: cite with Article 4.
- Article 23: cite with Article 1 and any verified health-data context.
- Article 24: cite with Article 1, Article 5, and credit-data context.
- Article 26: cite with Articles 5 and 25.
- Article 29: may need Implementing Regulation context before pilot use.
- Articles 35-40: penalty/remedy context; do not use as primary obligation
  source units.
- Articles 42-43: administrative context; not usually citation targets.

---

## Open Verification Items

Before ingestion:

1. Confirm Arabic governing text and exact article numbering against the
   official Arabic source.
2. Confirm this English PDF is still the latest official English reference.
3. Confirm whether any article headings exist in the official source even
   though extraction did not expose reliable chapter/section headings.
4. Confirm pilot owner approval for retrieval/citation eligibility.
5. Confirm which first 5-8 source units align to actual pilot scenarios.
6. Write seed tests and retrieval tests before adding any further PDPL seed module.

Source approval remains retrieval/citation eligibility only. It is not legal
advice, legal approval, compliance certification, or permission to publish,
send, file, or submit reviewed content.
