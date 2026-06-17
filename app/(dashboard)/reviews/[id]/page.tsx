import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/security/roles";
import { reviewsService } from "@/features/reviews/service";
import { analyzeReviewAction } from "@/features/reviews/actions";
import { runAIReviewAction } from "@/features/ai-review/actions";
import { aiReviewService } from "@/features/ai-review/service";
import { aiProviderDisplayName } from "@/features/ai-review/provider";
import { citationsService } from "@/features/citations/service";
import {
  parseFindingMetadata,
  TAG_LABELS,
} from "@/features/findings/metadata";
import { approvalsService } from "@/features/approvals/service";
import { FINAL_DECISION_LABEL } from "@/features/approvals/types";
import { ApprovalDecisionForm } from "@/components/ui/ApprovalDecisionForm";
import { riskCategoryLabel } from "@/components/ui/categoryLabels";
import {
  REVIEW_MODE_LABEL,
  humanizeEnum,
} from "@/components/ui/AuditLogTable";

export const dynamic = "force-dynamic";

// Decision form is shown only when (a) the current user has role REVIEWER or
// ADMIN, and (b) the ReviewRequest is in status READY_FOR_REVIEW. CONTRIBUTOR
// and VIEWER never see the form. The server action enforces both gates again.
const DECISION_ROLES = ["REVIEWER", "ADMIN"] as const;

// ── Visual tokens ────────────────────────────────────────────────────

type Severity = "GREEN" | "YELLOW" | "RED" | "BLACK" | null;

const SEV_RAIL: Record<NonNullable<Severity>, string> = {
  GREEN: "bg-emerald-300",
  YELLOW: "bg-amber-300",
  RED: "bg-rose-400",
  BLACK: "bg-slate-900",
};

const SEV_CHIP: Record<NonNullable<Severity>, string> = {
  GREEN: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  YELLOW: "bg-amber-50 text-amber-800 ring-amber-200",
  RED: "bg-rose-50 text-rose-700 ring-rose-200",
  BLACK: "bg-slate-900 text-white ring-slate-900",
};

const STATUS_CHIP: Record<string, string> = {
  DRAFT: "bg-slate-50 text-slate-600 ring-slate-200",
  READY_FOR_REVIEW: "bg-amber-50 text-amber-800 ring-amber-200",
  DECIDED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

function statusChip(status: string): string {
  return STATUS_CHIP[status] ?? "bg-slate-50 text-slate-600 ring-slate-200";
}

function modeLabel(mode: string): string {
  return REVIEW_MODE_LABEL[mode] ?? humanizeEnum(mode);
}

function pageRangeLabel(
  pageStart: number | null,
  pageEnd: number | null,
): string | null {
  if (!pageStart && !pageEnd) return null;
  if (pageStart && pageEnd && pageEnd !== pageStart) {
    return `pp. ${pageStart}–${pageEnd}`;
  }
  return `p. ${pageStart ?? pageEnd}`;
}

// Shorten "Authority Prefix — Personal Data Protection Law (PDPL)" → "Personal Data Protection Law"
function shortPolicySourceName(name: string): string {
  const parts = name.split(" — ");
  let s = parts.length > 1 ? parts.slice(1).join(" — ").trim() : name;
  s = s.replace(/\s*\([A-Z]{2,8}\)\s*$/, "");
  return s.trim();
}

// AI claim sourceStatus → AI-claim-scoped label. The same word "source
// support" is used elsewhere on the page for review-level deterministic
// grounding (the "N source-grounded" pill), so AI claims must use a label
// that scopes the statement to the AI claim itself and does not imply
// anything about deterministic findings. The underlying enum stays
// reachable via the `title` attribute for auditability.
function aiCitationSupportLabel(sourceStatus: string): string {
  switch (sourceStatus) {
    case "SUPPORTED":
      return "AI citation support: source attached";
    case "PARTIALLY_SUPPORTED":
      return "AI citation support: partial";
    case "NOT_APPLICABLE":
      return "AI citation support: not applicable";
    case "UNSUPPORTED":
    case "SOURCE_REQUIRED":
    default:
      return "AI citation support: none attached";
  }
}

// AI claim confidence (0–1 float) → coarse band for display. The underlying
// numeric value remains in the data; the band keeps the UI calm and avoids
// implying measured certainty beyond what the provider supplied.
function confidenceBand(value: number | null | undefined): {
  label: string;
  numeric: string;
} | null {
  if (typeof value !== "number" || Number.isNaN(value)) return null;
  const clamped = Math.max(0, Math.min(1, value));
  const numeric = clamped.toFixed(2);
  if (clamped >= 0.75) return { label: "High", numeric };
  if (clamped >= 0.4) return { label: "Medium", numeric };
  return { label: "Low", numeric };
}

// ── Icons (unified 1.75 stroke) ──────────────────────────────────────

function IconArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2.5l6 2v5.5c0 3.5-2.5 6.5-6 7.5-3.5-1-6-4-6-7.5V4.5l6-2z" />
      <path d="M7.5 10l1.75 1.75L13 8" />
    </svg>
  );
}
function IconAlert() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2.5l8 14H2l8-14z" />
      <path d="M10 8v4M10 14.5v.5" />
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

