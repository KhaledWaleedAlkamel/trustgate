# `FinalDecision` Enum Migration Plan

Status: **plan only — not yet executed against any shared database.**

This document is the operator runbook for renaming the `FinalDecision` enum values from their original MVP labels to the safer labels chosen during Step 8. It does not run any migration. It tells an operator exactly what to do, in what order, to do it without losing decisions or breaking audit traceability.

Read first:

- [`../TRUST_GATE_SCOPE.md`](../TRUST_GATE_SCOPE.md)
- [`./PILOT_READINESS_AUDIT.md`](./PILOT_READINESS_AUDIT.md)
- [`../prisma/schema.prisma`](../prisma/schema.prisma)

---

## 1. Current problem

The enum was renamed at the application layer in Step 8. The schema and the generated Prisma client now expect the new labels. The migration that mirrors that rename **inside a real PostgreSQL database has not been emitted or applied.** Two failure modes follow from that:

- A pre-Step-8 database (one that ever held the old labels) still has rows in `ReviewRequest.finalDecision` and `ApprovalRecord.decision` whose Postgres enum members are named with the old labels. The Prisma client will fail to read or write them with the new code.
- If an operator naively runs `npx prisma migrate dev` against such a DB, Prisma may generate a migration that **drops and recreates** the enum type. Postgres will then either refuse the migration (because columns reference the type) or, depending on Prisma's strategy, blank the column values. **Decisions and the corresponding audit trail would be lost.** That is not acceptable.

The constraints for a safe migration:

- Preserve every recorded `finalDecision` — the audit trail and the `ApprovalRecord` history must stay consistent.
- Preserve every `REVIEW_DECISION_RECORDED` and `APPROVAL_RECORDED` audit event — do **not** rewrite history.
- The post-migration state must round-trip with the current application: existing rows readable, new rows writable.

---

## 2. Mapping table

| Old value             | New value           | UI label                    |
|-----------------------|---------------------|-----------------------------|
| `SAFE`                | `APPROVED_FOR_USE`  | "Approved for internal use" |
| `NEEDS_EDITS`         | `NEEDS_REVISION`    | "Needs revision"            |
| `NEEDS_EXPERT_REVIEW` | `ESCALATE_TO_LEGAL` | "Escalate for expert review"|
| `DO_NOT_USE`          | `REJECTED`          | "Do not use"                |

This mapping is the contract. Do not invent intermediate values. Do not split or merge categories. Every old value maps to exactly one new value.

The enum is referenced by two columns:

- `ReviewRequest.finalDecision` — nullable.
- `ApprovalRecord.decision` — non-nullable.

It is also referenced indirectly through `AuditEvent.metadata.decision` (a JSON field). The audit metadata is **not** rewritten by this migration. Past audit entries continue to carry whatever label was current when they were written. That is correct behaviour — audit history is immutable.

---

## 3. Pre-migration checks

Run these read-only queries against the target database **before** doing anything else. They will tell you which strategy to use.

### 3.1 Inspect the current enum definition

```sql
SELECT t.typname AS enum_name,
       e.enumlabel AS value,
       e.enumsortorder AS sort_order
FROM   pg_type t
JOIN   pg_enum e ON e.enumtypid = t.oid
WHERE  t.typname = 'FinalDecision'
ORDER  BY e.enumsortorder;
```

Expected outcomes:

- **Already-new labels** (`APPROVED_FOR_USE`, `NEEDS_REVISION`, `ESCALATE_TO_LEGAL`, `REJECTED`) → the DB has already been migrated (or was created fresh). Stop here; skip to §6 validation.
- **Old labels present** (`SAFE`, `NEEDS_EDITS`, `NEEDS_EXPERT_REVIEW`, `DO_NOT_USE`) → continue. Strategy A applies.
- **A mix of old and new labels** → unexpected. Stop. Investigate before proceeding; that state should never have been created by the current code.

### 3.2 Count decisions by current label

```sql
SELECT finalDecision, COUNT(*) AS n
FROM   "ReviewRequest"
GROUP  BY finalDecision
ORDER  BY finalDecision NULLS FIRST;

SELECT decision, COUNT(*) AS n
FROM   "ApprovalRecord"
GROUP  BY decision
ORDER  BY decision;
```

Record the counts. After migration, the totals per **mapped** label must match exactly.

### 3.3 Confirm there are no orphan or unexpected values

```sql
SELECT DISTINCT finalDecision FROM "ReviewRequest" WHERE finalDecision IS NOT NULL;
SELECT DISTINCT decision      FROM "ApprovalRecord";
```

If anything other than the four old labels appears, stop and investigate. The Prisma enum type prevents non-member writes, so this should be impossible — but verify.

### 3.4 Count `REVIEW_DECISION_RECORDED` / `APPROVAL_RECORDED` audit events

```sql
SELECT action, COUNT(*) AS n
FROM   "AuditEvent"
WHERE  action IN ('REVIEW_DECISION_RECORDED', 'APPROVAL_RECORDED')
GROUP  BY action;
```

These rows are **not** modified by the migration. The count is a regression check; it must be identical after migration.

---

## 4. Recommended migration strategy

