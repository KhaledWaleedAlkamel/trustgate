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
  GREEN: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
  YELLOW: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  RED: "bg-rose-400/10 text-rose-300 ring-rose-400/20",
  BLACK: "border border-white/15 bg-slate-900 text-white",
};

const STATUS_CHIP: Record<string, string> = {
  DRAFT: "bg-white/5 text-slate-300 ring-white/10",
  READY_FOR_REVIEW: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  DECIDED: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
};

function statusChip(status: string): string {
  return STATUS_CHIP[status] ?? "bg-white/5 text-slate-300 ring-white/10";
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
// Direction-neutral disclosure chevron: points down when closed, rotates up
// on open (handled by .tg-disclosure-chevron in globals.css). No left/right
// orientation, so it mirrors safely under RTL.
function IconChevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="tg-disclosure-chevron h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 7.5l5 5 5-5" />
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
    <section className="space-y-8">
      {/* ── Top status bar ────────────────────────────────────────── */}
      <header className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {modeLabel(review.mode)}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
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
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Advisory · pending human review
              </span>
            </div>
            <h1 className="mt-2 text-[22px] font-semibold tracking-tight text-white" dir="auto">
              {review.title}
            </h1>
            <div className="mt-1 text-[11.5px] text-slate-400">
              Created{" "}
              <time dateTime={new Date(review.createdAt).toISOString()}>
                {new Date(review.createdAt).toLocaleString()}
              </time>
            </div>
          </div>
          <Link
            href={`/reviews/${review.id}/report`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-slate-200 transition-colors hover:border-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
          >
            View report
            <IconArrow />
          </Link>
        </div>
      </header>

      {/* ── 3-zone workspace ──────────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* ── LEFT · Submitted content ───────────────────────────── */}
        <aside className="lg:col-span-3">
          <div className="sticky top-6 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="border-b border-white/10 px-4 py-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Submitted content
                </div>
                <div className="mt-0.5 text-[11.5px] text-slate-400">
                  Text under review.
                </div>
              </div>
              <div className="max-h-[60vh] overflow-y-auto px-4 py-4">
                <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-slate-100" dir="auto">
                  {review.inputText}
                </pre>
              </div>
              {review.audience || review.riskTolerance ? (
                <dl className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 text-[11.5px]">
                  {review.audience ? (
                    <div className="bg-white/[0.03] px-4 py-2.5">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        Audience
                      </dt>
                      <dd className="mt-0.5 truncate text-slate-200">
                        {review.audience}
                      </dd>
                    </div>
                  ) : null}
                  {review.riskTolerance ? (
                    <div className="bg-white/[0.03] px-4 py-2.5">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        Risk tolerance
                      </dt>
                      <dd className="mt-0.5 truncate text-slate-200">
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
        <div className="space-y-8 lg:col-span-6">
          {/* Analysis action (DRAFT) */}
          {review.status === "DRAFT" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Next step
                </div>
                <div className="mt-0.5 text-[13px] font-medium text-white">
                  Run rule-based analysis · advisory output only.
                </div>
              </div>
              <form action={analyzeReviewAction}>
                <input type="hidden" name="reviewId" value={review.id} />
                <button
                  type="submit"
                  className="tg-btn-primary group inline-flex items-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-[1px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  Run analysis
                  <span className="transition-transform group-hover:translate-x-0.5"><IconArrow /></span>
                </button>
              </form>
            </div>
          ) : null}

          {/* Analysis action (READY_FOR_REVIEW) — supplemental AI */}
          {review.status === "READY_FOR_REVIEW" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 sm:px-5">
              {aiAdvisory ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[12px] font-semibold text-emerald-300">
                  <IconCheck />
                  AI review completed
                </span>
              ) : (
                <form action={runAIReviewAction}>
                  <input type="hidden" name="reviewId" value={review.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-4 py-2 text-[13px] font-medium text-slate-200 transition-all hover:-translate-y-[1px] hover:border-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                  >
                    Run AI review
                    <IconArrow />
                  </button>
                </form>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Supplemental analysis
                </div>
                <div className="mt-0.5 text-[12.5px] text-slate-400">
                  {aiProviderLabel} · advisory output · human final decision required.
                </div>
              </div>
            </div>
          ) : null}

          {aiReviewError ? (
            <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-[13px] leading-relaxed text-amber-300 sm:px-5">
              {aiReviewError}
            </div>
          ) : null}

          {aiAdvisory ? (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="border-b border-white/10 px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Supplemental analysis
                    </div>
                    <h2 className="mt-0.5 text-[15px] font-semibold text-white">
                      AI advisory output
                    </h2>
                  </div>
                  <span className="rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300 ring-1 ring-inset ring-white/10">
                    Advisory only
                  </span>
                </div>
                <dl className="mt-3 grid gap-2 text-[11.5px] text-slate-300 sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Provider
                    </dt>
                    <dd className="mt-0.5 text-slate-100">
                      {aiAdvisory.providerLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Model
                    </dt>
                    <dd className="mt-0.5 font-mono text-slate-100">
                      {aiAdvisory.promptRun.model}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Prompt version
                    </dt>
                    <dd className="mt-0.5 font-mono text-slate-100">
                      {aiAdvisory.promptRun.promptVersion}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Completed
                    </dt>
                    <dd className="mt-0.5 text-slate-100">
                      <time dateTime={new Date(aiAdvisory.promptRun.createdAt).toISOString()}>
                        {new Date(aiAdvisory.promptRun.createdAt).toLocaleString()}
                      </time>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-6 px-5 py-5 sm:px-6">
                {aiAdvisory.promptRun.executiveSummary ? (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Executive summary
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                      {aiAdvisory.promptRun.executiveSummary}
                    </p>
                  </div>
                ) : null}

                {aiAdvisory.promptRun.questionsForReviewer.length > 0 ? (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Reviewer questions
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 ps-5 text-[13px] leading-relaxed text-slate-200 marker:text-slate-400">
                      {aiAdvisory.promptRun.questionsForReviewer.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {aiAdvisory.claims.length > 0 ? (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Advisory summary
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-slate-400">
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
                            className="rounded-lg bg-white/[0.05] px-3.5 py-2.5"
                          >
                            <div className="text-[13px] leading-relaxed text-slate-100">
                              {claim.text}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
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
                                    className="rounded-full bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 ring-1 ring-inset ring-white/10"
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
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Supplemental advisory findings
                    </div>
                    <ul className="mt-2 space-y-3">
                      {aiAdvisory.findings.map(({ finding, recommendations }) => {
                        const cites = citationsByFinding.get(finding.id) ?? [];
                        return (
                          <li
                            key={finding.id}
                            className="rounded-lg bg-white/[0.04] px-3.5 py-3"
                          >
                            <div className="text-[13.5px] font-semibold text-white">
                              {finding.title}
                            </div>
                            <p className="mt-1 text-[13px] leading-relaxed text-slate-300">
                              {finding.explanation}
                            </p>
                            {recommendations.length > 0 ? (
                              <ul className="mt-2 space-y-2 text-[12.5px] leading-relaxed text-slate-300">
                                {recommendations.map((rec) => (
                                  <li key={rec.id}>
                                    <div>{rec.action}</div>
                                    {rec.saferWording ? (
                                      <div className="mt-2 rounded-md bg-white/[0.07] px-3 py-2.5">
                                        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                                          Suggested wording for reviewer consideration
                                        </div>
                                        <p className="mt-1 text-[12.5px] italic leading-relaxed text-slate-200">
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
                                    className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 ring-1 ring-inset ring-white/10"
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
                  <p className="text-[13px] leading-relaxed text-slate-300">
                    AI advisory provider completed. No additional persisted advisory items were returned.
                  </p>
                ) : null}

                {aiAdvisory.promptRun.boundaryNotice ? (
                  <div className="rounded-md bg-white/[0.04] px-3 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Boundary notice
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                      {aiAdvisory.promptRun.boundaryNotice}
                    </p>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Advisory findings */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Advisory findings
                </div>
                <div className="mt-0.5 text-[14px] font-semibold text-white">
                  {findings.length}{" "}
                  {findings.length === 1 ? "finding" : "findings"}
                  <span className="ms-1 font-normal text-slate-400">
                    · pending human review
                  </span>
                </div>
              </div>
              {findings.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  {groundedCount > 0 ? (
                    <span className="rounded-full bg-white/5 px-2 py-0.5 font-medium uppercase tracking-wider text-slate-300 ring-1 ring-inset ring-white/10">
                      {groundedCount} source-grounded
                    </span>
                  ) : null}
                  {escalateCount > 0 ? (
                    <span className="rounded-full bg-rose-400/10 px-2 py-0.5 font-medium uppercase tracking-wider text-rose-300 ring-1 ring-inset ring-rose-400/20">
                      {escalateCount} escalate
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            {findings.length === 0 ? (
              <div className="px-5 py-10 text-center sm:px-6">
                <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-slate-400 ring-1 ring-inset ring-white/10">
                  <IconCheck />
                </div>
                <div className="mt-3 text-[14px] font-semibold text-white">
                  {review.status === "DRAFT"
                    ? "No analysis run yet."
                    : "No risky patterns detected."}
                </div>
                <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-slate-400">
                  {review.status === "DRAFT"
                    ? "Run analysis to generate advisory findings."
                    : "A human reviewer can still record an internal decision."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/10">
                {findings.map((f) => {
                  const cites = citationsByFinding.get(f.id) ?? [];
                  const rail = f.severity ? SEV_RAIL[f.severity] : "bg-slate-200";
                  const metadata = parseFindingMetadata(f.metadata);
                  const activeTags = metadata
                    ? TAG_LABELS.filter(({ key }) => metadata.tags[key])
                    : [];
                  const signalCount = metadata?.detectedSignals.length ?? 0;
                  return (
                    <li key={f.id} className="relative px-5 py-5 sm:px-6">
                      <span aria-hidden="true" className={`absolute start-0 top-5 bottom-5 w-[3px] rounded-full ${rail}`} />
                      <div className="flex flex-wrap items-center gap-2">
                        {f.severity ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${SEV_CHIP[f.severity]}`}
                          >
                            {f.severity}
                          </span>
                        ) : null}
                        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 ring-1 ring-inset ring-white/10">
                          {riskCategoryLabel(f.category)}
                        </span>
                        {f.escalationRequired ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-300 ring-1 ring-inset ring-rose-400/20">
                            <IconAlert />
                            Escalate
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-white">
                        {f.title}
                      </h3>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-slate-300">
                        {f.explanation}
                      </p>

                      {f.evidence ? (
                        <figure className="mt-4">
                          <figcaption className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                            Matched text
                          </figcaption>
                          <blockquote className="mt-1.5 rounded-md border-s-2 border-white/15 bg-white/5 px-3.5 py-2.5 text-[13px] italic leading-relaxed text-slate-200">
                            “{f.evidence}”
                          </blockquote>
                        </figure>
                      ) : null}

                      {metadata ? (
                        <details className="tg-disclosure mt-4 overflow-hidden rounded-lg bg-white/[0.05]">
                          <summary className="flex select-none items-center gap-2 px-3.5 py-2.5 transition-colors hover:bg-white/[0.03]">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                              Why this was flagged
                            </span>
                            {signalCount > 0 ? (
                              <span className="rounded-full bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-slate-400 ring-1 ring-inset ring-white/10">
                                {signalCount} {signalCount === 1 ? "signal" : "signals"}
                              </span>
                            ) : null}
                            <span aria-hidden="true" className="ms-auto text-slate-400">
                              <IconChevron />
                            </span>
                          </summary>
                          <div className="tg-disclosure-body space-y-3 border-t border-white/5 px-3.5 pb-3 pt-3">
                            {metadata.detectedSignals.length > 0 ? (
                              <div>
                                <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                  Detected signals
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {metadata.detectedSignals.map((s, i) => (
                                    <span
                                      key={`${s}-${i}`}
                                      className="rounded-full bg-white/[0.03] px-2 py-0.5 text-[11px] text-slate-200 ring-1 ring-inset ring-white/10"
                                    >
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                            {activeTags.length > 0 ? (
                              <div>
                                <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                  Rule-derived tags
                                </div>
                                <ul className="mt-1.5 grid gap-x-3 gap-y-1 text-[12px] leading-relaxed text-slate-200 sm:grid-cols-2">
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
                              <div>
                                <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                  Reviewer focus
                                </div>
                                <ul className="mt-1.5 list-disc space-y-0.5 ps-5 text-[12px] leading-relaxed text-slate-200 marker:text-slate-400">
                                  {metadata.reviewerFocus.map((item, i) => (
                                    <li key={`${item}-${i}`}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            ) : null}
                            <p className="text-[11px] leading-relaxed text-slate-400">
                              Rule-derived tags only. Not a risk score and not a
                              compliance attestation.
                            </p>
                          </div>
                        </details>
                      ) : null}

                      {cites.length > 0 ? (
                        <details className="tg-disclosure mt-4 overflow-hidden rounded-lg bg-white/[0.04]">
                          <summary className="flex select-none items-center gap-2 px-3.5 py-2.5 transition-colors hover:bg-white/[0.03]">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                              Primary source units
                            </span>
                            <span className="rounded-full bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-slate-400 ring-1 ring-inset ring-white/10">
                              {cites.length} cited
                            </span>
                            <span aria-hidden="true" className="ms-auto text-slate-400">
                              <IconChevron />
                            </span>
                          </summary>
                          <div className="tg-disclosure-body border-t border-white/5 px-3.5 pb-3 pt-3">
                          <p className="text-[11px] leading-relaxed text-slate-400">
                            Directly supporting this finding · all approved for
                            retrieval. Required context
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
                                  className="group relative rounded-lg bg-white/[0.04] px-3.5 py-2.5"
                                >
                                  <div className="text-[13px] leading-relaxed text-slate-200">
                                    <span className="font-semibold text-white">
                                      {sourceName}
                                    </span>
                                    <span className="text-slate-500"> · </span>
                                    <span className="cursor-help font-medium text-white underline decoration-dotted decoration-slate-400 underline-offset-4">
                                      {c.unit.unitLabel}
                                    </span>
                                    <span className="text-slate-500"> — </span>
                                    <span>{c.unit.title}</span>
                                    {pages ? (
                                      <span className="ms-1 text-[11.5px] text-slate-400">
                                        ({pages})
                                      </span>
                                    ) : null}
                                  </div>
                                  {c.quote ? (
                                    <blockquote className="mt-2 rounded-md border-s-2 border-white/15 bg-white/5 px-3 py-1.5 text-[12.5px] italic leading-relaxed text-slate-200">
                                      “{c.quote}”
                                    </blockquote>
                                  ) : null}
                                  {c.relevanceNote ? (
                                    <p className="mt-1.5 text-[12px] leading-relaxed text-slate-300">
                                      <span className="font-semibold text-slate-200">
                                        Why this source unit:
                                      </span>{" "}
                                      {c.relevanceNote}
                                    </p>
                                  ) : null}
                                  {/* Hover-citation surface: the exact, human-
                                      verified regulation wording. Hidden until
                                      hover so the list stays scannable. */}
                                  <div className="pointer-events-none absolute start-3.5 end-3.5 top-full z-20 mt-1 hidden max-h-72 overflow-auto rounded-lg border border-white/10 bg-slate-900 p-3 text-[12.5px] leading-relaxed text-slate-200 shadow-xl group-hover:block">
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
                        </details>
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
          <div className="sticky top-6 space-y-6">
            {/* Source evidence summary */}
            {findings.length > 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Source evidence
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      Findings
                    </dt>
                    <dd
                      className="mt-0.5 text-[20px] font-semibold tracking-tight text-white"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {findings.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      Source-grounded
                    </dt>
                    <dd
                      className="mt-0.5 text-[20px] font-semibold tracking-tight text-white"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {groundedCount}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
                  Source approval controls retrieval and citation eligibility only.
                </p>
              </div>
            ) : null}

            {/* Human decision panel */}
            {canDecide ? (
              <div className="rounded-2xl border border-white/15 bg-white/[0.03] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
                    <IconShield />
                  </span>
                  <div>
                    <div className="text-[12.5px] font-semibold text-white">
                      Human decision
                    </div>
                    <div className="text-[11px] text-slate-400">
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
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/20">
                    <IconCheck />
                  </span>
                  <div>
                    <div className="text-[12.5px] font-semibold text-white">
                      Recorded decision
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Final internal decision · audit-trailed
                    </div>
                  </div>
                </div>
                <ul className="divide-y divide-white/10 px-4">
                  {decisions.map((d) => (
                    <li key={d.id} className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-semibold text-white">
                          {FINAL_DECISION_LABEL[d.decision]}
                        </span>
                        <span className="rounded-full bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 ring-1 ring-inset ring-white/10">
                          {d.decision}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Recorded{" "}
                        <time dateTime={new Date(d.createdAt).toISOString()}>
                          {new Date(d.createdAt).toLocaleString()}
                        </time>
                      </div>
                      {d.comment ? (
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-200">
                          {d.comment}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Advisory boundary */}
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <span aria-hidden="true" className="absolute start-0 top-0 h-full w-[3px] bg-slate-400" />
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Advisory boundary
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-300">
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
