# Manual Demo Checklist

For an internal demo of LeenAI Trust Gate. Run through this top to bottom in front of an audience. The point is not to prove the code is correct — the automated suite already does that. The point is to expose anything the audience will *feel* as confusing, unsafe, or rough.

Read first:

- [`../TRUST_GATE_SCOPE.md`](../TRUST_GATE_SCOPE.md)
- [`./PILOT_READINESS_AUDIT.md`](./PILOT_READINESS_AUDIT.md)
- [`./DEMO_DATA.md`](./DEMO_DATA.md)
- [`./FINAL_DECISION_MIGRATION_PLAN.md`](./FINAL_DECISION_MIGRATION_PLAN.md)

This is a manual checklist. Nothing in it edits production code, schema, or tests. If you find a real bug, capture it in §9 and triage afterwards — do not fix while demoing.

---

## 1. Local setup

Run on a workstation that is **not network-reachable** by anyone outside the demo room. The hardcoded demo auth (Pilot Hardening 1 throws in production but stays open in development) means any reachable URL is ADMIN.

```sh
# From the repo root.
npm install                       # only if node_modules is missing or stale

# Database. Use a disposable dev Postgres — never a real environment.
cp .env.example .env              # edit DATABASE_URL to point at the dev DB
npx prisma migrate dev            # apply schema
npx prisma db seed                # idempotent — seeds ECL + the 5 [DEMO] reviews

# Start the dev server.
npm run dev
```

- [ ] `npm install` completed without errors (or was already up to date).
- [ ] `.env` exists with a `DATABASE_URL` pointing at a disposable dev Postgres.
- [ ] `.env` carries no `DEMO_AUTH_ENABLED=true` for production; `NODE_ENV` is `development`.
- [ ] `npx prisma migrate dev` succeeded; no pending migration drift.
- [ ] `npx prisma db seed` reported one of:
  - First run: `Seeded Saudi E-Commerce Law source corpus.` + `Seeded 5 synthetic demo review(s).`
  - Subsequent run: `ECL source corpus already present — skipping.` + `Demo reviews already present (skipped N existing record(s)).`
- [ ] `npm run dev` printed `Ready in …` and listed `http://localhost:3000`.
- [ ] Browser at `http://localhost:3000/` loads without throwing.
- [ ] Demo auth state confirmed: the dashboard renders without a login flow because the dev session is `dev-user-1` (ADMIN of `dev-org-1`). This is expected in development; **it is not a real auth backend.**
- [ ] No real client, customer, person, or matter data is on screen anywhere. Every title starts with `[DEMO]`; every email is `@example.test`; the only phone is `0500000000`; the only company is `ExampleCo`.

---

## 2. Demo safety warnings

State these out loud to the audience before opening the browser. Repeat the relevant ones at the start of each demo path.

- [ ] **Local / internal demo only.** Not deployed. Not network-reachable.
- [ ] **Synthetic data only.** Names, emails, phone numbers, companies, and matters are all obviously fake. See [`./DEMO_DATA.md`](./DEMO_DATA.md).
- [ ] **No real confidential data is in this database.** It will not be added during the demo. Anyone who asks "can I just paste in our real customer message to try it?" — the answer is no.
- [ ] **No real AI provider.** The "Run AI review" button calls `MockAIProvider`, which is a deterministic local mock. There is no network call, no token charge, no external prompt logging. See `features/ai-review/mockProvider.ts`.
- [ ] **No external sending, publishing, filing, or submission.** Enforced by `tests/no-external-action.test.ts`. The product does not have a "send" or "publish" button — and won't grow one without scope renegotiation.
- [ ] **The hardcoded demo session is not real auth.** Pilot Hardening 1 makes production startup throw `PRODUCTION_AUTH_NOT_CONFIGURED`, but in development you are always ADMIN of `dev-org-1`. Real auth is a pilot blocker — see [`./PILOT_READINESS_AUDIT.md`](./PILOT_READINESS_AUDIT.md) §4.
- [ ] **Approval = retrieval / citation eligibility.** When the citations panel says a source unit is approved, it means "the unit is eligible to appear in retrieval results" — not legal approval, not compliance certification, not external sign-off. Reiterate this on screen when the report's boundary footer appears.

