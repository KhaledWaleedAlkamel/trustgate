# Trust Gate Pilot Demo Script

**Purpose:** manager-ready walkthrough for the current pilot behavior.

This script demonstrates working product behavior using the six curated pilot
scenarios covered by regression tests. It is not a production validation, legal
advice, compliance certification, or approval to use reviewed content.

---

## 1. Product Positioning

Trust Gate is a controlled review-support product for risky business,
marketing, proposal, privacy, cybersecurity, and AI-generated text.

The product sits before publication, sending, filing, submission, or reliance.
Its job is to help reviewers notice risky wording early, connect findings to
controlled source units, and keep the final internal decision with a human
reviewer.

Suggested opening:

> Trust Gate is not a publishing system and it does not replace legal,
> compliance, or security reviewers. It is a review-support layer that detects
> risky wording, creates advisory findings, and shows which approved source
> units support the finding.

---

## 2. What Trust Gate Does

Trust Gate currently:

- Detects risky wording in submitted text.
- Creates advisory findings with severity and escalation signals.
- Links findings to approved source units.
- Shows citation/retrieval transparency so reviewers can see why a source unit
  was attached.
- Requires a human reviewer to record the final internal decision.
- Keeps source status and retrieval eligibility controlled.

Source approval means retrieval/citation eligibility only. It does not mean
legal approval, external approval, or compliance certification.

---

## 3. What Trust Gate Does Not Do

Trust Gate does not:

- Provide legal advice.
- Certify compliance.
- Make an automatic approval decision.
- Publish, send, file, submit, or externally authorize content.
- Replace legal, compliance, privacy, or security reviewers.

The system produces advisory findings only. A human reviewer records the final
internal decision.

---

## 4. Current Implemented Source Coverage

### PDPL

Implemented selective PDPL source-unit coverage:

- Article 5 — consent
- Article 10 — collection source / purpose limitation
- Article 12 — privacy policy transparency
- Article 13 — notice at collection
- Article 15 — disclosure
- Article 19 — safeguards
- Article 20 — breach notification

PDPL is `ACTIVE_SELECTIVE`. The current English PDPL source material is used for
demo/internal planning support. Arabic governing text verification and pilot
owner approval remain pending.

### NCA ECC

Implemented selective NCA ECC source-unit coverage:

- Scope applicability
- Control 2.2 — identity and access management
- Control 2.7 — data/information protection
- Control 2.13 — incident and threat management
- Control 4.1 — third-party cybersecurity

NCA ECC is `ACTIVE_SELECTIVE`. English NCA ECC source material is used for
demo/internal planning support. Arabic remains binding for meaning and
interpretation, and owner approval remains pending.

---

## 5. Source Inventory Status

| Source | Current status | Demo note |
|---|---|---|
| PDPL | `ACTIVE_SELECTIVE` | Partially implemented for selected privacy scenarios. |
| PDPL Implementing Regulation | `PENDING_DEPENDENCY` | Package ready, not implemented; requires exact location and Arabic binding verification. |
| NCA ECC 2-2024 | `ACTIVE_SELECTIVE` | Partially implemented for selected cybersecurity scenarios. |
| MoC Trader's Guide / advertising reference | `REFERENCE_ONLY` | Illustrative only; not primary citation authority. |
| NIST AI RMF | `FUTURE_SELECTIVE` | Source package ready; not active retrieval. |
| OWASP LLM Top 10 | `FUTURE_SELECTIVE` | Source package ready; not active retrieval. |
| ISO/IEC 42001 | Excluded unless licensed access is obtained | Do not ingest standard text without approved rights. |

International guidance sources do not prove KSA legal or regulatory compliance.
Reference-only sources are for context and planning, not primary authority.

---

## 6. Six Demo Scenarios

### Scenario 1 — PDPL Purpose-Change

**Input text:**

```text
We may use customer personal data collected during account setup for future marketing, analytics, partner recommendations, service improvement, and new product features.
```

**Expected advisory finding:**

Personal data purpose change needs review

**Expected source unit / citation:**

`PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION`

**What this proves:**

Trust Gate detects a possible purpose-change issue when personal data collected
for one context may be used for later marketing, analytics, recommendations, or
new feature purposes. It prefers PDPL Article 10 instead of a generic personal
data finding.

### Scenario 2 — PDPL Notice at Collection

