# Source Profile: NCA Essential Cybersecurity Controls ECC 2-2024

**Status:** Verified English document metadata recorded for planning. No NCA
ECC source units have been created. No PDF upload, source workbench, retrieval
change, or seed data is introduced by this profile. Pilot approval remains
pending.

This profile defines how Trust Gate should treat the National Cybersecurity
Authority Essential Cybersecurity Controls ECC 2-2024 before any selective
manual ingestion. It is not legal advice, does not claim production readiness,
and does not replace legal, cybersecurity, or compliance review.

Read with:

- [`../SOURCE_INVENTORY.md`](../SOURCE_INVENTORY.md)
- [`../SOURCE_INGESTION_PRIORITY_MATRIX.md`](../SOURCE_INGESTION_PRIORITY_MATRIX.md)
- [`NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md`](NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md)

---

## 1. Source Identity

| Field | Value |
|---|---|
| **Primary document name** | Essential Cybersecurity Controls (ECC – 2: 2024) |
| **Issuing authority** | National Cybersecurity Authority |
| **Classification** | Public |
| **TLP** | White |
| **Jurisdiction / scope** | Saudi Arabia cybersecurity controls; applicable to KSA government agencies and their affiliated companies/entities, private sector entities owning, operating, or hosting Critical National Infrastructures, and recommended as best practice for other KSA entities |
| **sourceKey (planned)** | `ksa-nca-ecc-2-2024` |
| **publisher** | `National Cybersecurity Authority` |
| **language** | English |
| **binding language note** | Arabic version is binding for meaning/interpretation |
| **source URL** | `https://cdn.nca.gov.sa/api/files/public/upload/86e09090-44e4-481f-bc28-355673607654_ECC--2024-EN.pdf` |
| **SHA-256** | `146505199e5374d99302fc3d7e1fdc73b6e2f3292fefd535d5dd891294a81db1` |
| **local custody path** | `source_documents/external/ksa/nca-ecc/ECC--2024-EN.pdf` |
| **ingestion depth** | `SELECTIVE` |

---

## 2. Source Type and Authority Level

| Field | Value |
|---|---|
| **Source type** | `EXTERNAL_CONTROL_FRAMEWORK` |
| **Authority level** | `OFFICIAL_KSA_CONTROL_FRAMEWORK` |
| **Default legal weight** | `INTERPRETIVE` or `BINDING` only after scope verification; otherwise start as `CONTEXT_ONLY` in planning |
| **Citation style** | `CONTROL_REFERENCE` |
| **Dependency strategy** | `CONTROL_HIERARCHY_WITH_PARENT_CONTEXT` |

NCA ECC is a cybersecurity control framework. Trust Gate must not treat it as a
privacy law, legal advice, compliance certification, or a substitute for legal
or cybersecurity owner review.

---

## 3. Primary Trust Gate Use Cases

NCA ECC should support Trust Gate findings where reviewed text makes claims or
commitments about:

- Cybersecurity governance and ownership.
- Access control, identity access management, and privileged access.
- Data protection and information protection safeguards.
- Third-party, vendor, cloud, or external-party cybersecurity responsibilities.
- Incident management, breach response, or security-event handling.

Use NCA ECC to surface relevant cybersecurity controls for a human reviewer. Do
not use it to decide that reviewed content is lawful, compliant, approved for
external use, or safe to publish.

---

## 4. Relevant Risk Categories

| Category | Use |
|---|---|
| `REGULATORY_COMPLIANCE` | Claims about meeting cybersecurity controls, formal security obligations, audit readiness, or control maturity. |
| `PRIVACY_CONFIDENTIALITY` | Claims involving protection of customer data, confidential information, access controls, or third-party safeguards. |
| `COMMERCIAL` | Proposal commitments about security controls, uptime/security responsibilities, vendor obligations, or support response terms. |
| `LEGAL` | Language that suggests binding responsibility, certification, or regulatory compliance commitments. |

---

## 5. Relevant Review Modes

| Review mode | Relevance |
|---|---|
| `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` | Customer-facing proposals that describe cybersecurity controls, access, data protection, vendor obligations, or incident response. |
| `LEGAL_PRE_REVIEW` | Drafts that imply regulatory commitments, security warranties, certification, or formal control coverage. |
| `PUBLIC_CLAIMS_REVIEW` | Public claims about cybersecurity posture, certification, control coverage, or incident handling. |
| `AI_OUTPUT_SOURCE_REVIEW` | AI-generated summaries or claims about NCA ECC or cybersecurity obligations that require source grounding. |

---

## 6. Expected Document Structure

The verified English document facts indicate:

- 4 main domains.
- 28 subdomains.
- 108 main controls.
- 92 subcontrols.
- Control code structure uses main domain / subdomain / main control /
  sub-control.

Expected source-model elements:

| Element | Description | Suggested source-unit type |
|---|---|---|
| Main domain | Highest-level cybersecurity domain. | `CHAPTER` or `CONTROL` as parent context only. |
| Subdomain | Control grouping below a main domain. | `CONTROL` if independently citeable; otherwise parent context. |
| Main control | Discrete cybersecurity control statement. | `CONTROL` — preferred source unit boundary. |
| Subcontrol | More specific control under a main control. | `CONTROL` when independently citeable; otherwise dependency context for the parent control. |
| Implementation notes / examples | Explanatory or illustrative text, if present. | `EXAMPLE` or `CONTEXT_ONLY`; do not treat as binding control text. |
| Glossary / definitions | Defined terms used by controls. | `DEFINITIONS`; mark global context only if needed. |

