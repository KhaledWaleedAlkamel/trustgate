# Source Profile: Saudi Personal Data Protection Law (PDPL)

**Status:** First verified-for-demo seed exists. Exactly three source units have
been seeded from the locally verified official English SDAIA PDF:
`PDPL_ARTICLE_1_DEFINITIONS`, `PDPL_ARTICLE_5_CONSENT`, and
`PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY`. No PDF upload exists, the full
PDPL is not ingested, pilot owner approval remains pending, and Arabic governing
text verification remains pending.

---

## 1. Source identity

| Field | Value |
|---|---|
| **Primary document name** | Personal Data Protection Law (نظام حماية البيانات الشخصية) |
| **Issuing authority** | Saudi Data & AI Authority (SDAIA) |
| **Publication basis** | Royal Decree No. M/19, 9 Dhul Qa'dah 1443H (9 June 2022) |
| **Implementing regulation** | PDPL Implementing Regulation — see separate profile [`PDPL_IMPLEMENTING_REGULATION_PROFILE.md`](PDPL_IMPLEMENTING_REGULATION_PROFILE.md) (to be created) |
| **Official language** | Arabic (governs); English translation published for reference only |
| **Governing-text note** | Arabic text is the authoritative governing version. The first demo seed uses the official English PDF and must carry the Arabic-governs caveat. |
| **sourceKey** | `sa-pdpl` |
| **publisher** | `Saudi Data & AI Authority (SDAIA)` |
| **jurisdiction** | `SA` |

---

## 2. Source type and authority level

| Field | Value |
|---|---|
| **Source type** | `EXTERNAL_REGULATION` |
| **Authority level** | `OFFICIAL_KSA_REGULATION` |
| **Legal weight** | `BINDING` — this is enacted Saudi law, not guidance or a framework |
| **Note on implementing regulation** | The PDPL Implementing Regulation carries authority level `OFFICIAL_KSA_AUTHORITY_MATERIAL` and `legalWeight = INTERPRETIVE` — it clarifies and supplements the PDPL but is subordinate to it |

---

## 3. Jurisdiction and scope

- **Geographic scope:** Saudi Arabia.
- **Subject-matter scope:** Collection, processing, disclosure, storage, and destruction of personal data of natural persons.
- **Organizational scope:** Applies to any entity that processes personal data of persons residing in Saudi Arabia, including entities operating outside the Kingdom where KSA residents' data is involved.
- **Applicability note for Trust Gate:** Findings in categories `PRIVACY_CONFIDENTIALITY` and `REGULATORY_COMPLIANCE` that involve personal data, data subject consent, privacy notices, disclosure, data retention, or security obligations may be grounded against approved PDPL source units where relevant. The PDPL does not govern every finding — do not attach PDPL citations to findings that have no privacy/personal-data dimension.

---

## 4. Primary risk categories

| Category | When applicable |
|---|---|
| `PRIVACY_CONFIDENTIALITY` | Any content that collects, discloses, shares, or references personal data of natural persons |
| `REGULATORY_COMPLIANCE` | Content that asserts compliance with data protection rules, makes privacy policy representations, or describes data processing obligations |
| `LEGAL` | Content that implies legal consequences, obligations, or rights related to personal data processing, or that makes statements about controller/processor duties |

---

## 5. Relevant review modes

| Review mode | Trigger |
|---|---|
| `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` | Proposal or customer-facing message that describes data handling, consent, privacy notices, or data subject rights |
| `PUBLIC_CLAIMS_REVIEW` | Public-facing claim about privacy practices, data protection compliance, or security safeguards |
| `LEGAL_PRE_REVIEW` | Content that states legal obligations, controller/processor duties, or data subject rights; any content that should be reviewed before external use |
| `AI_OUTPUT_SOURCE_REVIEW` | AI-generated content that describes, summarizes, or makes claims about PDPL requirements or data protection obligations — these must be grounded against the actual PDPL text |

