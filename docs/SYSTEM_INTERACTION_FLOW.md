Trust Gate System Interaction Flow
Executive Overview
LeenAI Trust Gate is a pre-publication and pre-commitment review gate. A human submits risky content (claims, public statements, proposals, AI-generated output), the system produces source-grounded advisory findings from deterministic rules, optionally produces a supplemental AI advisory layer, and a human reviewer records the final internal decision. The system never approves, publishes, sends, files, or certifies anything. AI output is advisory only and is filtered against an approved source-unit allowlist before being shown.

Step-by-Step Interaction Flow
1. User Input
When a user submits a review:

Review mode is chosen from the supported set (e.g., AI Output Source Review, Public Claims Review, Proposal / Customer Message Review, Legal Pre-Review limited to red flags and lawyer questions).
Submitted content is pasted/typed as input text and validated server-side with Zod (length, required fields).
Risk tolerance / audience signals are captured to shape which rules and source units are relevant.
A review record (ReviewRequest) is created in the user's organization scope with status DRAFT → READY_FOR_REVIEW after analysis.
The user sees the submitted content rendered back on the review detail page as the canonical "what was reviewed" panel, so output layers can be compared against the original.
2. Deterministic Rule / Source Analysis
When deterministic analysis runs:

A fixed set of deterministic risk rules runs server-side against the submitted text.
Each rule that matches produces an advisory finding with a category, risk level (e.g., low / medium / high), a short explanation, and matched text (evidence) quoted from the input.
The finding is linked to candidate source units retrieved from the approved corpus, producing a source-grounded status when at least one approved source unit is attached.
An escalation flag is set when severity or category meets the rule's escalation criteria (e.g., regulated claim with no supporting source unit).
Deterministic findings remain the main source-grounded output because they are reproducible, traceable to a named rule, and only cite approved source units. They do not depend on a provider.
3. Source Unit Handling
A source unit is a discrete passage from a curated policy/source document — a numbered article, clause, or paragraph identifiable by a stable unit key and label (for example, "Article 12 — Privacy policy transparency").
Source units are not generic document fragments: they preserve the addressable structure of the original so citations point to a real anchor, not an arbitrary window of text.
Approved source units are attached to findings via retrieval keyed on review mode, finding category, and matched text.
"Approved" here means retrieval/citation eligibility only. A source unit marked approved is allowed to appear as a citation in the system. It is not legal approval, not compliance certification, and not a guarantee of full legal coverage of the topic.
4. AI Advisory Flow
When the user clicks "Run AI review" on a review whose status is READY_FOR_REVIEW:

The configured provider mode is selected via AI_MODE: mock, openai, or deepseek.
If AI_MODE is unset or AI_MODE=mock, the system uses mock mode.
If AI_MODE=openai and OPENAI_API_KEY is missing, the provider fails clearly with a safe server-side configuration error. The system does not silently fall back to mock.
If AI_MODE=deepseek and DEEPSEEK_API_KEY is missing, the provider fails clearly with a safe server-side configuration error. The system does not silently fall back to mock.
Provider input includes: the review id, the input text, the mode, the audience, the deterministic findings (category, severity, title, explanation, evidence), and the approved source units retrieved for those findings.
The provider is expected to return structured JSON conforming to the AI advisory schema.
Schema conformance, not just valid JSON. Valid JSON alone is not enough. The provider output must match the exact AI advisory schema. Required top-level fields include executiveSummary, claims, findings, recommendations, questionsForReviewer, and boundaryNotice. Missing or malformed fields cause safe provider failure: the run is rejected with AI_OUTPUT_INVALID and nothing AI-produced is persisted.
A source-unit allowlist filter sanitizes the output: any citation pointing to a source unit id that was not supplied to the provider is removed (invented citation filtering).
The AI output cannot set finalDecision — that field is reserved for a human REVIEWER or ADMIN.
Provider failure handling: missing keys for a selected real provider, network errors, invalid JSON, schema mismatch, or missing required fields abort the AI run safely. Deterministic findings remain intact and visible.
The AI output is rendered separately as supplemental analysis, clearly distinguished from the deterministic layer.
5. Output Shown to the User
The review detail page is layered:

