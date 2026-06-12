import Link from "next/link";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";

export const dynamic = "force-dynamic";

const WORKFLOW_STEPS: {
  n: string;
  title: string;
  body: string;
}[] = [
  {
    n: "1",
    title: "Submit content for review",
    body: "A contributor pastes the proposal, claim, customer message, or AI-assisted draft into Trust Gate.",
  },
  {
    n: "2",
    title: "Trust Gate detects risk signals",
    body: "Deterministic rules flag unsupported claims, privacy concerns, commercial commitments, and wording that should be escalated.",
  },
  {
    n: "3",
    title: "Findings link to approved source units",
    body: "Where available, each advisory finding is grounded against approved source units so reviewers can see the underlying reference.",
  },
  {
    n: "4",
    title: "A reviewer checks findings and sources",
    body: "A human reviewer reads each advisory finding, opens cited source units, and forms their own judgment.",
  },
  {
    n: "5",
    title: "The reviewer records an internal decision",
    body: "The reviewer records the final internal decision. Trust Gate never publishes, sends, files, or authorizes external use.",
  },
];

const CONTROLS: { title: string; body: string }[] = [
  {
    title: "Advisory findings only",
    body: "Every advisory finding remains pending a human reviewer's internal decision.",
  },
  {
    title: "Human reviewer decides",
    body: "Only a human reviewer records the final internal decision. No rule and no AI ever decides.",
  },
  {
    title: "Source approval is retrieval-only",
    body: "Source approval controls retrieval and citation eligibility only — not a legal or compliance sign-off on the underlying document.",
  },
  {
    title: "Audit trail",
    body: "Key review actions are recorded in the audit log for later inspection.",
  },
  {
    title: "Demo sources are labelled",
    body: "Demo and draft source material is clearly marked and excluded from production retrieval.",
  },
];

const SOURCE_COVERAGE: {
  name: string;
  scope: string;
  status: "Active · selective" | "Reference only" | "Planned";
  tone: "active" | "reference" | "planned";
}[] = [
  {
    name: "Saudi Personal Data Protection Law (PDPL)",
    scope: "Privacy, consent, transparency, breach notification",
    status: "Active · selective",
    tone: "active",
  },
  {
    name: "NCA Essential Cybersecurity Controls (ECC-2:2024)",
    scope: "Identity, data protection, incident response, third-party",
    status: "Active · selective",
    tone: "active",
  },
  {
    name: "Saudi E-Commerce Law",
    scope: "Commercial commitments and consumer-facing claims",
    status: "Active · selective",
    tone: "active",
  },
  {
    name: "PDPL Implementing Regulation",
    scope: "Clarifies PDPL articles; pending source-unit work",
    status: "Planned",
    tone: "planned",
  },
  {
    name: "NIST AI RMF · OWASP LLM Top 10",
    scope: "International guidance for AI-output review",
    status: "Planned",
    tone: "planned",
  },
  {
    name: "Ministry of Commerce enforcement examples",
    scope: "Illustrative only — not binding law",
    status: "Reference only",
    tone: "reference",
  },
];

const STATUS_TONE: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  reference: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  planned: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

const DOES: string[] = [
  "Detect risky wording with deterministic rules",
  "Produce advisory findings with severity and category",
  "Cite approved source units when available",
  "Show source and retrieval transparency",
  "Record key actions to an audit log",
];

const DOES_NOT: string[] = [
  "Trust Gate does not provide legal advice.",
  "Trust Gate does not assess regulatory compliance.",
  "Trust Gate does not replace legal or compliance reviewers.",
  "Trust Gate does not publish, send, file, or authorize external use.",
  "Trust Gate does not let AI or rules make the final decision.",
];

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M16.704 5.29a1 1 0 010 1.42l-7.5 7.5a1 1 0 01-1.42 0l-3.5-3.5a1 1 0 011.42-1.42L8.5 12.08l6.79-6.79a1 1 0 011.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M4 10a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
      {children}
    </div>
  );
}