---

## 6. Expected document structure

The PDPL is a chapter-and-article-based regulation. Ingest reviewers should expect the following structural elements:

| Element | Description | Suggested unit type |
|---|---|---|
| **Preliminary provisions / definitions** | Chapter 1 — defines "personal data", "sensitive personal data", "controller", "processor", "processing", "disclosure", "data subject", etc. | `DEFINITIONS` — mark as `isGlobalContext = true` |
| **General provisions / scope** | Chapter that defines the law's applicability and scope | `ARTICLE` or `SECTION`; if the scope article contains the full applicability rule, treat as a single `ARTICLE` unit |
| **Lawful processing / legal basis** | Articles establishing when processing is permitted (consent, contractual necessity, legal obligation, vital interests, legitimate interest, etc.) | `ARTICLE` — one unit per article |
| **Privacy notice / transparency** | Articles on what controllers must inform data subjects about | `ARTICLE` |
| **Data subject rights** | Articles covering rights of access, correction, erasure, portability, objection, etc. | `ARTICLE` — one unit per right, or one unit per article if rights are grouped in a single article |
| **Controller / processor obligations** | Articles on security safeguards, data minimization, retention limits, cross-border transfer rules | `ARTICLE` |
| **Sensitive personal data** | Separate article or chapter with heightened requirements for health, genetic, biometric, political, religious, or similar data | `ARTICLE` — must not be merged with general personal data articles |
| **Exceptions and exemptions** | Articles limiting certain obligations (public interest, national security, research, etc.) | `ARTICLE`; dependency: `EXCEPTION_TO` the general obligation it modifies |
| **Penalties and enforcement** | Chapter on fines, administrative penalties, criminal referral | `ARTICLE`; dependency: `PENALTY_FOR` the obligation it enforces |
| **Supervisory authority / complaints** | Articles describing SDAIA's role, complaint mechanisms, enforcement powers | `ARTICLE` |

---

## 7. Source-unit boundary rules

These rules override any general-purpose splitter and must be followed by the ingestion reviewer for every PDPL article:

1. **Default unit = one article.** Unless a specific exception below applies, each PDPL article is one source unit. Do not split an article into sub-article fragments unless a paragraph is independently citeable and meaningful without its siblings.

2. **Definitions are a single source unit.** The definitions chapter (or article) is ingested as one `DEFINITIONS` unit, not as individual definition entries. It is marked `isGlobalContext = true` so it appears alongside any PDPL article that references defined terms.

3. **Do not merge unrelated articles.** Articles covering different legal obligations (e.g., consent and erasure) must not be merged even if they are adjacent. Merged units obscure which rule a finding cites.

4. **Combined units require explicit justification.** Use `unitType = COMBINED_UNIT` only when two or more articles are misleading without each other (e.g., an article that modifies a prior article in the same clause group). Document the justification in `profileNotes` for that unit.

5. **Sensitive personal data must stay separate.** Any article imposing heightened requirements on sensitive categories of data must be its own unit. Do not merge it with general personal data obligations.

6. **Penalty articles are separate units.** Articles describing fines or sanctions must not be merged with the obligation they enforce. Link them with a `PENALTY_FOR` dependency instead.

7. **Exceptions are separate units.** Articles or paragraphs that carve out exceptions must be their own unit, linked with an `EXCEPTION_TO` dependency to the general rule they modify.

8. **Use source-unit terminology.** Every reference in code, comments, and UI copy must use "source unit", "source passage", "citation unit", or "approved excerpt."

---

## 8. Dependency rules

Every cross-article relationship must be expressed as an explicit `SourceDependency` row. Do not rely on positional proximity in the document to imply relationships.

