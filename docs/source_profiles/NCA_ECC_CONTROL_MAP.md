# NCA ECC Control Map v1

**Status:** Planning map only. No NCA ECC source units are created by this
document. Do not copy long official control text into this map.

This map identifies which parts of the National Cybersecurity Authority
Essential Cybersecurity Controls ECC 2-2024 should become Trust Gate source
units later, after verification and owner approval.

Read with:

- [`NCA_ECC_SOURCE_PROFILE.md`](NCA_ECC_SOURCE_PROFILE.md)
- [`NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md`](NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md)
- [`../SOURCE_INGESTION_PRIORITY_MATRIX.md`](../SOURCE_INGESTION_PRIORITY_MATRIX.md)

---

## 1. Purpose of This Control Map

NCA ECC is a `SELECTIVE` source for Trust Gate. The goal is not to ingest the
full control framework. The goal is to identify 3-5 high-value source units that
can later ground cybersecurity, access-control, data-protection, third-party,
and incident-management findings.

This map is not legal advice, cybersecurity certification, compliance
certification, or production readiness. Source approval means retrieval/citation
eligibility only.

---

## 2. Document Structure Summary

Verified document facts:

| Field | Value |
|---|---|
| **Title** | Essential Cybersecurity Controls (ECC – 2: 2024) |
| **Publisher** | National Cybersecurity Authority |
| **Classification** | Public |
| **TLP** | White |
| **Language** | English version available |
| **Binding language note** | Arabic version is binding for meaning/interpretation |
| **Main domains** | 4 |
| **Subdomains** | 28 |
| **Main controls** | 108 |
| **Subcontrols** | 92 |
| **Control code structure** | Main domain / subdomain / main control / sub-control |

Scope recorded for planning:

- Applicable to KSA government agencies and their affiliated companies/entities.
- Applicable to private sector entities owning, operating, or hosting Critical
  National Infrastructures.
- Other KSA entities are encouraged to leverage the controls as best practice.

---

## 3. Source-Unit Boundary Rules

1. **Default unit = one control or sub-control.** Use the official control or
   sub-control boundary when it is independently citeable.
2. **Scope can be its own source unit.** Applicability language should be
   available as context before any control is cited.
3. **Parent context is optional.** Main domain or subdomain context should be
   added only when a selected control is unclear without it.
4. **Do not split by length.** Never split controls by fixed-size text or token
   count.
5. **Do not merge unrelated controls.** Identity access, data protection,
   incident management, and third-party cybersecurity should remain separate.
6. **Keep official text short when planning.** This map uses summaries and
   references only; exact excerpts belong in a future verified seed.
7. **English-language source units need the Arabic-governs caveat.** Do not
   treat English text as binding over Arabic.

---

## 4. Dependency Rules

| Scenario | Expected dependency |
|---|---|
| Any selected ECC control needs applicability context | `DEPENDS_ON` `NCA_ECC_SCOPE_APPLICABILITY` |
| A selected subcontrol needs parent control or subdomain context | `DEPENDS_ON` the parent context source unit, if created |
| Data/information protection relates to identity access management | `RELATED_TO` between the two selected control source units |
| Third-party cybersecurity relates to data protection or identity access | `RELATED_TO` between the selected control source units |
| Incident/threat management depends on monitoring/detection context | `DEPENDS_ON` only if the official structure shows the dependency clearly |
| ECC control provides context for PDPL safeguards | Future `RELATED_TO` or `CONTEXT_FOR` only after both source graphs are stable |

Start with the smallest dependency graph needed for clear retrieval bundles.

---

## 5. Candidate MVP Source Units

