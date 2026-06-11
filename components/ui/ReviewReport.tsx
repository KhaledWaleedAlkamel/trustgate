// Server-rendered, printable internal review report.
// Wording boundaries:
//   - This is an internal advisory review summary. Not external sign-off,
//     not compliance certification, not legal advice.
//   - A source unit marked APPROVED is approved for retrieval / citation
//     eligibility, not approved as a regulatory ruling.
//   - Source units are called "source unit" / "source passage" / "approved
//     excerpt", never the C-word from the ingestion strategy doc.

import type { ReviewReport } from "@/features/reports/types";
import { SeverityBadge } from "./SeverityBadge";
import { riskCategoryLabel } from "./categoryLabels";

const SEVERITY_ORDER: Record<string, number> = {
  BLACK: 0,
  RED: 1,
  YELLOW: 2,
  GREEN: 3,
};

const LEGAL_WEIGHT_NOTE: Record<string, string> = {
  BINDING: "Binding — primary obligation source.",
  INTERPRETIVE: "Interpretive — supports reading of a binding rule.",
  ILLUSTRATIVE: "Illustrative example only — not a binding rule.",
  INTERNAL_POLICY: "Internal policy — applies inside the organization only.",
  CONTEXT_ONLY: "Context only — does not by itself create an obligation.",
};

export function ReviewReport({ report }: { report: ReviewReport }) {
  const findings = [...report.findings].sort(
    (a, b) =>
      (SEVERITY_ORDER[a.finding.severity] ?? 99) -
      (SEVERITY_ORDER[b.finding.severity] ?? 99),
  );

  return (
    <article className="review-report space-y-6 text-sm text-slate-800">
      <header className="border-b border-slate-200 pb-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Internal review report
        </div>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
          {report.review.title}
        </h1>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-slate-600 sm:grid-cols-3">
          <Meta label="Mode" value={report.review.mode} />
          <Meta label="Status" value={report.review.status} />
          <Meta
            label="Risk level"
            value={report.review.riskLevel ?? "Not assessed"}
          />
          <Meta
            label="Created"
            value={new Date(report.review.createdAt).toLocaleString()}
          />
          <Meta
            label="Organization"
            value={report.review.organizationId}
          />
          {report.review.audience ? (
            <Meta label="Audience" value={report.review.audience} />
          ) : null}
        </dl>
      </header>

      <Section title="Human review decision">
        {report.finalDecision ? (
          <div>
            <div className="text-base font-semibold text-slate-900">
              {report.finalDecisionLabel}
            </div>
            <div className="text-[11px] uppercase tracking-wide text-slate-500">
              {report.finalDecision}
            </div>
            <ul className="mt-3 space-y-2">
              {report.decisions.map((d) => (
                <li key={d.id} className="text-xs text-slate-600">
                  Recorded {new Date(d.createdAt).toLocaleString()} by reviewer
                  {" "}
                  <span className="font-mono">{d.reviewerId}</span>
                  {d.comment ? (
                    <p className="mt-1 text-slate-700">{d.comment}</p>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">
              This is an internal review decision recorded by a human reviewer.
              It is not external sign-off, not compliance certification, and
              not legal advice.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-700">
            No final decision recorded yet. A REVIEWER or ADMIN must record an
            internal review decision before this report represents a closed
            review.
          </p>
        )}
      </Section>

      <Section title="Submitted content">
        <pre className="whitespace-pre-wrap rounded bg-slate-50 p-3 font-mono text-xs text-slate-700">
          {report.review.inputText}
        </pre>
      </Section>

      <Section title={`Claims (${report.claims.length})`}>
        {report.claims.length === 0 ? (
          <p className="text-xs text-slate-500">
            No claims detected by analysis.
          </p>
        ) : (
          <ul className="space-y-2">
            {report.claims.map((c) => (
              <li key={c.id} className="rounded border border-slate-200 px-3 py-2">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">
                  {c.claimType} · {c.sourceStatus}
                </div>
                <div className="mt-0.5 text-slate-800">{c.text}</div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Risk findings (${findings.length})`}>
        {findings.length === 0 ? (
          <p className="text-xs text-slate-500">No risk findings.</p>
        ) : (
          <ul className="space-y-4">
            {findings.map(({ finding: f, citations, recommendations }) => (
              <li
                key={f.id}
                className="rounded border border-slate-200 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={f.severity} />
                  <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    {riskCategoryLabel(f.category)}
                  </span>
                  {f.escalationRequired ? (
                    <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-rose-700">
                      Escalate
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 font-medium text-slate-900">{f.title}</div>
                <p className="mt-1 text-slate-700">{f.explanation}</p>
                {f.evidence ? (
                  <div className="mt-2 rounded bg-slate-50 px-2 py-1 font-mono text-xs text-slate-700">
                    Matched: {f.evidence}
                  </div>
                ) : null}

                {recommendations.length > 0 ? (
                  <div className="mt-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Recommendations
                    </div>
                    <ul className="mt-1 space-y-1 text-xs text-slate-700">
                      {recommendations.map((rec) => (
                        <li key={rec.id}>
                          <span className="font-medium">{rec.action}</span>
                          {rec.saferWording ? (
                            <span> — &ldquo;{rec.saferWording}&rdquo;</span>
                          ) : null}
                          <span className="ml-1 text-slate-500">
                            (owner: {rec.ownerRole})
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="mt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Source citations
                  </div>
                  {citations.length === 0 ? (
                    <p className="mt-1 text-xs italic text-slate-500">
                      No source citation attached.
                    </p>
                  ) : (
                    <ul className="mt-1 space-y-1 text-xs text-slate-700">
                      {citations.map((c) => (
                        <li key={c.id}>
                          <span className="font-medium">
                            {c.policySource.name} · {c.unit.unitLabel}
                          </span>{" "}
                          — {c.unit.title}
                          <div className="text-[10px] uppercase tracking-wide text-slate-500">
                            {c.unit.unitType} · {c.unit.legalWeight}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {LEGAL_WEIGHT_NOTE[c.unit.legalWeight] ??
                              "Source passage."}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <footer className="rounded border border-slate-300 bg-slate-50 p-3 text-xs text-slate-700">
        <div className="font-semibold uppercase tracking-wide text-slate-500">
          Boundary
        </div>
        <p className="mt-1">
          This report is an internal advisory review summary. It supports human
          review and traceability. It is not external sign-off, not compliance
          certification, not legal advice, and not permission to publish, send,
          or file content.
        </p>
        <p className="mt-2">
          Approval of a source unit means retrieval / citation eligibility only.
          It does not mean the underlying document is endorsed as a regulatory
          ruling.
        </p>
      </footer>
    </article>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-slate-800">{value}</dd>
    </div>
  );
}