| Scenario | Dependency relation to create |
|---|---|
| Definitions article → obligation article that uses those terms | `DEFINES` (from definitions unit to obligation unit) or `CONTEXT_FOR` |
| General processing article → exceptions article | `EXCEPTION_TO` (from exceptions unit to general rule unit) |
| Obligation article → penalty article for that obligation | `PENALTY_FOR` (from penalty unit to obligation unit) |
| Article that cross-references another PDPL article | `CROSS_REFERENCES` (from referencing unit to referenced unit) |
| Article whose meaning depends on another article | `DEPENDS_ON` (from the dependent unit to the unit it depends on) |
| Implementing Regulation section → PDPL article it clarifies | `CONTEXT_FOR` or `DEPENDS_ON` (in the separate Implementing Regulation profile) |

Dependency directionality note: `DEFINES` and `CONTEXT_FOR` flow from the context/definition unit outward. `EXCEPTION_TO` and `PENALTY_FOR` flow from the modifier unit to the rule it modifies. `DEPENDS_ON` flows from the dependent unit to its prerequisite.

---

## 9. Citation style

| Field | Value |
|---|---|
| **citationStyle** | `ARTICLE_AND_TITLE` |
| **Citation format** | `Article [N] — Personal Data Protection Law (PDPL) — SDAIA` |
| **Language note** | When citing an English-language source unit, the citation surface must append: *"Arabic text governs."* |
| **What a citation is not** | A citation does not constitute legal advice, legal approval, compliance certification, or a finding that the reviewed content is lawful. It surfaces a relevant legal provision for a human reviewer to assess. |

---

## 10. Approval rule

`approvalStatus = APPROVED` on a PDPL source unit means the unit is eligible for
retrieval and citation surfacing within Trust Gate. It means:

- The unit has been reviewed for retrieval eligibility by the appropriate internal stakeholder.
- The unit boundaries, legal weight, and dependency links have been confirmed as correct for citation purposes.

It does **not** mean:

- The cited content is legally compliant.
- The content referencing this unit has received legal sign-off.
- The app has assessed or certified compliance with the PDPL.
- Trust Gate provides legal advice.

Every citation surface must display a visible caveat consistent with these limits.

---

## 11. Planned `DocumentProfile` fields

The `PolicySource` profile used by the first demo seed follows this shape:

```ts
{
  sourceType: "EXTERNAL_REGULATION",
  structureType: "ARTICLE_BASED",
  defaultUnitType: "ARTICLE",
  hasChapters: true,
  hasDefinitions: true,
  hasExamples: false,
  dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
  citationStyle: "ARTICLE_AND_TITLE",
  governingTextNote:
    "Arabic text governs. English translation is for reference only and does not constitute the authoritative legal text.",
  profileNotes:
    "PDPL — enacted Saudi law (Royal Decree M/19, 1443H). legalWeight = BINDING. " +
    "Definitions chapter is isGlobalContext = true. " +
    "Sensitive personal data articles must be separate source units. " +
    "Penalty articles must be separate source units linked via PENALTY_FOR. " +
    "Implementing Regulation is a separate PolicySource (sa-pdpl-implementing-regulation). " +
    "Source approval = retrieval/citation eligibility only, not legal approval or compliance certification.",
}
```

---

## 12. Seeded and candidate source units

The first three units below have been manually seeded and approved for demo
retrieval/citation eligibility only. Do not auto-split or bulk-import the rest.
Future units must be authored individually after official-text verification,
dependency review, and owner approval.

### Seeded for demo

| Priority | Unit description | unitKey (planned) | unitType | legalWeight | isGlobalContext | Notes |
|---|---|---|---|---|---|---|
| 1 | Article 1 definitions | `PDPL_ARTICLE_1_DEFINITIONS` | `DEFINITIONS` | `BINDING` | `true` | Global context; Article 5 and Article 12 depend on this unit |
| 2 | Article 5 consent | `PDPL_ARTICLE_5_CONSENT` | `ARTICLE` | `BINDING` | `false` | Approved for demo retrieval/citation eligibility; `DEPENDS_ON` Article 1 |
| 3 | Article 12 privacy policy / transparency | `PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY` | `ARTICLE` | `BINDING` | `false` | Approved for demo retrieval/citation eligibility; `DEPENDS_ON` Article 1 |

