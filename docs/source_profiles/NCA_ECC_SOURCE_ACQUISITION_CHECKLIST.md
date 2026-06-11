# NCA ECC Source Acquisition Checklist

**Status:** Verified English document metadata recorded for planning. No NCA ECC
source units are created by this checklist. Do not copy long official control
text into this document.

This checklist defines the manual custody and verification workflow for the
National Cybersecurity Authority Essential Cybersecurity Controls ECC 2-2024
before any selective source-unit ingestion.

Read with:

- [`NCA_ECC_SOURCE_PROFILE.md`](NCA_ECC_SOURCE_PROFILE.md)
- [`../SOURCE_INVENTORY.md`](../SOURCE_INVENTORY.md)
- [`../SOURCE_INGESTION_PRIORITY_MATRIX.md`](../SOURCE_INGESTION_PRIORITY_MATRIX.md)

---

## 1. Official Document Identity

| Field | Value |
|---|---|
| **Title** | Essential Cybersecurity Controls (ECC – 2: 2024) |
| **Publisher** | National Cybersecurity Authority |
| **Classification** | Public |
| **TLP** | White |
| **Language** | English |
| **Binding language note** | Arabic version is binding for meaning/interpretation |
| **Source URL** | `https://cdn.nca.gov.sa/api/files/public/upload/86e09090-44e4-481f-bc28-355673607654_ECC--2024-EN.pdf` |
| **SHA-256** | `146505199e5374d99302fc3d7e1fdc73b6e2f3292fefd535d5dd891294a81db1` |
| **Local custody path** | `source_documents/external/ksa/nca-ecc/ECC--2024-EN.pdf` |
| **Pilot approval status** | Pending |

---

## 2. Verified Structure

Recorded document structure:

- 4 main domains.
- 28 subdomains.
- 108 main controls.
- 92 subcontrols.
- Control code structure uses main domain / subdomain / main control /
  sub-control.

Scope recorded for planning:

- Applicable to KSA government agencies and their affiliated
  companies/entities.
- Applicable to private sector entities owning, operating, or hosting Critical
  National Infrastructures.
- Other KSA entities are encouraged to leverage the controls as best practice.

---

## 3. Verification Metadata Fields

Record or confirm these fields before any source unit is seeded:

| Field | Status / value |
|---|---|
| Source URL | Recorded |
| Download date | Pending |
| Document title | Recorded |
| Authority / publisher | Recorded |
| Classification / TLP | Recorded |
| Language | Recorded: English |
| Binding language | Pending Arabic source verification; Arabic controls meaning/interpretation |
| Version/date shown in document | Recorded from title: ECC – 2: 2024 |
| File hash | Recorded |
| Local custody path | Recorded |
| Storage approval | Pending |
| Rights/reproduction review | Pending |
| Security/compliance owner | Pending |
| Pilot approver | Pending |
| Retrieval/citation eligibility status | Pending |

Recommended hash command:

```sh
shasum -a 256 source_documents/external/ksa/nca-ecc/ECC--2024-EN.pdf
```

The output must match:

```text
146505199e5374d99302fc3d7e1fdc73b6e2f3292fefd535d5dd891294a81db1
```

---

## 4. Binding Arabic Language Warning

The English document may be useful for planning and demo review, but the Arabic
version is binding for meaning and interpretation. Every future English-language
source unit should carry a governing-language note.

Do not:

- Treat the English text as binding over Arabic.
- Resolve interpretation questions from English text alone.
- Use English-only verification as pilot approval.

---

## 5. Selective Ingestion Strategy

NCA ECC ingestion depth is `SELECTIVE`.

First ingestion should include only 3-5 high-value source units that map to
actual Trust Gate findings. Source units should follow official control or
sub-control boundaries, not fixed-size text splitting.

Source approval means retrieval/citation eligibility only. It is not legal
advice, cybersecurity certification, compliance certification, or permission to
publish, send, file, or submit reviewed content.

---

## 6. Candidate First Source Units

| Planned source-unit key | Candidate area | Purpose |
|---|---|---|
| `NCA_ECC_SCOPE_APPLICABILITY` | Scope and applicability | Clarify whether ECC applies directly or is best-practice context for the reviewed organization. |
| `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT` | Identity and access management | Ground findings about user access, privileged access, authentication, or access reviews. |
| `NCA_ECC_2_7_DATA_INFORMATION_PROTECTION` | Data and information protection | Ground claims about protecting customer data, confidential information, or sensitive business information. |
| `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT` | Incident and threat management | Ground claims about incident handling, threat management, breach response, or notification readiness. |
| `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY` | Third-party cybersecurity | Ground proposal language about vendors, cloud providers, selected partners, or external-party cybersecurity obligations. |

These are planning labels only. Do not seed them until the official control
boundaries, exact excerpts, dependencies, and owner approval are confirmed.

---

## 7. Do Not Ingest Yet

Do not:

- Ingest all 108 controls.
- Copy long official control text into docs or code before the source-unit plan
  is approved.
- Treat ECC as legal advice.
- Claim compliance certification.
- Claim production readiness.
- Treat English text as binding over Arabic.
- Seed before the owner approval path is clear.
- Add upload, source workbench, parsing, embeddings, vector search, retrieval
  changes, or AI provider work.

---

## 8. Next Step

Create `docs/source_profiles/NCA_ECC_CONTROL_MAP.md` before any seed data.

The control map should:

1. Record domain/subdomain/control identifiers.
2. Mark the 3-5 first source-unit candidates.
3. Avoid copying long official control text.
4. Capture expected dependencies to parent domains or scope context.
5. Identify which controls require security/compliance owner approval before
   retrieval/citation eligibility.

---

## 9. Checklist

- [ ] Confirm local custody file exists at
      `source_documents/external/ksa/nca-ecc/ECC--2024-EN.pdf`.
- [ ] Confirm SHA-256 hash.
- [ ] Record download date.
- [ ] Confirm Arabic source location and binding-language note.
- [ ] Confirm rights/reproduction handling.
- [ ] Confirm storage approval.
- [ ] Name security/compliance owner.
- [ ] Confirm pilot approval path.
- [ ] Create `NCA_ECC_CONTROL_MAP.md`.
- [ ] Select only 3-5 source units for first seed.
- [ ] Write seed/retrieval tests before any seed module.
