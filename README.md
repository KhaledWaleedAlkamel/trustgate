# LeenAI Trust Gate

LeenAI Trust Gate is a pre-publication and pre-commitment review gate. It reviews risky content before it is published, sent, submitted, or relied upon. It flags unsupported claims, misleading wording, privacy/confidentiality risks, commercial commitments, AI hallucination risk, and escalation needs. It may suggest safer wording, but it does not approve, send, publish, file, certify compliance, or provide final legal advice.

## Source corpus — unverified sample data

The regulation text under `features/sources/ingestion/fixtures/` was transcribed from
published sources for retrieval testing and is **pending human verification**; the
fixtures record that status in the code. It is sample data for this prototype, not an
authoritative copy of any regulation, and it may contain transcription errors.

For the binding text, consult the official publication of each document. For the Saudi
instruments used here the Arabic version governs and the English is a non-binding
guidance translation. Nothing in this repository is legal advice or a compliance
certification.

## License

The project's own source code is MIT licensed — see [LICENSE](LICENSE). That license
covers this codebase only. The quoted regulation and framework text in the fixtures
remains the property of its respective publishers and is not licensed by this project;
anyone reusing it should go back to the official source and its own terms.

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

The provider is a configuration choice, not an architectural one. All three modes
implement the same `AIProvider` interface; `openai` and `deepseek` are thin wrappers
over one OpenAI-compatible chat-completions client
(`features/ai-review/chatCompletionProvider.ts`) and share the same system prompt and
zod-validated JSON contract, so they differ only in endpoint, model, and key.
`DEEPSEEK_BASE_URL` additionally lets that mode point at any OpenAI-compatible endpoint.
Retrieval embeddings are computed on-device (bge-small-en-v1.5), so the source corpus
never leaves the host — only the pasted content and the retrieved article text are sent
to the model provider.

## Hard rules — do not violate

- No real client confidential data in any mode.
- Real email+password auth is live (scrypt + signed httpOnly session cookies). The
  deployed build runs a true `NODE_ENV=production` build with login required; local
  dev keeps an admin-by-default session unless `DEMO_AUTH_ENABLED=false`.
- AI advisory output is supplemental; a human reviewer records the final internal decision.
- Source approval means retrieval/citation eligibility only, not legal approval.

## Known limitations (current build)

- Retrieval matches in English. Arabic input is supported through a query-translation
  bridge; when the pasted content is Arabic, the advisory and the cited article text are
  returned in Arabic for the PDPL, the PDPL Implementing Regulation, and the SDAIA GenAI
  Guidelines. Arabic citation text for the E-Commerce Law and the NCA ECC is not
  backfilled yet, so those still cite in English.
- Selective PDPL and NCA ECC coverage; see `/sources` for status.
- Paste-only input; file upload is not yet implemented.
- Export is via browser Print-to-PDF only.

## Where to look

- Architecture overview: `TRUST_GATE_SCOPE.md`
- MVP status: `docs/MVP_STATUS.md`
- Demo script: `docs/DEMO_SCRIPT.md`
- Source registry: `/sources` route in the running app
- Audit guarantees: tests in `tests/`