### Remaining candidates

| Priority | Unit description | unitKey (planned) | unitType | legalWeight | isGlobalContext | Notes |
|---|---|---|---|---|---|---|
| 4 | Sensitive personal data — definition and heightened requirements | `PDPL_SENSITIVE_DATA` | `ARTICLE` | `BINDING` | `false` | Must stay separate from general personal data articles |
| 5 | Lawful basis / non-consent processing conditions | `PDPL_LAWFUL_BASIS` | `ARTICLE` | `BINDING` | `false` | Core obligation; dependency review against Article 1 and Article 5 required |
| 6 | Data subject rights (access, correction, erasure, portability) | `PDPL_DATA_SUBJECT_RIGHTS` | `ARTICLE` | `BINDING` | `false` | May need to be split into per-right units if the PDPL separates them across articles |
| 7 | Controller security obligations and data safeguards | `PDPL_CONTROLLER_SECURITY` | `ARTICLE` | `BINDING` | `false` | `DEPENDS_ON` → Article 1 definitions |
| 8 | Disclosure restrictions | `PDPL_DISCLOSURE_RESTRICTIONS` | `ARTICLE` | `BINDING` | `false` | Core for `PRIVACY_CONFIDENTIALITY` findings |
| 9 | Cross-border transfer requirements | `PDPL_CROSS_BORDER_TRANSFER` | `ARTICLE` | `BINDING` | `false` | Relevant for cloud/SaaS proposals |
| 10 | Exceptions / exemptions from obligations | `PDPL_EXCEPTIONS` | `ARTICLE` | `BINDING` | `false` | `EXCEPTION_TO` → each general obligation article it modifies |
| 11 | Penalty provisions | `PDPL_PENALTIES` | `ARTICLE` | `BINDING` | `false` | `PENALTY_FOR` → obligation articles; do not merge with obligations |

---

## 13. Remaining ingestion limits

Do not bulk-upload the PDPL PDF, add more source units, or treat the current
demo seed as pilot-approved until all of the following conditions are confirmed:

1. **Official text confirmed.** Use only the official SDAIA-published Arabic text (and, where used for reference, an official English translation). Do not use copies from unofficial third-party sites.
2. **Version confirmed.** The PDPL has been amended since initial publication. Confirm that the version being ingested is current and note the applicable version date in `profileNotes`.
3. **Citation style confirmed.** Agree on the article-number citation format with the internal owner before any source unit is created, so that all units use the same format from the start.
4. **Governing-text note agreed.** Every English-language source unit must carry the Arabic-governs caveat. Agree on the exact wording before ingestion begins.
5. **Internal owner approval confirmed.** The internal stakeholder responsible for data protection must approve each unit for retrieval eligibility before `approvalStatus` is set to `APPROVED`. This is not automatic.
6. **Tests written first.** Unit tests must be written before the seed function is merged. Tests must verify unit count, unitKey values, legalWeight, approvalStatus, isGlobalContext flags, and cross-org isolation.
7. **Retrieval bundle validated.** After ingestion, run representative queries for `PRIVACY_CONFIDENTIALITY` and `REGULATORY_COMPLIANCE` findings and confirm the returned bundle makes legal sense.
8. **No unofficial text.** Do not reproduce PDPL text from unofficial summaries, legal blogs, or commentary sites. Use the primary official source only.
9. **Verify requirements before pilot use.** Data protection requirements may change. Verify that the ingested version is still current before any pilot or production deployment.

---

*This profile is a planning artifact, not legal advice. It governs how the PDPL is
treated for retrieval and citation surfacing in Trust Gate. It does not constitute
a legal assessment, compliance determination, or legal opinion about the PDPL or any
content reviewed against it.*
