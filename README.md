# LeenAI Trust Gate

LeenAI Trust Gate is a pre-publication and pre-commitment review gate. It reviews risky content before it is published, sent, submitted, or relied upon. It flags unsupported claims, misleading wording, privacy/confidentiality risks, commercial commitments, AI hallucination risk, and escalation needs. It may suggest safer wording, but it does not approve, send, publish, file, certify compliance, or provide final legal advice.

## Safe local demo

Prerequisites:

- Node.js 20 or newer.
- npm.
- PostgreSQL available through the configured `DATABASE_URL`.
- A local `.env` / `.env.local` suitable for development.

Install and prepare:

```bash
npm install
npm run prisma:migrate
npm run db:seed
```

Run the deterministic local demo:

```bash
AI_MODE=mock npm run dev
```

The app usually starts on `http://localhost:3000`. If port `3000` is already in use, Next.js will choose the next available port, commonly `http://localhost:3001`.

## Demo modes

- `PUBLIC_CLAIMS_REVIEW`: reviews public-facing claims for unsupported, misleading, privacy, and regulatory-risk wording.
- `PROPOSAL_CUSTOMER_MESSAGE_REVIEW`: reviews customer/proposal language for privacy, commercial commitment, and escalation risks.
- `AI_OUTPUT_SOURCE_REVIEW`: reviews AI-generated output for unsupported claims, missing sources, and hallucination risk.
- `LEGAL_PRE_REVIEW`: limited red-flag review that prepares escalation questions; it does not provide legal advice.

AI provider modes:

- `AI_MODE=mock`: deterministic local advisory provider; use this for demos.
- `AI_MODE=openai`: server-side OpenAI advisory provider; requires `OPENAI_API_KEY`.
- `AI_MODE=deepseek`: server-side DeepSeek advisory provider; requires `DEEPSEEK_API_KEY`.

## Hard rules — do not violate

- No real client confidential data in any mode.
- No real auth in dev; do not deploy this build externally.
- AI advisory output is supplemental; a human reviewer records the final internal decision.
- Source approval means retrieval/citation eligibility only, not legal approval.

## Known limitations (current build)

- English-only review.
- Selective PDPL and NCA ECC coverage; see `/sources` for status.
- Paste-only input; file upload is not yet implemented.
- Export is via browser Print-to-PDF only.
- Dev session is admin-by-default locally; real auth is pending.

## Where to look

- Architecture overview: `TRUST_GATE_SCOPE.md`
- MVP status: `docs/MVP_STATUS.md`
- Demo script: `docs/DEMO_SCRIPT.md`
- Source registry: `/sources` route in the running app
- Audit guarantees: tests in `tests/`