Two strategies are supported. Pick exactly one per database, based on the §3.1 check.

### Strategy A — RENAME VALUE (safest, preferred)

Use this when the target DB has the **old** labels in `pg_enum`. PostgreSQL 12+ supports `ALTER TYPE ... RENAME VALUE` inside a transaction. Because enum values are stored by OID, **renaming a value automatically updates every row that references it** — there is no per-row UPDATE, and no risk of partial-row migration.

This is the strategy this plan recommends for any database that has held decisions.

### Strategy B — drop and recreate (only for fresh / empty dev DBs)

Use this when the target DB has **zero rows** in both `ReviewRequest` (with `finalDecision IS NOT NULL`) and `ApprovalRecord`. In that case Prisma can drop and recreate the enum without data loss. Run `npx prisma migrate dev --name rename_final_decision_enum` and accept the generated migration. Verify with §3 queries afterwards.

**Do not use Strategy B against any DB that has ever held a decision.** If in doubt, use Strategy A.

### Backup first (both strategies)

```sh
# Replace ${DB} with your target database name and pick a writable path.
pg_dump --format=custom --file=trust-gate-pre-finaldecision-rename-$(date +%F).dump ${DB}
```

Verify the dump is non-empty and readable before continuing.

```sh
pg_restore --list trust-gate-pre-finaldecision-rename-$(date +%F).dump | head -20
```

### Strategy A — apply mapping (the SQL is in §7)

Strategy A is delivered as a Prisma "custom migration": you create the migration directory with `npx prisma migrate dev --create-only --name rename_final_decision_enum_values`, then **replace** the generated `migration.sql` with the SQL in §7. Then apply with `npx prisma migrate dev` (which now runs your custom SQL). This keeps the migration recorded in `prisma/migrations/` so production deploys via `npx prisma migrate deploy` will apply it too.

### Validate after migration

Re-run §3.1 and §3.2. Assert:

1. `pg_enum` now lists the four new labels.
2. The row counts per mapped label match the pre-migration counts exactly. (If pre-migration had 7 rows of `SAFE`, post-migration must show 7 rows of `APPROVED_FOR_USE` and 0 rows of `SAFE`.)
3. §3.4 audit-event count is unchanged.

If any of those fails, restore from the §4 backup and investigate.

---

## 5. Rollback considerations

| Failure mode | Safely reversible? | Recovery |
|---|---|---|
| §3.1 returns mixed old/new labels mid-migration | No — the DB is in an unknown intermediate state | Restore from §4 backup, investigate which step partially applied |
| Strategy A transaction fails midway | Yes — the transaction wrapping the RENAME VALUEs aborts; no change is visible | Re-run after fixing the issue |
| Strategy A succeeded but app refuses to start | Yes | Restore from §4 backup and re-investigate. Note: the app itself does not crash on this rename — it expects the new labels. Investigate Prisma client regeneration. |
| Strategy B dropped enum, decisions were not zero | **No, data is gone** | The §4 backup is the only recovery path. This is exactly why Strategy B is fenced off for empty DBs only. |
| App rolled back to pre-Step-8 code after rename | Partial | Old code expects the old labels. Either re-rename via inverse SQL (mirror of §7) **or** keep current code and ignore. The two-way rename SQL is mechanically safe but Strategy A reversed; document it in the runbook if rollback is a real possibility. |

**The §4 backup is the only universal escape hatch.** Do not start any migration on a real DB without it.

---

## 6. Test expectations

No new test code is required by this plan. The existing suite already proves the application-layer contract for the new enum:

- `features/approvals/tests/service.test.ts` — exercises every new `FinalDecision` value via `recordDecision`, including the safe-label mapping.
- `features/reports/tests/service.test.ts` — asserts the safe label for each new value (`APPROVED_FOR_USE → "Approved for internal use"`, etc.).
- `tests/evaluation/review-scenarios.test.ts` — Scenarios 9 and 10 round-trip a decision through the pipeline and into the report using a new label.
- `features/approvals/tests/structural.test.ts` and the queue/report UI structural tests — refuse the old label vocabulary (`safe`, etc.) in user-facing copy.

**Migration-specific assertions** must be run manually, against a real DB, before and after the migration. Codify them in the operator checklist (§8). They are inappropriate for the automated suite because they require a live PostgreSQL connection.

Optional, if a CI seed/integration job ever exists: a smoke test that asserts `pg_enum` lists exactly the four new labels and exactly nothing else. One row, one assertion. Out of scope for this branch.

---

## 7. Example SQL

> **Review before running.** These are example statements. Read them, adjust the database/role names to your environment, and run them inside a transaction against the §4 backup'd database — not against production-as-first-attempt.

### 7.1 Strategy A — rename in place

PostgreSQL 12+. Wrap in a transaction so a mid-rename failure leaves the DB untouched.

```sql
BEGIN;

ALTER TYPE "FinalDecision" RENAME VALUE 'SAFE'                TO 'APPROVED_FOR_USE';
ALTER TYPE "FinalDecision" RENAME VALUE 'NEEDS_EDITS'         TO 'NEEDS_REVISION';
ALTER TYPE "FinalDecision" RENAME VALUE 'NEEDS_EXPERT_REVIEW' TO 'ESCALATE_TO_LEGAL';
ALTER TYPE "FinalDecision" RENAME VALUE 'DO_NOT_USE'          TO 'REJECTED';

COMMIT;
```

