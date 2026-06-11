import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/security/roles";
import { reviewsService } from "@/features/reviews/service";
import { analyzeReviewAction } from "@/features/reviews/actions";
import { runAIReviewAction } from "@/features/ai-review/actions";
import { citationsService } from "@/features/citations/service";
import { approvalsService } from "@/features/approvals/service";
import { FINAL_DECISION_LABEL } from "@/features/approvals/types";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import { Card } from "@/components/ui/Card";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { ApprovalDecisionForm } from "@/components/ui/ApprovalDecisionForm";
import { riskCategoryLabel } from "@/components/ui/categoryLabels";

export const dynamic = "force-dynamic";

// Decision form is shown only when (a) the current user has role REVIEWER or
// ADMIN, and (b) the ReviewRequest is in status READY_FOR_REVIEW. CONTRIBUTOR
// and VIEWER never see the form. The server action enforces both gates again.
const DECISION_ROLES = ["REVIEWER", "ADMIN"] as const;

export default async function ReviewDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await requireUser();
  const data = await reviewsService.getReviewWithFindings(user, params.id);
  if (!data) notFound();
  const { review, findings } = data;
  const citationsByFinding = new Map(
    await Promise.all(
      findings.map(
        async (f) =>
          [f.id, await citationsService.listForFinding(f.id)] as const,
      ),
    ),
  );
  const decisions =
    review.status === "DECIDED" || review.finalDecision
      ? await approvalsService.listForReview(user, review.id)
      : [];
  const canDecide =
    review.status === "READY_FOR_REVIEW" &&
    hasRole(user, [...DECISION_ROLES]);

  return (
    <section>
      <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {review.title}
          </h1>
          <div className="mt-1 text-xs text-slate-500">
            {review.mode} · status {review.status} · created{" "}
            {new Date(review.createdAt).toLocaleString()}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SeverityBadge severity={review.riskLevel} />
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-700">
            Advisory · pending human review
          </span>
          <Link
            href={`/reviews/${review.id}/report`}
            className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-700 hover:bg-slate-50"
          >
            View report
          </Link>
        </div>
      </div>

      <Card className="grid gap-4 text-sm">
        {review.audience ? (
          <div>
            <div className="text-xs font-medium text-slate-500">Audience</div>
            <div>{review.audience}</div>
          </div>
        ) : null}
        {review.riskTolerance ? (
          <div>
            <div className="text-xs font-medium text-slate-500">
              Risk tolerance
            </div>
            <div>{review.riskTolerance}</div>
          </div>
        ) : null}
        <div>
          <div className="text-xs font-medium text-slate-500">
            Submitted content
          </div>
          <pre className="mt-1 whitespace-pre-wrap font-mono text-xs">
            {review.inputText}
          </pre>
        </div>
      </Card>

      {review.status === "DRAFT" ? (
        <form action={analyzeReviewAction} className="mt-6">
          <input type="hidden" name="reviewId" value={review.id} />
          <button
            type="submit"
            className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white"
          >
            Run rule-based analysis
          </button>
          <p className="mt-2 text-xs text-slate-500">
            Deterministic rules only. No AI is called.
          </p>
        </form>
      ) : null}

      {review.status === "READY_FOR_REVIEW" ? (
        <form action={runAIReviewAction} className="mt-4">
          <input type="hidden" name="reviewId" value={review.id} />
          <button
            type="submit"
            className="rounded border border-slate-900 px-3 py-1.5 text-sm"
          >
            Run AI review (mock provider)
          </button>
          <p className="mt-2 text-xs text-slate-500">
            Mock AI provider only. Structured JSON, Zod-validated, advisory,
            pending human review.
          </p>
        </form>
      ) : null}

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Findings
      </h2>
      {findings.length === 0 ? (
        <Card className="mt-3">
          <p className="text-sm text-slate-600">
            {review.status === "DRAFT"
              ? "No analysis run yet."
              : "Analysis complete — no risky patterns detected."}
          </p>
        </Card>
      ) : (
        <Card className="mt-3 p-0">
          <ul className="divide-y divide-slate-200 text-sm">
            {findings.map((f) => (
              <li key={f.id} className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={f.severity} />
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {riskCategoryLabel(f.category)}
                  </span>
                  {f.escalationRequired ? (
                    <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-rose-700">
                      Escalate
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 font-medium">{f.title}</div>
                <p className="mt-1 text-slate-700">{f.explanation}</p>
                {f.evidence ? (
                  <div className="mt-2 rounded bg-slate-50 px-2 py-1 font-mono text-xs text-slate-700">
                    Matched: {f.evidence}
                  </div>
                ) : null}
                {(citationsByFinding.get(f.id) ?? []).length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    {(citationsByFinding.get(f.id) ?? []).map((c) => (
                      <li key={c.id}>
                        <span className="font-medium">
                          {c.policySource.name} · {c.unit.unitLabel}
                        </span>{" "}
                        — {c.unit.title}
                        {c.unit.pageStart || c.unit.pageEnd
                          ? ` (p. ${c.unit.pageStart ?? "?"}${c.unit.pageEnd && c.unit.pageEnd !== c.unit.pageStart ? `–${c.unit.pageEnd}` : ""})`
                          : ""}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {canDecide ? (
        <ApprovalDecisionForm
          reviewRequestId={review.id}
          riskLevel={review.riskLevel}
        />
      ) : null}

      {decisions.length > 0 ? (
        <Card className="mt-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Recorded decision
          </h3>
          <ul className="mt-2 space-y-2 text-sm">
            {decisions.map((d) => (
              <li key={d.id}>
                <span className="font-medium">
                  {FINAL_DECISION_LABEL[d.decision]}
                </span>
                <span className="ml-2 text-[11px] uppercase tracking-wide text-slate-500">
                  {d.decision}
                </span>
                <div className="text-xs text-slate-500">
                  Recorded {new Date(d.createdAt).toLocaleString()}
                </div>
                {d.comment ? (
                  <p className="mt-1 text-slate-700">{d.comment}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="mt-8">
        <BoundaryNotice />
      </div>
    </section>
  );
}
