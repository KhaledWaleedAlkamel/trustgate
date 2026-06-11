# PDPL Source Acquisition Checklist

**Status:** Manual acquisition checklist. No PDPL source units are created by
this document. Do not copy PDPL legal text into this checklist.

This checklist defines how to acquire and verify official PDPL documents before
any source units are authored for Trust Gate.

Read with:

- [`PDPL_SOURCE_PROFILE.md`](PDPL_SOURCE_PROFILE.md)
- [`PDPL_SOURCE_UNITS_PLAN.md`](PDPL_SOURCE_UNITS_PLAN.md)
- [`../SOURCE_INVENTORY.md`](../SOURCE_INVENTORY.md)

---

## 1. Required Official Documents

Acquire and verify both documents before PDPL source-unit work begins:

1. **SDAIA Personal Data Protection Law**
2. **SDAIA PDPL Implementing Regulation**

The PDPL should be ingested first. The Implementing Regulation should be
verified before dependency mapping is finalized, because later regulation
source units may provide context for PDPL articles.

---

## 2. Official-Source Requirement

Use only official sources:

- SDAIA official pages or PDFs.
- National Data Governance Platform official pages or PDFs.

Do not use:

- Unofficial reposts.
- Law firm summaries.
- Blog posts.
- Search-result snippets.
- AI-generated summaries.
- Translations that are not published by the official authority.

Arabic text governs. Any English translation must be treated as reference text
unless the official source states otherwise.

---

## 3. Verification Metadata

Record this metadata for each acquired document before any source unit is
created.

| Field | PDPL | Implementing Regulation |
|---|---|---|
| Source URL | Pending | Pending |
| Download date | Pending | Pending |
| Document title | Pending | Pending |
| Authority / publisher | Pending | Pending |
| Language | Pending | Pending |
| Version / date shown in document | Pending | Pending |
| File hash | Pending | Pending |
| Storage location | Pending | Pending |
| Approver / owner | Pending | Pending |
| Status | `pending` | `pending` |

Allowed status values:

- `pending` — document located but not verified.
- `verified for demo` — official source and metadata verified for internal demo
  use with synthetic/demo content only.
- `verified for pilot` — official source, metadata, owner approval, and
  retrieval/citation eligibility checks completed for pilot use.

Recommended file-hash command:

```sh
shasum -a 256 path/to/document.pdf
```

Record the hash exactly. If the file changes, re-verify the document.

---

## 4. Storage Guidance

Do not commit large PDFs unless intentionally approved by the project owner.

Preferred storage options:

- A controlled `source_documents/` folder outside normal app code.
- An external document store with access control.
- A private internal evidence folder referenced by path or document ID.

If PDFs should not be committed, add or confirm an ignore rule such as:

```gitignore
source_documents/
```

Do not place official documents in public folders, generated asset folders, or
test fixture folders unless the project owner has explicitly approved that
storage model.

---

## 5. Source-Unit Preparation

After the documents are verified:

1. Identify article-level source units.
2. Identify definition-level source units.
3. Identify any article groups that only make sense together.
4. Identify exceptions, penalties, cross-references, and implementation-rule
   context.
5. Record planned `SourceDependency` relationships before seeding.

Use source-unit terminology:

- source unit
- source passage
- citation unit
- approved excerpt

Do not paraphrase legal text as if it were official text. Planning summaries
may describe a unit's purpose, but seeded source text must be exact official
excerpt text only after verification.

---

## 6. Approval Rule

`approvalStatus = APPROVED` means a source unit is eligible for retrieval and
citation surfacing in Trust Gate.

It does not mean:

- Trust Gate gives legal advice.
- The source unit is a legal approval.
- The source unit certifies compliance.
- The reviewed content is approved for use.
- The reviewed content may be published, sent, filed, or submitted.

Human reviewers remain responsible for the final internal decision.

---

## 7. Next Step After Verification

After both official documents are acquired and metadata is verified:

1. Select only **5-8** high-value PDPL source units from
   [`PDPL_SOURCE_UNITS_PLAN.md`](PDPL_SOURCE_UNITS_PLAN.md).
2. Author the seed manually.
3. Use exact official excerpts only.
4. Add focused seed and retrieval tests.
5. Verify dependency behavior for definitions, lawful basis, disclosure,
   notice, safeguards, and transfers.
6. Keep source approval limited to retrieval/citation eligibility.

Do not bulk-ingest the full PDPL corpus as the first step.

---

## 8. Checklist

- [ ] Official PDPL source URL recorded.
- [ ] Official Implementing Regulation source URL recorded.
- [ ] Download date recorded for both documents.
- [ ] Document title recorded exactly as shown.
- [ ] Authority / publisher recorded.
- [ ] Language recorded.
- [ ] Version/date shown in document recorded.
- [ ] SHA-256 file hash recorded.
- [ ] Storage location recorded.
- [ ] Approver / owner recorded.
- [ ] Status assigned for each document.
- [ ] Storage decision made: commit intentionally approved, or files kept out
      of git.
- [ ] Article-level source units identified.
- [ ] Definition-level source units identified.
- [ ] Dependency candidates identified.
- [ ] 5-8 initial source units selected.
- [ ] Tests planned before any seed merge.

---

## 9. Out of Scope

This checklist does not add schema, migrations, seed data, upload flows, source
workbench features, retrieval logic, AI providers, or official PDPL text. It is
only the acquisition and verification workflow for later manual ingestion.
