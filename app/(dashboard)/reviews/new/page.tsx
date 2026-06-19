import { createReviewRequestAction } from "@/features/reviews/actions";

export const dynamic = "force-dynamic";

const MODES = [
  { value: "AI_OUTPUT_SOURCE_REVIEW", label: "AI Output Source Review" },
  { value: "PUBLIC_CLAIMS_REVIEW", label: "Public Claims Review" },
  { value: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW", label: "Proposal / Customer Message" },
  { value: "LEGAL_PRE_REVIEW", label: "Legal Pre-Review (red flags only)" },
];

const BOUNDARIES: string[] = [
  "Advisory findings only.",
  "Source-grounded review.",
  "Human reviewer records the final internal decision.",
  "Does not publish, send, file, or authorize use.",
];

// ── Inline icons (1.75 stroke, unified family) ────────────────────────

function IconArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6.5l2 2 4-5" />
    </svg>
  );
}

// ── Form primitives ──────────────────────────────────────────────────

function ZoneLabel({
  step,
  title,
  hint,
}: {
  step: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[11px] font-semibold text-slate-200 tabular-nums">
        {step}
      </span>
      <div>
        <div className="text-[13.5px] font-semibold text-white">{title}</div>
        {hint ? (
          <div className="text-[11.5px] text-slate-400">{hint}</div>
        ) : null}
      </div>
    </div>
  );
}

function FieldLabel({
  htmlFor,
  children,
  optional = false,
}: {
  htmlFor: string;
  children: React.ReactNode;
  optional?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-2 text-[12.5px] font-medium text-slate-200"
    >
      <span>{children}</span>
      {optional ? (
        <span className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-slate-500">
          Optional
        </span>
      ) : null}
    </label>
  );
}

const INPUT =
  "mt-1.5 block w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[14px] text-slate-100 shadow-[0_1px_0_rgba(15,23,42,0.02)] transition-colors placeholder:text-slate-500 hover:border-white/20 focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-700/15";

// ── Page ──────────────────────────────────────────────────────────────

export default function NewReviewPage() {
  return (
    <section className="space-y-8">
      {/* ── ZONE · Header ─────────────────────────────────────────── */}
      <header className="border-b border-white/10 pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[26px] font-semibold tracking-tight text-white">
                New review
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Advisory · pending human review
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-slate-300">
              Submit a review record. Findings are advisory and pending human review.
            </p>
          </div>
        </div>
      </header>

      {/* ── Two-column layout: form + boundary panel ─────────────── */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          action={createReviewRequestAction}
          className="space-y-6 lg:col-span-8"
        >
          {/* ── ZONE 1 · Review setup ──────────────────────────── */}
          <fieldset className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <ZoneLabel
              step="1"
              title="Review setup"
              hint="Choose how this record should be reviewed."
            />
            <div className="grid gap-5">
              <div>
                <FieldLabel htmlFor="nr-title">Title</FieldLabel>
                <input
                  id="nr-title"
                  name="title"
                  required
                  maxLength={200}
                  placeholder="Short, internal label for this review record"
                  className={INPUT}
                />
              </div>
              <div>
                <FieldLabel htmlFor="nr-mode">Mode</FieldLabel>
                <select
                  id="nr-mode"
                  name="mode"
                  required
                  className={INPUT}
                >
                  {MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <div className="mt-1.5 text-[11.5px] text-slate-400">
                  Mode tunes which rules and source units apply.
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="nr-audience" optional>
                    Audience
                  </FieldLabel>
                  <input
                    id="nr-audience"
                    name="audience"
                    maxLength={200}
                    placeholder="e.g. enterprise customers, regulator"
                    className={INPUT}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="nr-risk" optional>
                    Risk tolerance
                  </FieldLabel>
                  <input
                    id="nr-risk"
                    name="riskTolerance"
                    maxLength={50}
                    placeholder="low / medium / high"
                    className={INPUT}
                  />
                </div>
              </div>
            </div>
          </fieldset>

          {/* ── ZONE 2 · Content ───────────────────────────────── */}
          <fieldset className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <ZoneLabel
              step="2"
              title="Content"
              hint="The text reviewers will see and findings will cite."
            />
            <FieldLabel htmlFor="nr-input">Content to review</FieldLabel>
            <textarea
              id="nr-input"
              name="inputText"
              required
              rows={14}
              placeholder="Paste marketing, proposal, privacy, cybersecurity, or AI-generated text."
              className={`${INPUT} resize-y font-mono leading-relaxed`}
              dir="auto"
            />
            <div className="mt-2 text-[11.5px] text-slate-400">
              Paste the exact wording. Trust Gate flags risks; a human reviewer decides.
            </div>
          </fieldset>

          {/* ── ZONE 3 · Submit ────────────────────────────────── */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-white">
                Submitting creates a review record.
              </div>
              <p className="mt-0.5 text-[12px] leading-relaxed text-slate-400">
                Analysis creates advisory findings for a human reviewer.
              </p>
            </div>
            <button
              type="submit"
              className="tg-btn-primary group inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-[13.5px] font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-[1px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Submit for review
              <span className="transition-transform group-hover:translate-x-0.5">
                <IconArrow />
              </span>
            </button>
          </div>
        </form>

        {/* ── Side panel · Review boundary ───────────────────────── */}
        <aside className="lg:col-span-4">
          <div className="sticky top-6 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Review boundary
              </div>
              <div className="mt-1 text-[14px] font-semibold text-white">
                What Trust Gate does
              </div>
              <ul className="mt-4 space-y-3 text-[13px] leading-relaxed text-slate-200">
                {BOUNDARIES.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white"
                    >
                      <IconCheck />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                How it flows
              </div>
              <ol className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-slate-200">
                <li className="flex gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[10px] font-semibold text-slate-200 tabular-nums">1</span>
                  <span>Choose review context.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[10px] font-semibold text-slate-200 tabular-nums">2</span>
                  <span>Paste content.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[10px] font-semibold text-slate-200 tabular-nums">3</span>
                  <span>Submit for advisory analysis.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[10px] font-semibold text-slate-200 tabular-nums">4</span>
                  <span>A human reviewer records the final internal decision.</span>
                </li>
              </ol>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
