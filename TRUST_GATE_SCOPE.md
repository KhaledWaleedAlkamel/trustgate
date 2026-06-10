# LeenAI Trust Gate — Scope

## Product

LeenAI Trust Gate is a pre-publication and pre-commitment review gate. It reviews risky content before it is published, sent, submitted, or relied upon. It flags unsupported claims, misleading wording, privacy/confidentiality risks, commercial commitments, AI hallucination risk, and escalation needs. It may suggest safer wording, but it does not approve, send, publish, file, certify compliance, or provide final legal advice.

## Stage 1 MVP Workflow

1. User creates a review request.
2. User selects a review mode.
3. User pastes/uploads content.
4. System analyzes claims and risks.
5. System generates a structured risk report.
6. Human reviewer records a decision.
7. Audit log records the action.

## Build-Now Review Modes

1. AI Output Source Review
2. Public Claims Review
3. Proposal / Customer Message Review
4. Legal Pre-Review, limited to red flags and lawyer questions only

## Final Decision Values

Recorded only by a human REVIEWER or ADMIN. AI, rule-based analysis, and
source retrieval must never set `finalDecision`.

- `APPROVED_FOR_USE` — UI label: "Approved for internal use"
- `NEEDS_REVISION` — UI label: "Needs revision"
- `ESCALATE_TO_LEGAL` — UI label: "Escalate for expert review"
- `REJECTED` — UI label: "Do not use"

These labels intentionally avoid the words *legally approved*, *compliant*,
*certified*, *legal opinion*, *automatic approval*, and *safe*. An ApprovalRecord
is an internal review decision, not legal sign-off.

## Do Not Build Now

- client portal
- court tracking
- Najiz integration
- billing
- full case management
- automatic email sending
- automatic publishing
- contract approval
- legal advice
- compliance certification
- real confidential client data with external AI

## Core Stage 1 Entities

- Organization
- User
- ReviewRequest
- ReviewDocument
- Claim
- RiskFinding
- Recommendation
- PolicySource
- SourcePassage
- SourceDependency
- ApprovalRecord
- PromptRun
- AuditEvent

## Engineering Rules

- Use ReviewRequest as the central object.
- Do not use Matter or Case as the Stage 1 base abstraction.
- Use source passages, not random chunks.
- All AI outputs must be advisory and pending human review.
- No external action routes in MVP.
- Medium/high-risk outputs require human decision before use.
- Prefer small, testable steps.
- Do not implement law-firm Stage 2 features.

## Build Order

1. Scope document
2. Database schema
3. Next.js skeleton
4. Review workflow without AI
5. Rule-based risk detector
6. AI structured JSON review
7. Source passages
8. Approval queue
9. Reports/export
10. Evaluation tests

## Development Method

- This project must follow TDD where practical.
- For every major feature, write or update tests first, then implement the smallest code needed to pass.
- Refactor only after tests pass.
- Tests should focus on product behavior, security boundaries, and data integrity.

Core test categories:

- schema/model tests
- review workflow tests
- authorization tests
- organization isolation tests
- no external action tests
- AI output structure tests
- source-passage retrieval tests
- approval gate tests
- audit logging tests

## Security Baseline

- organization-level data isolation
- role-based access control
- server-side authorization checks
- input validation with Zod
- file upload type and size limits
- safe filename handling
- CSRF protection or server-action protection strategy
- secure session/auth configuration
- no real confidential client data in development
- no external AI provider for confidential data without approval
- audit logs for review creation, AI runs, source approvals, and human decisions
- no external sending, publishing, filing, or commitment actions in MVP