// ── Page ──────────────────────────────────────────────────────────────

export default async function ReviewDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { aiReviewError?: string };
}) {
  const user = await requireUser();
  const data = await reviewsService.getReviewWithFindings(user, params.id);
  if (!data) notFound();
  const { review, findings } = data;
  const aiAdvisory = await aiReviewService.getAIAdvisoryForUser(user, review.id);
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
  const aiProviderLabel = aiProviderDisplayName();
  const aiReviewError =
    typeof searchParams?.aiReviewError === "string"
      ? searchParams.aiReviewError
      : null;

  const groundedCount = findings.filter(
    (f) => (citationsByFinding.get(f.id) ?? []).length > 0,
  ).length;
  const escalateCount = findings.filter((f) => f.escalationRequired).length;

  return (
    <section className="space-y-6">
      {/* ── Top status bar ────────────────────────────────────────── */}
      <header className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                {modeLabel(review.mode)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ring-1 ring-inset ${statusChip(review.status)}`}
              >
                {humanizeEnum(review.status)}
              </span>
              {review.riskLevel ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${SEV_CHIP[review.riskLevel]}`}
                >
                  Risk {humanizeEnum(review.riskLevel)}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Advisory · pending human review
              </span>
            </div>
            <h1 className="mt-2 text-[22px] font-semibold tracking-tight text-slate-900">
              {review.title}
            </h1>
            <div className="mt-1 text-[11.5px] text-slate-500">
              Created{" "}
              <time dateTime={new Date(review.createdAt).toISOString()}>
                {new Date(review.createdAt).toLocaleString()}
              </time>
            </div>
          </div>
          <Link
            href={`/reviews/${review.id}/report`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
          >
            View report
            <IconArrow />
          </Link>
        </div>
      </header>

      {/* ── 3-zone workspace ──────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── LEFT · Submitted content ───────────────────────────── */}
        <aside className="lg:col-span-3">
          <div className="sticky top-6 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="border-b border-slate-100 px-4 py-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Submitted content
                </div>
                <div className="mt-0.5 text-[11.5px] text-slate-500">
                  Text under review.
                </div>
              </div>
              <div className="max-h-[60vh] overflow-y-auto px-4 py-4">
                <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-slate-800">
                  {review.inputText}
                </pre>
              </div>
              {review.audience || review.riskTolerance ? (
                <dl className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100 text-[11.5px]">
                  {review.audience ? (
                    <div className="bg-white px-4 py-2.5">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Audience
                      </dt>
                      <dd className="mt-0.5 truncate text-slate-700">
                        {review.audience}
                      </dd>
                    </div>
                  ) : null}
                  {review.riskTolerance ? (
                    <div className="bg-white px-4 py-2.5">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Risk tolerance
                      </dt>
                      <dd className="mt-0.5 truncate text-slate-700">
                        {review.riskTolerance}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
            </div>
          </div>
        </aside>

        {/* ── CENTER · Advisory findings ─────────────────────────── */}
        <div className="space-y-6 lg:col-span-6">
          {/* Analysis action (DRAFT) */}
          {review.status === "DRAFT" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Next step
                </div>
                <div className="mt-0.5 text-[13px] font-medium text-slate-900">
                  Run rule-based analysis · advisory output only.
                </div>
              </div>
              <form action={analyzeReviewAction}>
                <input type="hidden" name="reviewId" value={review.id} />
                <button
                  type="submit"
                  className="group inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-[1px] hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  Run analysis
                  <span className="transition-transform group-hover:translate-x-0.5"><IconArrow /></span>
                </button>
              </form>
            </div>
          ) : null}

          {/* Analysis action (READY_FOR_REVIEW) — supplemental AI */}
          {review.status === "READY_FOR_REVIEW" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 sm:px-5">
              {aiAdvisory ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[12px] font-semibold text-emerald-700">
                  <IconCheck />
                  AI review completed
                </span>
              ) : (
                <form action={runAIReviewAction}>
                  <input type="hidden" name="reviewId" value={review.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-[13px] font-medium text-slate-800 transition-all hover:-translate-y-[1px] hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                  >
                    Run AI review
                    <IconArrow />
                  </button>
                </form>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Supplemental analysis
                </div>
                <div className="mt-0.5 text-[12.5px] text-slate-500">
                  {aiProviderLabel} · advisory output · human final decision required.
                </div>
              </div>
            </div>
          ) : null}

          {aiReviewError ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900 sm:px-5">
              {aiReviewError}
            </div>
          ) : null}

          {aiAdvisory ? (
            <section className="rounded-2xl border border-amber-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="border-b border-amber-100 bg-amber-50/60 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-700">
                      Supplemental analysis
                    </div>
                    <h2 className="mt-0.5 text-[15px] font-semibold text-slate-950">
                      AI advisory output
                    </h2>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-800 ring-1 ring-inset ring-amber-200">
                    Advisory only
                  </span>
                </div>
                <dl className="mt-3 grid gap-2 text-[11.5px] text-slate-600 sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Provider
                    </dt>
                    <dd className="mt-0.5 text-slate-800">
                      {aiAdvisory.providerLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Model
                    </dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {aiAdvisory.promptRun.model}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Prompt version
                    </dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {aiAdvisory.promptRun.promptVersion}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Completed
                    </dt>
                    <dd className="mt-0.5 text-slate-800">
                      <time dateTime={new Date(aiAdvisory.promptRun.createdAt).toISOString()}>
                        {new Date(aiAdvisory.promptRun.createdAt).toLocaleString()}
                      </time>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-4 px-5 py-4 sm:px-6">
                {aiAdvisory.promptRun.executiveSummary ? (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Executive summary
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-700">
                      {aiAdvisory.promptRun.executiveSummary}
                    </p>
                  </div>
                ) : null}

                {aiAdvisory.promptRun.questionsForReviewer.length > 0 ? (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Reviewer questions
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-slate-700 marker:text-slate-400">
                      {aiAdvisory.promptRun.questionsForReviewer.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {aiAdvisory.claims.length > 0 ? (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Advisory summary
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                      Citation support below is scoped to the AI claim only.
                      Deterministic findings below remain the main
                      source-grounded layer.
                    </p>
                    <ul className="mt-2 space-y-2">
                      {aiAdvisory.claims.map((claim) => {
                        const band = confidenceBand(claim.confidence);
                        return (
                          <li
                            key={claim.id}
                            className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                          >
                            <div className="text-[13px] leading-relaxed text-slate-800">
                              {claim.text}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                              <span>{humanizeEnum(claim.claimType)}</span>
                              <span>·</span>
                              <span
                                title={`Underlying AI sourceStatus: ${claim.sourceStatus}`}
                              >
                                {aiCitationSupportLabel(claim.sourceStatus)}
                              </span>
                              {band ? (
                                <>
                                  <span>·</span>
                                  <span
                                    title={`Provider-reported confidence ${band.numeric}`}
                                    className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-600 ring-1 ring-inset ring-slate-200"
                                  >
                                    Confidence {band.label}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                {aiAdvisory.findings.length > 0 ? (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Supplemental advisory findings
                    </div>
                    <ul className="mt-2 space-y-3">
                      {aiAdvisory.findings.map(({ finding, recommendations }) => {
                        const cites = citationsByFinding.get(finding.id) ?? [];
                        return (
                          <li
                            key={finding.id}
                            className="rounded-lg border border-slate-200 bg-white px-3.5 py-3"
                          >
                            <div className="text-[13.5px] font-semibold text-slate-900">
                              {finding.title}
                            </div>
                            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                              {finding.explanation}
                            </p>
                            {recommendations.length > 0 ? (
                              <ul className="mt-2 space-y-2 text-[12.5px] leading-relaxed text-slate-600">
                                {recommendations.map((rec) => (
                                  <li key={rec.id}>
                                    <div>{rec.action}</div>
                                    {rec.saferWording ? (
                                      <div className="mt-1.5 rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2">
                                        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                                          Suggested wording for reviewer consideration
                                        </div>
                                        <p className="mt-1 text-[12.5px] italic leading-relaxed text-slate-700">
                                          “{rec.saferWording}”
                                        </p>
                                      </div>
                                    ) : null}
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                            {cites.length > 0 ? (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {cites.map((citation) => (
                                  <span
                                    key={citation.id}
                                    className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200"
                                  >
                                    {citation.unit.unitKey}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                {aiAdvisory.claims.length === 0 && aiAdvisory.findings.length === 0 ? (
                  <p className="text-[13px] leading-relaxed text-slate-600">
                    AI advisory provider completed. No additional persisted advisory items were returned.
                  </p>
                ) : null}

                {aiAdvisory.promptRun.boundaryNotice ? (
                  <div className="rounded-md border border-amber-200 bg-amber-50/60 px-3 py-2">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                      Boundary notice
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-amber-900">
                      {aiAdvisory.promptRun.boundaryNotice}
                    </p>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Advisory findings */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Advisory findings
                </div>
                <div className="mt-0.5 text-[14px] font-semibold text-slate-900">
                  {findings.length}{" "}
                  {findings.length === 1 ? "finding" : "findings"}
                  <span className="ml-1 font-normal text-slate-500">
                    · pending human review
                  </span>
                </div>
              </div>
              {findings.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  {groundedCount > 0 ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      {groundedCount} source-grounded
                    </span>
                  ) : null}
                  {escalateCount > 0 ? (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 font-medium uppercase tracking-wider text-rose-700 ring-1 ring-inset ring-rose-200">
                      {escalateCount} escalate
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            {findings.length === 0 ? (
              <div className="px-5 py-10 text-center sm:px-6">
                <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-200">
                  <IconCheck />
                </div>
                <div className="mt-3 text-[14px] font-semibold text-slate-900">
                  {review.status === "DRAFT"
                    ? "No analysis run yet."
                    : "No risky patterns detected."}
                </div>
                <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-slate-500">
                  {review.status === "DRAFT"
                    ? "Run analysis to generate advisory findings."
                    : "A human reviewer can still record an internal decision."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {findings.map((f) => {
                  const cites = citationsByFinding.get(f.id) ?? [];
                  const rail = f.severity ? SEV_RAIL[f.severity] : "bg-slate-200";
                  const metadata = parseFindingMetadata(f.metadata);
                  const activeTags = metadata
                    ? TAG_LABELS.filter(({ key }) => metadata.tags[key])
                    : [];
                  return (
                    <li key={f.id} className="relative px-5 py-5 sm:px-6">
                      <span aria-hidden="true" className={`absolute left-0 top-5 bottom-5 w-[3px] rounded-full ${rail}`} />
                      <div className="flex flex-wrap items-center gap-2">
                        {f.severity ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${SEV_CHIP[f.severity]}`}
                          >
                            {f.severity}
                          </span>
                        ) : null}
                        <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-600 ring-1 ring-inset ring-slate-200">
                          {riskCategoryLabel(f.category)}
                        </span>
                        {f.escalationRequired ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-700 ring-1 ring-inset ring-rose-200">
                            <IconAlert />
                            Escalate
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-slate-900">
                        {f.title}
                      </h3>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-slate-600">
                        {f.explanation}
                      </p>

                      {f.evidence ? (
                        <figure className="mt-4">
                          <figcaption className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                            Matched text
                          </figcaption>
                          <blockquote className="mt-1.5 rounded-md border-l-2 border-slate-300 bg-slate-50/80 px-3.5 py-2.5 text-[13px] italic leading-relaxed text-slate-700">
                            “{f.evidence}”
                          </blockquote>
                        </figure>
                      ) : null}

                      {metadata ? (
                        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-3">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                            Why this was flagged
                          </div>
                          {metadata.detectedSignals.length > 0 ? (
                            <div className="mt-2">
                              <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                Detected signals
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {metadata.detectedSignals.map((s, i) => (
                                  <span
                                    key={`${s}-${i}`}
                                    className="rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-700 ring-1 ring-inset ring-slate-200"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : null}
                          {activeTags.length > 0 ? (
                            <div className="mt-3">
                              <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                Rule-derived tags
                              </div>
                              <ul className="mt-1.5 grid gap-x-3 gap-y-1 text-[12px] leading-relaxed text-slate-700 sm:grid-cols-2">
                                {activeTags.map(({ key, label }) => (
                                  <li key={key} className="flex items-start gap-1.5">
                                    <span
                                      aria-hidden="true"
                                      className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
                                    />
                                    <span>{label}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                          {metadata.reviewerFocus.length > 0 ? (
                            <div className="mt-3">
                              <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                Reviewer focus
                              </div>
                              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[12px] leading-relaxed text-slate-700 marker:text-slate-400">
                                {metadata.reviewerFocus.map((item, i) => (
                                  <li key={`${item}-${i}`}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                            Rule-derived tags only. Not a risk score and not a
                            compliance attestation.
                          </p>
                        </div>
                      ) : null}

                      {cites.length > 0 ? (
                        <div className="mt-4">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                            Primary source units
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                            Directly supporting this finding. Required context
                            and related source units are not rendered
                            separately yet.
                          </p>
                          <ul className="mt-2 space-y-2">
                            {cites.map((c) => {
                              const sourceName = shortPolicySourceName(
                                c.policySource.name,
                              );
                              const pages = pageRangeLabel(
                                c.unit.pageStart,
                                c.unit.pageEnd,
                              );
                              return (
                                <li
                                  key={c.id}
                                  className="group relative rounded-lg border border-slate-200 bg-white px-3.5 py-2.5"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-slate-700">
                                      <span className="font-semibold text-slate-900">
                                        {sourceName}
                                      </span>
                                      <span className="text-slate-400"> · </span>
                                      <span className="cursor-help font-medium text-slate-900 underline decoration-dotted decoration-slate-400 underline-offset-4">
                                        {c.unit.unitLabel}
                                      </span>
                                      <span className="text-slate-400"> — </span>
                                      <span>{c.unit.title}</span>
                                      {pages ? (
                                        <span className="ml-1 text-[11.5px] text-slate-500">
                                          ({pages})
                                        </span>
                                      ) : null}
                                    </div>
                                    <span
                                      title="Retrieval/citation eligibility only"
                                      className="hidden shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200 sm:inline-flex"
                                    >
                                      Approved
                                    </span>
                                  </div>
                                  {c.quote ? (
                                    <blockquote className="mt-2 rounded-md border-l-2 border-slate-300 bg-slate-50/70 px-3 py-1.5 text-[12.5px] italic leading-relaxed text-slate-700">
                                      “{c.quote}”
                                    </blockquote>
                                  ) : null}
                                  {c.relevanceNote ? (
                                    <p className="mt-1.5 text-[12px] leading-relaxed text-slate-600">
                                      <span className="font-semibold text-slate-700">
                                        Why this source unit:
                                      </span>{" "}
                                      {c.relevanceNote}
                                    </p>
                                  ) : null}
                                  {/* Hover-citation surface: the exact, human-
                                      verified regulation wording. Hidden until
                                      hover so the list stays scannable. */}
                                  <div className="pointer-events-none absolute left-3.5 right-3.5 top-full z-20 mt-1 hidden max-h-72 overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-[12.5px] leading-relaxed text-slate-700 shadow-xl group-hover:block">
                                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                      {c.unit.unitLabel} · verbatim text
                                    </div>
                                    {c.unit.text}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* ── RIGHT · Decision / Source summary / Boundary ───────── */}
        <aside className="lg:col-span-3">
          <div className="sticky top-6 space-y-4">
            {/* Source evidence summary */}
            {findings.length > 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Source evidence
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      Findings
                    </dt>
                    <dd
                      className="mt-0.5 text-[20px] font-semibold tracking-tight text-slate-900"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {findings.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-medium uppercase tracking-wider text-emerald-700">
                      Source-grounded
                    </dt>
                    <dd
                      className="mt-0.5 text-[20px] font-semibold tracking-tight text-slate-900"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {groundedCount}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">
                  Source approval controls retrieval and citation eligibility only.
                </p>
              </div>
            ) : null}

            {/* Human decision panel */}
            {canDecide ? (
              <div className="rounded-2xl border border-slate-300 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
                    <IconShield />
                  </span>
                  <div>
                    <div className="text-[12.5px] font-semibold text-slate-900">
                      Human decision
                    </div>
                    <div className="text-[11px] text-slate-500">
                      REVIEWER · ADMIN only
                    </div>
                  </div>
                </div>
                <div className="px-4 py-4">
                  <ApprovalDecisionForm
                    reviewRequestId={review.id}
                    riskLevel={review.riskLevel}
                  />
                </div>
              </div>
            ) : null}

            {/* Recorded decision */}
            {decisions.length > 0 ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center gap-2.5 border-b border-emerald-100 px-4 py-3">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <IconCheck />
                  </span>
                  <div>
                    <div className="text-[12.5px] font-semibold text-slate-900">
                      Recorded decision
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Final internal decision · audit-trailed
                    </div>
                  </div>
                </div>
                <ul className="divide-y divide-emerald-100 px-4">
                  {decisions.map((d) => (
                    <li key={d.id} className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-semibold text-slate-900">
                          {FINAL_DECISION_LABEL[d.decision]}
                        </span>
                        <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-600 ring-1 ring-inset ring-slate-200">
                          {d.decision}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        Recorded{" "}
                        <time dateTime={new Date(d.createdAt).toISOString()}>
                          {new Date(d.createdAt).toLocaleString()}
                        </time>
                      </div>
                      {d.comment ? (
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-700">
                          {d.comment}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Advisory boundary */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
              <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-slate-400" />
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Advisory boundary
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-600">
                Advisory findings only. A human reviewer records the final
                internal decision. Trust Gate does not publish, send, file, or
                authorize use.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