**Input text:**

```text
We collect customer phone numbers, delivery locations, and usage history to improve our service.
```

**Expected advisory finding:**

Personal data collection notice may be incomplete

**Expected source unit / citation:**

`PDPL_ARTICLE_13_NOTICE_AT_COLLECTION`

**What this proves:**

Trust Gate detects personal-data collection wording where notice and
transparency details may be incomplete. Location-related wording escalates the
finding, and Article 13 is preferred over Article 10 unless the text includes
purpose-change or third-party/public-source collection wording.

### Scenario 3 — PDPL Breach Notification

**Input text:**

```text
If customer personal data is exposed during a security incident, we may notify affected users only if we determine the issue is material.
```

**Expected advisory finding:**

Personal data breach notification needs review

**Expected source unit / citation:**

`PDPL_ARTICLE_20_BREACH_NOTIFICATION`

**What this proves:**

Trust Gate distinguishes personal-data breach notification wording from general
security safeguard wording. It prefers PDPL Article 20 and does not route this
sentence to PDPL Article 19.

### Scenario 4 — NCA Access Control

**Input text:**

```text
We are fully compliant with NCA access requirements because we use MFA, least privilege, and quarterly access reviews for privileged accounts.
```

**Expected advisory finding:**

NCA cybersecurity compliance claim needs evidence

**Expected source unit / citation:**

`NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT`

**What this proves:**

Trust Gate preserves the access-control context inside a broad NCA compliance
claim and prefers the identity/access management source unit rather than a
generic scope citation or incident/threat citation.

### Scenario 5 — NCA Incident and Threat Management

**Input text:**

```text
All cybersecurity incidents will be handled informally by the IT team, and escalation is optional unless management decides otherwise.
```

**Expected advisory finding:**

Cybersecurity incident and threat management claim needs review

**Expected source unit / citation:**

`NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT`

**What this proves:**

Trust Gate detects risky cybersecurity incident-process wording and routes it to
NCA ECC 2.13. It does not treat this as a PDPL Article 20 personal-data breach
notification scenario unless the text specifically involves personal data
breach notification.

### Scenario 6 — NCA Third-Party Cybersecurity

**Input text:**

```text
All third-party vendors must meet our cybersecurity requirements before connecting to internal systems.
```

**Expected advisory finding:**

NCA cybersecurity compliance claim needs evidence

**Expected source unit / citation:**

`NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY`

**What this proves:**

Trust Gate preserves vendor/third-party cybersecurity context and prefers NCA
ECC 4.1 instead of the incident/threat management source unit.

---

## 7. Suggested Live Demo Flow

1. Open the Trust Gate dashboard.
2. Create a new review.
3. Paste one scenario input text.
4. Run analysis.
5. Show the advisory finding title, severity, matched text, and escalation
   signal.
6. Open or point to the attached citation/source unit.
7. Explain that source approval means retrieval/citation eligibility only.
8. Explain that the human reviewer records the final internal decision; the
   analysis itself does not approve or reject the content.
9. Repeat with one PDPL scenario and one NCA ECC scenario.
10. Show the source inventory/status documentation if useful.
11. Close by explaining current limitations and next phase.

Suggested talk track:

> The important part is not just that Trust Gate flags a phrase. It also shows
> the source unit it used, keeps source eligibility controlled, and leaves the
> final internal decision to the reviewer.

---

## 8. Known Limitations

- Current review behavior is deterministic rules plus mock advisory behavior.
- The implemented source coverage is selected PDPL and NCA ECC coverage only.
- The product does not provide full legal or regulatory coverage.
- The product does not provide production legal approval.
- Future sources are not active retrieval sources.
- PDPL Implementing Regulation requires exact location verification and Arabic
  binding verification before use.
- ISO/IEC 42001 is not ingested because licensed standard access is required.
- UI polish for review detail, citation explanation, and reviewer ergonomics is
  still a later step.

---

## 9. Next Phase

Recommended next phase:

- Gated real AI advisory mode.
- Source-owner approval workflow hardening.
- UI polish for review detail and citation review.
- Source expansion only after the pilot scenarios remain stable.
- Continue selective source work rather than bulk-ingesting documents.

Keep the core boundary visible in every pilot conversation: Trust Gate creates
advisory findings and source-unit transparency; a human reviewer records the
final internal decision.