Submitted content — the original input text.
Deterministic advisory findings — main source-grounded layer, each with matched text and attached source units.
Source units panel — the approved source units cited by findings, with unit label and source name.
AI advisory output — supplemental layer with AI-produced claims, findings, recommendations, and clarifying questions.
Final internal decision panel — only a human reviewer can record APPROVED_FOR_USE, NEEDS_REVISION, ESCALATE_TO_LEGAL, or REJECTED.
Audit log — chronological activity record for this review.
Made explicit in the UI:

Deterministic advisory findings are the main source-grounded findings.
AI advisory output is supplemental.
The human reviewer records the final internal decision.
The AI cannot approve, reject, certify, publish, send, file, or authorize anything.
6. Audit Trail
Audit events recorded include:

Review created.
Rule analysis run (counts, status transition).
AI review completed (provider, model, prompt version, token counts if available).
Final internal decision recorded by a human.
Logging discipline:

Safe details only (ids, categories, severities, counts, timestamps, actor user id and organization id).
No raw submitted text stored in the audit table.
No API keys or secrets ever logged.
Audit rows are organization-scoped like all other data.
7. Error Handling
Safe behaviors:

AI_MODE unset or mock → mock provider is used (development default).
Real provider selected but API key missing → AI run fails with a safe server-side configuration error; no silent mock fallback; deterministic findings remain.
Provider returns invalid JSON → parse fails, run aborts with AI_OUTPUT_INVALID, nothing AI-produced is persisted.
Schema mismatch or missing required fields (e.g., absent executiveSummary, findings, boundaryNotice) → run aborts safely; no partial AI artifacts are saved.
Provider invents source ids → the sanitizer drops them so only allowlisted source units can be cited.
AI run fails for any reason → the deterministic layer is unaffected; the user still sees rule findings, matched text, source units, and can record a final internal decision.
8. Human Decision Boundary
The final internal decision is human-controlled and gated by role (REVIEWER or ADMIN).
AI output, rule analysis, and source retrieval must never set finalDecision.
Source approval ≠ content approval. An approved source unit only means it is eligible to be cited; it does not mean the submitted content is approved.
The audit log is an activity record, not a regulatory attestation.
Output Layering Model
[ Submitted Content ]                  ← original input, ground truth for comparison
        │
        ▼
[ Deterministic Advisory Findings ]    ← MAIN source-grounded layer
   ├── matched text (evidence)
   ├── risk level
   ├── attached approved source units
   └── escalation flag
        │
        ▼
[ AI Advisory Output ]                 ← SUPPLEMENTAL, advisory only
   ├── executiveSummary
   ├── claims / findings
   ├── recommendations / questionsForReviewer
   ├── boundaryNotice
   └── citations (filtered to allowlisted source units)
        │
        ▼
[ Final Internal Decision Panel ]      ← HUMAN ONLY
        │
        ▼
