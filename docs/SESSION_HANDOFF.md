# Trust Gate Session Handoff

This handoff is for a new ChatGPT, Codex, or Claude session continuing the
Trust Gate project.

---

## 1. Current Project Identity

Trust Gate is a pre-publication / pre-commitment review-support system. It
reviews risky business, marketing, proposal, public-claim, AI-output, and expert
pre-review text before that text is published, sent, submitted, filed, or relied
upon.

Trust Gate produces advisory findings only. A human reviewer records the final
internal decision.

Trust Gate does not publish, send, file, authorize external use, provide legal
advice, provide legal approval, or certify compliance.

---

## 2. Current Stack

- Next.js 14
- React 18
- Prisma
- Postgres
- Vitest / Testing Library
- Feature/service/repository architecture
- `app/` should stay thin and should not import Prisma directly.

---

## 3. Current Verification State

- `npm test`: 457 tests / 53 files passing.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- Known warning: React warns about an invalid form `action` prop in
  `ApprovalDecisionForm.tsx` during tests.

---

## 4. Recent Completed Work

- Intro/onboarding page added at `/intro`.
- PDPL Article 15 partner disclosure citation works.
- Source ingestion priority matrix added.
- Manager preference captured: KSA compliance first.
- NCA ECC source profile added.
- NCA ECC acquisition checklist added.
- NCA ECC control map added.
- Project checkpoint refreshed after NCA ECC planning.

---

## 5. Source Strategy

- Use "source unit," not "chunk."
- Source approval means retrieval/citation eligibility only.
- No universal document splitting.
- Each source needs a document-specific profile.
- Dependencies matter and should be represented explicitly.
- Do not deep-ingest every source.

---

## 6. PDPL Current State

PDPL is `DEEP`, but it should expand slowly. The official English SDAIA PDF has
been used for demo verification. Arabic governing text verification remains
pending.

Seeded PDPL source units include:

- `PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION`
- `PDPL_ARTICLE_1_PROCESSING_DEFINITION`
- `PDPL_ARTICLE_1_DISCLOSURE_DEFINITION`
- `PDPL_ARTICLE_1_SENSITIVE_DATA_DEFINITION`
- `PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS`
- `PDPL_ARTICLE_5_CONSENT`
- `PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY`
- `PDPL_ARTICLE_15_DISCLOSURE`

---

## 7. NCA ECC Current State

NCA ECC is `SELECTIVE`, not `DEEP`.

Document facts:

- Document: Essential Cybersecurity Controls (ECC – 2: 2024)
- Publisher: National Cybersecurity Authority
- Classification: Public
- TLP: White
- English version available.
- Arabic version is binding for meaning/interpretation.
- Structure: 4 domains, 28 subdomains, 108 main controls, 92 subcontrols.

Candidate future source units:

- `NCA_ECC_SCOPE_APPLICABILITY`
- `NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT`
- `NCA_ECC_2_7_DATA_INFORMATION_PROTECTION`
- `NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT`
- `NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY`

No NCA source units are seeded yet. No NCA retrieval tests exist yet. Arabic
verification and owner approval remain pending.

---

## 8. Current Unresolved Issues

- Fix `ApprovalDecisionForm` invalid form `action` warning.
- NCA Arabic source verification.
- NCA security/compliance owner approval.
- Exact NCA source-unit excerpts.
- NCA seed and retrieval tests.
- PDPL Arabic verification and pilot approval.
- UI is basic; review detail findings/citations need later polish.

---

## 9. Recommended Next Task

Recommended next task: fix the `ApprovalDecisionForm` invalid form `action`
warning.

After that: seed 3-4 NCA ECC source units with tests.

---

## 10. Agent Workflow Rules

- One agent at a time.
- One task = one commit.
- Always start with `git status --short`.
- Stop if worktree is dirty.
- Do not use `git add .`.
- Run relevant tests before commit.
- Do not combine UI, docs, seed data, and schema work in one task.