Do not use fixed-size text splitting. Source units should follow control and
sub-control boundaries that preserve cybersecurity meaning.

---

## 7. Source-Unit Boundary Rules

1. **Default unit = one independently citeable control or sub-control.** If a
   control is meaningful on its own, create one `CONTROL` source unit.

2. **Parent control areas are context.** Domain or subdomain headings may become
   context source units only when a leaf control is unclear without them.

3. **Do not merge unrelated controls.** Controls covering different obligations
   such as access management, incident response, and third-party risk must stay
   separate.

4. **Do not split a single control by paragraph length.** Split only when the
   official document already separates sub-controls and each sub-control is
   independently citeable.

5. **Examples are not controls.** If the document contains examples or guidance
   notes, mark them as `EXAMPLE`, `ILLUSTRATIVE`, or `CONTEXT_ONLY` as
   appropriate.

6. **Scope notes are mandatory.** Each selected source unit should state whether
   the control appears aimed at government entities, critical national
   infrastructure, private-sector reference use, or another verified scope.

7. **Use source-unit terminology.** Refer to source units, source passages,
   citation units, or approved excerpts.

---

## 8. Dependency Rules

Every dependency must be explicit. Do not rely on document proximity.

| Scenario | Relation to create |
|---|---|
| Leaf control depends on domain or subdomain context | `DEPENDS_ON` from leaf control to parent context source unit |
| Definition clarifies a control term | `DEFINES` or `CONTEXT_FOR` from definition source unit to control source unit |
| Third-party control relates to data-protection control | `RELATED_TO` between the controls |
| Incident response control depends on detection/reporting control | `DEPENDS_ON` if the official structure supports it |
| NCA ECC control provides cybersecurity context for PDPL safeguards | `RELATED_TO` or `CONTEXT_FOR` only after both source graphs are stable |

Start with minimal dependencies. Add only those needed to preserve control
meaning in retrieval bundles.

---

## 9. Candidate First Source Units

NCA ECC is `SELECTIVE`, not full-document ingestion. The first pass should pick
only 3-5 controls tied to actual Trust Gate findings.

| Candidate unit key | Candidate area | Planned unit purpose | Expected unit type | Risk categories | Dependency expectation |
|---|---|---|---|---|
| `NCA_ECC_SCOPE_APPLICABILITY` | Scope and applicability | Ground whether ECC applies directly or is best-practice context for the reviewed organization. | `CONTROL` or `CROSS_LAW_CONTEXT` | `REGULATORY_COMPLIANCE`, `LEGAL` | Context for all selected ECC source units. |
| `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT` | Access control / identity access management | Ground findings about user access, privileged access, authentication, or access review commitments. | `CONTROL` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | May depend on scope/applicability context and parent domain/subdomain context. |
| `NCA_ECC_2_7_DATA_INFORMATION_PROTECTION` | Data protection / information protection | Ground claims about protecting customer data, confidential information, or sensitive business information. | `CONTROL` | `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | May relate to PDPL Article 19 safeguards later, if PDPL graph supports it. |
| `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT` | Incident management / breach response | Ground statements about security incidents, breach response, notification readiness, or incident handling. | `CONTROL` | `REGULATORY_COMPLIANCE`, `PRIVACY_CONFIDENTIALITY`, `LEGAL` | May depend on monitoring/detection or parent incident-management context. |
| `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY` | Third-party / external party cybersecurity | Ground proposal language about vendors, cloud providers, partners, or external-party security responsibilities. | `CONTROL` | `COMMERCIAL`, `PRIVACY_CONFIDENTIALITY`, `REGULATORY_COMPLIANCE` | May relate to access-control and data-protection controls. |

Do not seed these units until the official NCA source is acquired, verified, and
approved for retrieval/citation eligibility by the appropriate owner.

---

## 10. Acquisition and Verification Requirements

Before any NCA ECC source unit is created:

1. Confirm the official NCA ECC 2-2024 document from the recorded NCA source URL.
2. Record source URL, download date, document title, publisher, language,
   version/date, file hash, storage location, and approver/owner.
3. Verify whether Arabic, English, or both versions will be cited; Arabic is
   binding for meaning/interpretation.
4. Confirm the document's scope and applicability for the relevant organization
   type and sector.
5. Confirm reproduction rights and whether official text can be stored in the
   application.
6. Select only 3-5 source units for the first ingestion pass.
7. Define unit boundaries from official control/sub-control boundaries.
8. Record required parent-context or definition dependencies before seeding.
9. Write seed and retrieval tests before merging any seed module.
10. Confirm owner approval for retrieval/citation eligibility.

`approvalStatus = APPROVED` means retrieval/citation eligibility only. It does
not mean legal approval, cybersecurity certification, compliance certification,
or permission to publish, send, file, or submit reviewed content.

---

## 11. Do Not Ingest Yet

Do not:

- Ingest the full ECC document.
- Copy official text before owner approval and final source-unit boundaries are
  confirmed.
- Add PDF upload, source workbench, parsing, embeddings, vector search, or a real
  AI provider as part of NCA ECC work.
- Treat NCA ECC as a privacy law or as legal advice.
- Treat NCA ECC citations as compliance certification.
- Treat English text as binding over Arabic.
- Seed before the owner approval path is clear.
- Cite controls without scope notes where applicability may depend on entity
  type, sector, or criticality.
- Use unofficial reposts, summaries, vendor blogs, search snippets, or
  AI-generated summaries as source text.

---

*This profile governs future selective NCA ECC source-unit planning for Trust
Gate. It does not create source units, authorize production use, or certify that
any reviewed content satisfies NCA ECC.*