[ Audit Trail ]                        ← activity record (no raw text, no secrets)
Safety Boundaries
AI advisory output is supplemental only.
Deterministic findings are the main source-grounded layer.
The human reviewer records the final internal decision; AI cannot write finalDecision.
AI cannot approve, reject, publish, send, file, or authorize anything.
AI cannot introduce new source citations; only the supplied allowlist is permitted.
Source unit approval means retrieval/citation eligibility only — it is not compliance certification and not a guarantee of full legal coverage.
The audit trail is an activity record, not a regulatory attestation.
No external sending, publishing, filing, or commitment actions exist in MVP.
All data access is organization-scoped and role-checked server-side.
Failure Modes
Failure	System behavior
AI_MODE unset or mock	Mock provider used
AI_MODE=openai and OPENAI_API_KEY missing	Safe server-side configuration error; no mock fallback
AI_MODE=deepseek and DEEPSEEK_API_KEY missing	Safe server-side configuration error; no mock fallback
Provider network/timeout	AI run fails cleanly; deterministic layer intact
Invalid JSON from provider	Parse rejects; no AI artifacts persisted
Schema mismatch / missing required fields	Run aborts with AI_OUTPUT_INVALID; nothing persisted
Provider invents source ids	Sanitizer strips them before persistence
Duplicate "Run AI review" click	Rejected with AI_REVIEW_ALREADY_RUN
AI run on wrong status	Rejected with REVIEW_NOT_READY_FOR_AI
Current Known Limitations
Real auth is a pilot blocker — production-grade authentication is not yet in place.
PDPL / NCA coverage is selective — only a curated subset of provisions is ingested as source units.
Arabic binding verification pending — Arabic-language source binding and right-to-left rendering still need verification.
Source owner approvals pending — formal sign-off from source owners on what is marked retrieval-eligible is not complete.
No source workbench / PDF upload yet — source units are seeded via developer workflow, not an in-app workbench.
AI prompt quality may need refinement — provider prompts are early and will need iteration with reviewer feedback.
AI provider usage may cost money — openai and deepseek modes consume paid API quota; mock mode is the safe default for development.
Suggested Next Improvements (future improvement)
Source workbench for in-app ingestion, review, and retrieval-eligibility marking of source units, including PDF upload.
Stronger auth + SSO before pilot exposure.
Expand PDPL/NCA source coverage with explicit owner sign-off captured in the audit trail.
Arabic binding tests and bidi rendering verification.
Prompt versioning and an offline evaluation suite tied to a labeled fixture set.
Reviewer feedback capture loop to score AI advisory quality over time.
Suggested Diagrams (text form)
Diagram A — High-level user flow
User → Create ReviewRequest (mode, audience, text)
     → Run deterministic analysis
        → advisory findings + matched text + approved source units
     → (optional) Run AI review
        → supplemental AI advisory output
     → Human reviewer records final internal decision
     → Audit trail updated
Diagram B — Backend processing flow
ReviewRequest.inputText
       │
       ▼
Deterministic Rules ──► Findings ──► Citation Retrieval ──► Approved Source Units
       │                                                          │
       └──────────────► status: READY_FOR_REVIEW ◄─────────────────┘
                                │
                                ▼
                    (user clicks Run AI review)
                                │
                                ▼
            Provider selected by AI_MODE
              (mock | openai | deepseek)
            Missing key for selected real provider
              → safe configuration error (no mock fallback)
                                │
                                ▼
                input: text + mode + audience
                     + deterministic findings
                     + approved source units (allowlist)
                                │
                                ▼
                Zod schema validation
              (executiveSummary, claims, findings,
               recommendations, questionsForReviewer,
               boundaryNotice — all required)
                                │
                                ▼
            Sanitize citations against allowlist
                                │
                                ▼
        Persist claims/findings/recommendations + PromptRun + Audit
                                │
                                ▼
              Human reviewer records finalDecision
Diagram C — Output layering model
┌─────────────────────────────────────────────┐
│ Submitted content                           │
├─────────────────────────────────────────────┤
│ Deterministic advisory findings (MAIN)      │
│   • matched text                            │
│   • risk level                              │
│   • approved source units                   │
├─────────────────────────────────────────────┤
│ AI advisory output (SUPPLEMENTAL)           │
│   • executiveSummary                        │
│   • claims / findings                       │
│   • recommendations / questionsForReviewer  │
│   • boundaryNotice                          │
│   • citations (allowlist-filtered)          │
├─────────────────────────────────────────────┤
│ Final internal decision (HUMAN ONLY)        │
├─────────────────────────────────────────────┤
│ Audit trail (safe details, no raw text)     │
└─────────────────────────────────────────────┘