| Source unit ID | Domain / subdomain / control reference | Why it matters for Trust Gate | Example risky claim it can support | Expected dependencies | Arabic verification before pilot? | Owner approval before retrieval/citation eligibility? | Recommended seed status |
|---|---|---|---|---|---|---|---|
| `NCA_ECC_SCOPE_APPLICABILITY` | Scope/applicability material for ECC 2-2024 | Prevents reviewers from treating ECC as universally applicable to every organization. | "Our company is fully subject to all NCA ECC requirements." | None; acts as required context for selected ECC units. | Yes | Yes | Seeded for demo/internal retrieval; pilot approval pending. |
| `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT` | Domain 2 / Subdomain 2.2 / Identity and access management control area | Grounds claims about authentication, access review, privileged access, and access governance. | "All users have secure role-based access with continuous review." | `DEPENDS_ON` scope/applicability; may depend on parent Domain 2 context if needed. | Yes | Yes | Seeded for demo/internal retrieval; pilot approval pending. |
| `NCA_ECC_2_7_DATA_INFORMATION_PROTECTION` | Domain 2 / Subdomain 2.7 / Data and information protection control area | Grounds claims about protecting customer data, confidential information, and sensitive business data. | "Customer data is protected according to national cybersecurity controls." | `DEPENDS_ON` scope/applicability; may `RELATED_TO` identity access management; future relation to PDPL safeguards may be considered. | Yes | Yes | Seeded for demo/internal retrieval; pilot approval pending. |
| `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT` | Domain 2 / Subdomain 2.13 / Incident and threat management control area | Grounds claims about incident response, breach handling, threat management, and response readiness. | "We detect, handle, and report cybersecurity incidents under national controls." | `DEPENDS_ON` scope/applicability; may depend on parent incident-management context if official structure requires it. | Yes | Yes | Seeded for demo/internal retrieval; pilot approval pending. |
| `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY` | Domain 4 / Subdomain 4.1 / Third-party cybersecurity control area | Grounds claims about vendors, cloud providers, partners, and external-party cybersecurity responsibilities. | "Selected partners and cloud providers meet our cybersecurity obligations." | `DEPENDS_ON` scope/applicability; may `RELATED_TO` data protection and identity access management. | Yes | Yes | Seeded for demo/internal retrieval; pilot approval pending. |

---

## 6. Deferred Controls

Deferred for now:

- The remaining controls outside the five candidate areas.
- All 108 main controls as a complete corpus.
- All 92 subcontrols as a complete corpus.
- Domain/subdomain parent context not needed by the first selected controls.
- Glossary/definition source units unless a selected control cannot be
  understood without them.
- Sector-specific or entity-type-specific controls until applicability is
  verified for the review scenarios.

Reason for deferral: NCA ECC is `SELECTIVE` for Trust Gate. Ingesting the full
framework now would add review burden and citation noise before the product has
specific findings that need each control.

---

## 7. Retrieval Scenarios

| Scenario | Example finding shape | Expected source units |
|---|---|---|
| Identity/access claim | Proposal claims role-based access, privileged access review, strong authentication, or identity governance. | `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT` plus `NCA_ECC_SCOPE_APPLICABILITY`. |
| Data protection claim | Customer-facing copy claims customer data, confidential information, or sensitive business data is protected under national cybersecurity controls. | `NCA_ECC_2_7_DATA_INFORMATION_PROTECTION` plus scope/applicability context. |
| Incident response claim | Proposal says security incidents are detected, handled, escalated, or reported under national controls. | `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT` plus scope/applicability context. |
| Third-party cybersecurity claim | Proposal says vendors, cloud providers, selected partners, or external parties meet cybersecurity obligations. | `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY` plus scope/applicability context; possibly related data-protection/access-control units. |
| Overbroad compliance claim | Public or proposal text claims full NCA ECC compliance or certification. | Scope/applicability context plus the most relevant selected control area; do not claim certification. |

Retrieval should choose the best citation bundle per finding, not the whole ECC
document for the whole review.

---

## 8. Do-Not-Ingest-Yet Warnings

Do not:

- Ingest all 108 controls.
- Ingest all 92 subcontrols.
- Copy large official control text into docs, tests, or code.
- Treat English text as binding over Arabic.
- Seed source units before Arabic verification and owner approval path are
  clear.
- Claim legal advice.
- Claim compliance certification.
- Claim production readiness.
- Add upload, source workbench, parsing, embeddings, vector search, retrieval
  changes, or AI provider work.

---

## 9. Next Implementation Step

Before any seed data:

1. Confirm the local custody file and SHA-256 from
   [`NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md`](NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md).
2. Verify Arabic source location and binding-language handling.
3. Confirm security/compliance owner and pilot approval path.
4. For each candidate source unit, record exact official control references and
   short exact excerpts only after verification.
5. Write seed and retrieval tests first.
6. Seed only the five candidate source units if owner approval permits.

Pilot approval remains pending.