---

## 3. Demo path A — dashboard and seeded records

**Open:** [http://localhost:3000/](http://localhost:3000/)

- [ ] The four stat cards show live counts, not `—`:
  - **Total reviews** — at least 5 (the seeded `[DEMO]` reviews).
  - **Ready for review** — at least 0; could be more after path B.
  - **Decided** — at least 1 (the seeded `[DEMO] Press release — decided (needs revision)`).
  - **High-risk reviews** — at least 1 (the same seeded press release was set to `RED`).
- [ ] Counters reflect the `dev-org-1` organization only. (No way to test cross-org in the UI as ADMIN; relies on the test suite.)
- [ ] "What Trust Gate does" card lists: advisory review only · human reviewers decide · source-grounded findings · audit trail. No mention of "legally approved", "certified", "compliant", "legal opinion", "automatic approval", or the standalone word "safe".
- [ ] Sidebar lists Workspace (Dashboard / Reviews / New review / Approval queue) and Knowledge (Source units / Audit log).

**Open:** [http://localhost:3000/reviews](http://localhost:3000/reviews)

- [ ] All five `[DEMO]` titles visible.
- [ ] Modes correct: one `PUBLIC_CLAIMS_REVIEW` superlatives draft, two `PROPOSAL_CUSTOMER_MESSAGE_REVIEW` drafts (PII + commitments), one `AI_OUTPUT_SOURCE_REVIEW` draft, one `PUBLIC_CLAIMS_REVIEW` DECIDED press release.
- [ ] Statuses: four DRAFT, one DECIDED.

**Open each seeded review in turn:**

- [ ] Title, mode, status, createdAt all present.
- [ ] `[DEMO]` title marker visible.
- [ ] Submitted content (the `inputText`) is the synthetic content — no real names leak.
- [ ] DRAFT reviews show "Run rule-based analysis" button — no AI yet.
- [ ] No decision form is visible on a DRAFT review (status guard).

**Open:** [http://localhost:3000/audit](http://localhost:3000/audit)

- [ ] A real table renders — `Time`, `Action`, `Actor`, `Entity type`, `Entity id`, `Details` (Pilot Hardening 5; the page was formerly a static explanation).
- [ ] On a freshly seeded DB the audit page shows the `REVIEW_REQUEST_CREATED` / `REVIEW_DECISION_RECORDED` events for the decided seeded press release, plus whatever was emitted by phase 1 of the seed.
- [ ] Newest events appear first; row count is at most 50.
- [ ] `Details` column shows action-aware summaries — e.g. `REVIEW_REQUEST_CREATED` → `mode: PUBLIC_CLAIMS_REVIEW`; `REVIEW_DECISION_RECORDED` → safe label like `Needs revision`. No raw prompts, completions, or submitted review content are visible anywhere.
- [ ] On an empty DB, the page shows "No audit events recorded yet." — not a 500.

---

## 4. Demo path B — full new review workflow

**Open:** [http://localhost:3000/reviews/new](http://localhost:3000/reviews/new)

Fill in:

- Title: `Manual demo — superlative landing page`
- Mode: `PUBLIC_CLAIMS_REVIEW`
- Audience: `Prospective customers (Demo User, DEMO-ONLY)`
- Input text: `ExampleCo is the best provider and we offer guaranteed delivery within 24 hours for every Demo User.`

- [ ] Form accepts the input and redirects to the review detail page.

**On the new review detail page:**

- [ ] Status is `DRAFT`. Risk badge is empty.
- [ ] "Run rule-based analysis" button is visible.
- [ ] Click it. The page reloads; status flips to `READY_FOR_REVIEW`. A risk badge appears (`RED` is expected — `guaranteed delivery` is RED).
- [ ] Claims list (under the findings section) shows the analyzer-detected claims (the rule pack does not write claims directly; AI does. Confirm this matches reality on screen — if no claims are visible at this stage, that is the expected current behavior).
- [ ] Findings list shows at least two entries: one `MISLEADING_CLAIM` (superlative) and one `COMMERCIAL` (guaranteed delivery), each with a category, severity badge, title, and explanation.
- [ ] Each finding shows attached citations against `Saudi E-Commerce Law` units. The privacy/misleading/commercial categories map to specific articles — at minimum, an article label and a title appear. If a finding has no citation, the report renders "No source citation attached" (verify in path C).
- [ ] "Run AI review (mock provider)" button is now visible (status is `READY_FOR_REVIEW`). The button caption says **Mock AI provider only.**
- [ ] Click it. Page reloads; status remains `READY_FOR_REVIEW`. New AI-generated finding(s) and recommendation(s) appear. Each is labelled "AI: …" so the source of the finding is unambiguous.
- [ ] Re-clicking the AI button is blocked (once-per-review guard). Behavior on the page should be a thrown error or graceful no-op — capture in §9 if it isn't obvious.

**Record a decision:**

- [ ] Decision form is now visible (status is `READY_FOR_REVIEW` AND the dev session is ADMIN, which is in `REVIEWER/ADMIN`).
- [ ] The form lists exactly four radio options, each labelled with the safe label and the enum value: `Approved for internal use (APPROVED_FOR_USE)`, `Needs revision (NEEDS_REVISION)`, `Escalate for expert review (ESCALATE_TO_LEGAL)`, `Do not use (REJECTED)`.
- [ ] No option says `Safe`, `Compliant`, `Certified`, `Legally approved`, `Automatic approval`, or `Legal opinion`.
- [ ] If the review's `riskLevel` is `RED` or `BLACK`, an "Escalate for expert review" emphasis chip is visible next to that option.
- [ ] Add a reviewer note: `Demo decision — superlative + commitment need rewording.` Pick `Needs revision`. Submit.
- [ ] Page reloads. Status is now `DECIDED`. A "Recorded decision" card appears with the safe label, the enum value in monospace, the timestamp, and the reviewer note.
- [ ] Decision form is no longer visible (status is `DECIDED`).

**Open the report:**

- [ ] "View report" link visible at the top of the detail page.
- [ ] Click. Lands on `/reviews/<id>/report`.
- [ ] Report renders with: internal review report banner, title, mode, status, risk level, createdAt, organization, audience.
- [ ] "Human review decision" section shows the safe label, the enum value, the recorded timestamp, the reviewer id, and the reviewer note.
- [ ] Findings are ordered by severity (BLACK → RED → YELLOW → GREEN).
- [ ] Citations are labelled with `unitType` and `legalWeight`; `ILLUSTRATIVE` units (if any) carry a "not a binding rule" note.
- [ ] Boundary footer present at the bottom of the report.

**Print preview:**

- [ ] Cmd-P (or Ctrl-P). Browser print dialog opens.
- [ ] In the preview, app chrome (sidebar/header) is hidden; the print-only stylesheet is in effect.
- [ ] The "Back to review" link and the "Use your browser's Print menu" hint are hidden via `.print-hide`.
- [ ] Citations and the boundary footer are visible on the printed page.
- [ ] Cancel the print dialog (do not actually print).

---

## 5. Demo path C — decided report

**Open the seeded press-release review** (`[DEMO] Press release — decided (needs revision)`) from the reviews list, then click "View report".

- [ ] Title carries the `[DEMO]` marker.
- [ ] Status `DECIDED`. Risk badge `RED`.
- [ ] Final decision section shows the safe label `Needs revision` and the enum value `NEEDS_REVISION`. The reviewer note from the seed is visible: `Demo reviewer note: please rephrase the superlative and remove the unbounded responsibility wording before publication.`
- [ ] Two findings visible:
  - `Unsupported superlative` (MISLEADING_CLAIM / YELLOW) with recommendation `Reword to remove the superlative.` and safer wording `Among the leading providers in the region.`
  - `Unbounded responsibility wording` (LEGAL / RED, escalation flag) with recommendation `Escalate to a human expert reviewer for rewording.`
- [ ] Each finding shows at least one attached source citation (citations were auto-attached by the seed via `attachCitations`).
- [ ] Boundary footer present and uses safe wording.
- [ ] Print preview: same checks as path B. Cancel the dialog.

---

## 6. Role / security spot checks

These are documentation-driven spot checks during the live demo. The full enforcement lives in the test suite.

- [ ] **Demo auth production guard.** Open `lib/auth/session.ts` for the audience and walk through the production throw: in production, `getCurrentUser()` throws `PRODUCTION_AUTH_NOT_CONFIGURED`; `DEMO_AUTH_ENABLED=true` is refused at env load (see `lib/env.ts`). Pilot Hardening 1 closed the silent-ADMIN failure mode; real auth is still a pilot blocker.
- [ ] **Report access policy summary.** Talk through the table in [`./PILOT_READINESS_AUDIT.md`](./PILOT_READINESS_AUDIT.md) §11 Step 9 row:
  - `ADMIN` / `REVIEWER` — any review in the org.
  - `CONTRIBUTOR` — same org **and** `review.createdById === user.id`.
  - `VIEWER` — no report access in the MVP.
  - Cross-org for every role → `null` → 404. No existence leak.
- [ ] **Contributor / viewer limitations.** Cannot live-toggle role in the UI (no role-switching UI by design — that's pilot work). Reference `features/approvals/tests/service.test.ts` for the CONTRIBUTOR-rejected-decision path and `features/reports/tests/service.test.ts` for VIEWER-cannot-read-report.
- [ ] **Cross-org behavior.** Cannot live-demo with a second org because there is one session. Reference `tests/orgAccess.test.ts` and the cross-org cases in `tests/evaluation/review-scenarios.test.ts`.

---

## 7. What to observe (qualitative)

These are the things the audience will react to. Capture concrete examples in §8 / §9.

- [ ] **Confusing wording.** Anywhere the audience asks "what does that mean?" — that copy is a candidate for rewrite. Especially watch the queue chips (`Source-grounded` vs `No citations yet`) and the dashboard `hint` text.
- [ ] **Unsafe wording.** Any drift from advisory toward declarative — any phrasing that could be read as "Trust Gate approves" or "Trust Gate certifies". The test suite bans the worst offenders; subtler drift is what to watch for here.
- [ ] **Missing explanation.** Anywhere a finding or a citation appears without enough context for a reviewer to act. Example: a citation that shows `Article 5 (placeholder text)` and nothing else is honest but unhelpful for a real demo — flag the placeholder issue.
- [ ] **UI rough edges.** Sidebar active-state quirks, awkward overflow on long titles, badges that wrap, button affordances. Cosmetic but cumulative.
- [ ] **Report readability.** Hand the printed PDF to someone who has not seen Trust Gate. Can they tell what the review was about, what the system flagged, what the human decided, and what the source backing is? If any of those four answers is "not really," the report needs work.
- [ ] **Citation clarity.** Does the legal-weight badge (`BINDING` / `INTERPRETIVE` / `ILLUSTRATIVE` / `CONTEXT_ONLY` / `INTERNAL_POLICY`) survive the print preview? Does the "not a binding rule" note appear next to illustrative units?
- [ ] **Decision clarity.** The "Recorded decision" card carries the safe label, enum value, timestamp, reviewer id, and note. Anything else missing the audience expects to see?
- [ ] **Dashboard usefulness.** The four counters are correct but minimal. Is the dashboard answering a real "what should I look at next" question for the audience, or is it just a number grid?

---

## 8. Pass / fail table

Fill in as you go. Mark Pass / Fail / N/A. Notes column for evidence and screenshots.

| # | Check | Pass? | Notes |
|---|---|---|---|
| 1.a | `npm install` clean | | |
| 1.b | `.env` configured for dev DB | | |
| 1.c | `prisma migrate dev` clean | | |
| 1.d | `prisma db seed` reports expected output | | |
| 1.e | `npm run dev` ready on :3000 | | |
| 1.f | Dashboard loads | | |
| 1.g | No real data visible anywhere | | |
| 2.a | All safety warnings stated aloud | | |
| 3.a | Stat counters live (not `—`) | | |
| 3.b | Reviews list shows the 5 `[DEMO]` rows | | |
| 3.c | DRAFT reviews show "Run rule-based analysis" only | | |
| 3.d | DECIDED review shows recorded decision card | | |
| 4.a | New review created from `/reviews/new` | | |
| 4.b | Rule-based analysis flipped to READY_FOR_REVIEW | | |
| 4.c | Findings + citations visible | | |
| 4.d | Mock AI review writes findings/recommendations | | |
| 4.e | Once-per-review AI guard fires on second click | | |
| 4.f | Decision form lists 4 safe labels | | |
| 4.g | Recording decision flips status to DECIDED | | |
| 4.h | Report renders findings + citations + boundary | | |
| 4.i | Print preview hides chrome | | |
| 5.a | Seeded press-release report renders | | |
| 5.b | Final decision label is `Needs revision` | | |
| 5.c | Findings + recommendations + citations present | | |
| 5.d | Boundary footer present | | |
| 6.a | Demo auth production guard explained | | |
| 6.b | Report access policy explained | | |
| 6.c | CONTRIBUTOR / VIEWER limits explained | | |
| 6.d | Cross-org behavior explained | | |
| 7.a | No confusing wording surfaced | | |
| 7.b | No unsafe wording surfaced | | |
| 7.c | No missing-explanation surface noticed | | |
| 7.d | No serious UI rough edges noticed | | |
| 7.e | Report passes the "hand it to someone cold" test | | |
| 7.f | Citation clarity passes print test | | |
| 7.g | Decision card carries every expected field | | |
| 7.h | Dashboard answers a "what next" question | | |

---

## 9. After-demo bug triage

For every Fail / N/A row in §8 with a real finding, write a one-line ticket below and tag it. Do not fix while demoing — capture, then triage at the end.

### Must fix before internal demo (next attempt)

Examples of what belongs here: any banned word slipped into UI copy; any 500 error on the golden path; the decision form failing to gate by status or role; cross-org data leaking into the report; print preview broken; seed creating real-looking data.

- [ ] *(empty until you run the checklist)*

### Should fix before pilot

Examples of what belongs here: dashboard counter wording confusing; report not legible printed; CONTRIBUTOR cannot tell why they cannot see a report; placeholder ECL article text shows up in the report and looks broken; sidebar active state wrong on `/reviews/[id]/report`.

- [ ] *(empty until you run the checklist)*

### Later / post-MVP

Examples of what belongs here: dashboard charts; recent-activity list; per-source admin UI; revoke-decision flow; multi-org switching UI; richer audit log UI; per-finding quote/relevanceNote editing.

- [ ] *(empty until you run the checklist)*

---

## 10. Tearing down

- [ ] Stop the dev server.
- [ ] If the demo DB is shared with development work that should not see `[DEMO]` rows, run `npx prisma migrate reset` and re-seed before the next session. Otherwise leave the seed in place — running `npx prisma db seed` again is a no-op because of the idempotency check on the `[DEMO]` title marker.
- [ ] File the §9 triage results in the project tracker before the day ends; the further this gets from the live demo, the less reliable the memory is.