Notes:

- No table is touched. `ReviewRequest` and `ApprovalRecord` rows reference enum values by OID, so the rename updates them implicitly.
- The four statements must all succeed or all be rolled back. The explicit `BEGIN` / `COMMIT` is essential.
- `pg_dump` snapshots of pre-rename and post-rename databases will differ only in the enum definition and in any rows that read from `pg_enum.enumlabel` — i.e., the rows you intend to update.

### 7.2 Strategy A as a Prisma custom migration

```sh
# Stage the migration directory but do not let Prisma generate the dangerous default.
npx prisma migrate dev --create-only --name rename_final_decision_enum_values
```

Open the resulting `prisma/migrations/<timestamp>_rename_final_decision_enum_values/migration.sql` and replace its body with the SQL from §7.1. Then:

```sh
npx prisma migrate dev      # applies the custom SQL locally
# later, against shared/pilot DB:
npx prisma migrate deploy
```

### 7.3 Strategy A — verification queries (post-migration)

```sql
-- 1. Enum members are now the new labels only.
SELECT enumlabel FROM pg_enum
WHERE  enumtypid = '"FinalDecision"'::regtype
ORDER  BY enumsortorder;
-- Expect: APPROVED_FOR_USE, NEEDS_REVISION, ESCALATE_TO_LEGAL, REJECTED

-- 2. Per-label counts match the §3.2 totals under their mapped names.
SELECT finalDecision, COUNT(*) FROM "ReviewRequest" WHERE finalDecision IS NOT NULL GROUP BY finalDecision;
SELECT decision,      COUNT(*) FROM "ApprovalRecord" GROUP BY decision;

-- 3. Audit history is untouched.
SELECT COUNT(*) FROM "AuditEvent" WHERE action IN ('REVIEW_DECISION_RECORDED', 'APPROVAL_RECORDED');
```

### 7.4 Strategy B — Prisma-generated drop/recreate (empty-DB only)

```sh
npx prisma migrate dev --name rename_final_decision_enum
# Accept the generated migration only if both:
#   SELECT COUNT(*) FROM "ReviewRequest" WHERE finalDecision IS NOT NULL  →  0
#   SELECT COUNT(*) FROM "ApprovalRecord"                                  →  0
```

If either count is non-zero, **abort** and switch to Strategy A.

### 7.5 Inverse mapping (rollback to old labels)

For completeness only. Do not run this in production unless the application has also been rolled back to pre-Step-8 code.

```sql
BEGIN;
ALTER TYPE "FinalDecision" RENAME VALUE 'APPROVED_FOR_USE'  TO 'SAFE';
ALTER TYPE "FinalDecision" RENAME VALUE 'NEEDS_REVISION'    TO 'NEEDS_EDITS';
ALTER TYPE "FinalDecision" RENAME VALUE 'ESCALATE_TO_LEGAL' TO 'NEEDS_EXPERT_REVIEW';
ALTER TYPE "FinalDecision" RENAME VALUE 'REJECTED'          TO 'DO_NOT_USE';
COMMIT;
```

---

## 8. Operator checklist

Run these steps in order. Do not skip the backup. Stop on the first unexpected output and consult §3/§5.

1. **Backup.** `pg_dump --format=custom --file=trust-gate-pre-finaldecision-rename-<date>.dump <DB>` + verify with `pg_restore --list`.
2. **Inspect.** Run all queries in §3 and record the results in writing. Confirm which strategy applies.
3. **Stage the migration directory.** `npx prisma migrate dev --create-only --name rename_final_decision_enum_values`.
4. **Replace the generated SQL** with the body from §7.1 (Strategy A) or accept Prisma's default (Strategy B, empty-DB only).
5. **Run the migration.** Locally: `npx prisma migrate dev`. Against shared/pilot: `npx prisma migrate deploy`.
6. **Validate.** Re-run §3.1, §3.2, §3.4. Assert per-label counts equal the pre-migration totals under their mapped names; assert audit counts are unchanged.
7. **Regenerate the Prisma client** if not already current: `npx prisma generate`.
8. **Run the app test suite.** `npm test && npm run typecheck && npm run lint`. All green = green for the application-layer contract.
9. **Run a manual smoke test.** With the dev session enabled (Pilot Hardening 1 ensures this is impossible in production), log into the dev environment as ADMIN, open one DECIDED review at `/reviews/[id]`, confirm the decision card displays a recognised safe label, and confirm `/reviews/[id]/report` renders the same label in the report.
10. **Keep the backup** for at least one release cycle after the migration.

---

## 9. Out of scope

- No new enum values are introduced by this plan.
- No application code is changed by this plan. (The application-layer rename was completed in Step 8.)
- No re-decision / decision revocation flow is added. `DECIDED` remains terminal.
- No audit-history rewriting. Past `AuditEvent.metadata.decision` JSON values are left as-is, with the label that was current when the event was written.