export default function IntroPage() {
  return (
    <section className="space-y-16 pb-4">
      {/* ─── Hero ─────────────────────────────────────────────────────── */}
      <header className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-slate-50 px-6 py-10 sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"
        />
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-slate-700 ring-1 ring-slate-200">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
              />
              Advisory · pending human review
            </span>
            <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-slate-500 ring-1 ring-slate-200">
              Review-support · not auto-approval
            </span>
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 sm:text-[40px] sm:leading-[1.1]">
            Review risky wording before it becomes a commitment.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            {`Trust Gate helps teams detect review risks, ground findings in approved source units, and keep the final decision with a human reviewer. Built for business, marketing, proposal, privacy, cybersecurity, and AI-generated text.`}
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link
              href="/reviews/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
            >
              Start a new review
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/queue"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View review queue
            </Link>
            <Link
              href="/sources"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View source library
            </Link>
          </div>
        </div>
      </header>

      {/* ─── At-a-glance: does / does not ─────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <SectionLabel>What Trust Gate does</SectionLabel>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
            {DOES.map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <CheckIcon />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6">
          <SectionLabel>What Trust Gate does not do</SectionLabel>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
            {DOES_NOT.map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <MinusIcon />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs leading-relaxed text-slate-500">
            Trust Gate does not provide legal advice. Trust Gate does not let
            AI or rules make the final decision.
          </p>
        </div>
      </div>

      {/* ─── Problem ──────────────────────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[1fr,1.6fr] lg:items-start">
        <div>
          <SectionLabel>The problem</SectionLabel>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Fast content creates hidden risk.
          </h2>
        </div>
        <p className="text-[15px] leading-relaxed text-slate-700">
          Teams write claims, proposals, customer messages, and AI-assisted
          content quickly. Some wording can create risk: unsupported claims,
          privacy concerns, commercial commitments, unclear source grounding,
          or wording that should be escalated before use. Trust Gate gives a
          reviewer a structured starting point — not a verdict.
        </p>
      </div>

      {/* ─── How it works ────────────────────────────────────────────── */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionLabel>How it works</SectionLabel>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              Submit text → advisory findings → source citations → human final decision.
            </h2>
          </div>
        </div>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW_STEPS.map((s, i) => (
            <li
              key={s.n}
              className="relative rounded-xl border border-slate-200 bg-white p-5"
            >
              {i < WORKFLOW_STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute -right-3 top-1/2 hidden h-px w-6 -translate-y-1/2 bg-slate-200 lg:block"
                />
              ) : null}
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-[11px] font-semibold text-slate-700">
                  {s.n}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Step {s.n}
                </span>
              </div>
              <div className="mt-3 text-sm font-semibold leading-snug text-slate-900">
                {s.title}
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* ─── Source coverage ──────────────────────────────────────────── */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionLabel>Source coverage</SectionLabel>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              Findings can be linked to approved source units.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Where a relevant approved source unit exists, the advisory
              finding is grounded against it so a reviewer can read the
              underlying reference. Source approval controls retrieval and
              citation eligibility only.
            </p>
          </div>
          <Link
            href="/sources"
            className="text-sm font-medium text-slate-700 underline-offset-4 hover:underline"
          >
            Browse source library →
          </Link>
        </div>
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <ul className="divide-y divide-slate-200">
            {SOURCE_COVERAGE.map((s) => (
              <li
                key={s.name}
                className="flex flex-wrap items-center gap-3 px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900">
                    {s.name}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{s.scope}</div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${STATUS_TONE[s.tone]}`}
                >
                  {s.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Source approval means retrieval and citation eligibility only.
          International references are non-binding guidance.
        </p>
      </div>

      {/* ─── Controls ─────────────────────────────────────────────────── */}
      <div>
        <SectionLabel>Controls</SectionLabel>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Built for advisory review, not auto-approval.
        </h2>
        <div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {CONTROLS.map((c) => (
            <div key={c.title} className="border-l-2 border-slate-200 pl-4">
              <div className="text-sm font-semibold text-slate-900">
                {c.title}
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                {c.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Final CTA ────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-900 bg-slate-900 px-6 py-8 text-white sm:px-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl">
            <SectionLabel>
              <span className="text-slate-400">Ready when you are</span>
            </SectionLabel>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              Try a review.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Submit a draft to see how Trust Gate surfaces advisory findings
              and links them to approved source units. The final internal
              decision stays with a human reviewer.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/reviews/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100"
            >
              Start a new review
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/queue"
              className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              View review queue
            </Link>
            <Link
              href="/sources"
              className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              View source library
            </Link>
          </div>
        </div>
      </div>

      <BoundaryNotice />
    </section>
  );
}
