import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";

export const dynamic = "force-dynamic";

const WORKFLOW_STEPS: { n: string; title: string; body: string }[] = [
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
    body: "Where available, each finding is grounded against approved source units so reviewers can see the underlying reference.",
  },
  {
    n: "4",
    title: "A reviewer checks findings and sources",
    body: "A human reviewer reads each advisory finding, opens cited source units, and forms their own judgment.",
  },
  {
    n: "5",
    title: "The reviewer records an internal decision",
    body: "The reviewer records an internal decision. Trust Gate never publishes, sends, files, or authorizes external use.",
  },
];

const CONTROLS: { title: string; body: string }[] = [
  {
    title: "Advisory findings only",
    body: "Every finding is advisory and remains pending a human reviewer's internal decision.",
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

const NOT_DOING: string[] = [
  "Trust Gate does not provide legal advice.",
  "Trust Gate does not approve content for external use.",
  "Trust Gate does not assess regulatory compliance.",
  "Trust Gate does not publish, send, file, or authorize external use.",
  "Trust Gate does not let AI or rules make the final decision.",
];

export default function IntroPage() {
  return (
    <section className="space-y-10">
      {/* Hero */}
      <header className="border-b border-slate-200 pb-8">
        <div className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-700">
          Advisory · pending human review
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Review risky wording before it becomes a commitment.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
          Trust Gate helps teams detect review risks, ground findings in approved
          source units, and keep the final decision with a human reviewer.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/reviews/new"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Start a new review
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
      </header>

      {/* Problem */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          The problem
        </h2>
        <h3 className="mt-1 text-xl font-semibold text-slate-900">
          Fast content creates hidden risk.
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
          Teams write claims, proposals, customer messages, and AI-assisted
          content quickly. Some wording can create risk: unsupported claims,
          privacy concerns, commercial commitments, unclear source grounding,
          or wording that should be escalated before use.
        </p>
      </div>

      {/* The Trust Gate idea */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          The Trust Gate idea
        </h2>
        <h3 className="mt-1 text-xl font-semibold text-slate-900">
          A review-support system, not an approver.
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
          Trust Gate identifies risky wording and connects findings to approved
          source units where available. It does not make decisions for the team.
          The final internal decision is always recorded by a human reviewer.
        </p>
      </div>

      {/* How it works */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          How it works
        </h2>
        <h3 className="mt-1 text-xl font-semibold text-slate-900">
          Five simple steps.
        </h3>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW_STEPS.map((s) => (
            <li
              key={s.n}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                {s.n}
              </div>
              <div className="mt-3 text-sm font-semibold text-slate-900">
                {s.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Controls / safety */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Controls
        </h2>
        <h3 className="mt-1 text-xl font-semibold text-slate-900">
          Built for advisory review, not auto-approval.
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CONTROLS.map((c) => (
            <Card key={c.title} className="p-4">
              <div className="text-sm font-semibold text-slate-900">
                {c.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {c.body}
              </p>
            </Card>
          ))}
        </div>
      </div>

      {/* Source grounding */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Source grounding
        </h2>
        <h3 className="mt-1 text-xl font-semibold text-slate-900">
          Findings can be linked to approved source units.
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
          Where a relevant approved source unit exists, the finding is grounded
          against it so a reviewer can read the underlying reference. Source
          approval controls retrieval and citation eligibility only — it is not
          a sign-off on the underlying document&rsquo;s legal or compliance
          status.
        </p>
      </div>

      {/* What it does not do */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          What Trust Gate does not do
        </h2>
        <h3 className="mt-1 text-xl font-semibold text-slate-900">
          Honest limits.
        </h3>
        <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
          {NOT_DOING.map((line) => (
            <li key={line} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400"
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* CTA again */}
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h3 className="text-base font-semibold text-slate-900">
          Ready to try a review?
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Submit a draft to see how Trust Gate surfaces advisory findings and
          links them to approved source units. The final internal decision stays
          with a human reviewer.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/reviews/new"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Start a new review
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

      <BoundaryNotice />
    </section>
  );
}
