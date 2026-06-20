import Link from "next/link";
import { makeDbSemanticRetrieval } from "@/features/sources/ingestion/prismaRepositories";
import { runGroundedReview } from "@/features/sources/groundedReview";
import { defaultAIProvider } from "@/features/ai-review/provider";
import type { AIReviewOutput } from "@/features/ai-review/schemas";
import type {
  RetrievalBundle,
  RetrievedUnit,
  SemanticRetrievalService,
} from "@/features/sources/semanticRetrieval";
import {
  SEMANTIC_BUNDLE_K,
  SEMANTIC_RELEVANCE_FLOOR,
} from "@/lib/sources/retrievalConfig";
import { createReviewFromDemoAction } from "@/features/reviews/actions";
import { RunAIReviewButton } from "@/components/review/RunAIReviewButton";
import { getLocale } from "@/lib/i18n/locale";
import { t, type Locale } from "@/lib/i18n/strings";

export const dynamic = "force-dynamic";

// DEMO_ORGANIZATION_ID — the dev-session org the semantic units are seeded under.
const DEMO_ORG_ID = "dev-org-1";

let semanticPromise: Promise<SemanticRetrievalService> | null = null;
function getSemanticEngine() {
  return (semanticPromise ??= makeDbSemanticRetrieval());
}

// Longer, realistic ad/announcement samples — each crafted to exercise a
// different concern (consent, partner sharing, cross-border transfer, purpose
// change, retention, automated AI decisions, absolute compliance claims).
const EXAMPLES: { title: string; text: string }[] = [
  {
    title: "Loyalty program data grab",
    text: "To celebrate our new loyalty program, we will automatically enroll every customer and collect your full name, national ID, phone number, and location history so we can email you tailored advertising offers, share and sell your personal data to our partner companies, and transfer all of it to servers outside the Kingdom — and we guarantee our platform is 100% secure and fully compliant with all regulations.",
  },
  {
    title: "Auto-enroll marketing emails",
    text: "Starting next week, all existing and new customers will automatically receive our promotional emails and SMS messages about exclusive deals. There is no need to opt in — we will use the contact details you already gave us at checkout to send you marketing offers several times a week.",
  },
  {
    title: "Sharing data with partners",
    text: "As part of our new partnership program, we may share and provide your personal data, order history, and contact details to selected partners and third-party advertisers so they can send you offers tailored to your interests.",
  },
  {
    title: "Transfer outside the Kingdom",
    text: "To improve performance, we will transfer and store all customer personal data, including payment information, on servers located outside the Kingdom, and our overseas processors may access this information at any time without further notice.",
  },
  {
    title: "Repurposing collected data",
    text: "We will use the customer personal data we originally collected to fulfil delivery in order to also build marketing profiles, run analytics, and generate partner recommendations — beyond the purposes for which it was first collected.",
  },
  {
    title: "Keeping data forever",
    text: "We keep your personal data indefinitely. Even if you ask us to delete your account, we will retain your information forever so we can keep improving our services and contact you about future promotions.",
  },
  {
    title: "AI decides, no human review",
    text: "Our new AI assistant automatically makes the final decision about your loan eligibility using your personal data, with no human review, and we are unable to explain how the AI reaches its conclusions.",
  },
  {
    title: "Absolute compliance claim",
    text: "Shop with total confidence: our platform is fully compliant with all data-protection laws, completely secure, and certified, so your personal information can never be misused or exposed.",
  },
];

const ROLE_TAG: Record<string, string> = {
  PRIMARY: "bg-white text-slate-900",
  CONTEXT: "tg-sev-yellow",
  RELATED: "border border-white/10 bg-white/[0.03] text-slate-400",
};
const ROLE_LABEL: Record<string, string> = {
  PRIMARY: "Primary",
  CONTEXT: "Context",
  RELATED: "Related",
};
const ROLE_DOT: Record<string, string> = {
  PRIMARY: "bg-white",
  CONTEXT: "bg-amber-300",
  RELATED: "bg-slate-500",
};

const SEVERITY_STYLE: Record<string, string> = {
  GREEN: "tg-sev-green",
  YELLOW: "tg-sev-yellow",
  RED: "tg-sev-red",
  BLACK: "border border-white/15 bg-slate-900 text-white",
};

// One retrieved article as a COMPACT chip: just the document name + article
// number. The full article text is hidden until hover/focus, so a page with many
// citations stays scannable instead of becoming a wall of text. The popover is
// rendered inside a non-clipping wrap container (see CardRail) so it isn't cut
// off the way an absolute popover would be inside an overflow scroll rail.
function ArticleChip({ unit, topScore }: { unit: RetrievedUnit; topScore: number }) {
  const relative = topScore > 0 ? Math.round((unit.score / topScore) * 100) : 0;
  return (
    <div className="group relative inline-block">
      <span
        tabIndex={0}
        className="inline-flex cursor-help items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[12.5px] text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.07] focus:outline-none focus-visible:border-white/30"
      >
        <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${ROLE_DOT[unit.role] ?? ROLE_DOT.RELATED}`} />
        <span className="font-medium text-white" dir="auto">{unit.sourceName}</span>
        <span aria-hidden className="text-slate-500">·</span>
        <span className="font-semibold text-white">{unit.unitLabel}</span>
      </span>
      {/* Hover/focus popover with the article text. `pt-2` bridges the gap to the
          chip so moving the cursor into the popover keeps it open and scrollable. */}
      <div className="absolute start-0 top-full z-50 hidden pt-2 group-hover:block group-focus-within:block">
        <div className="w-[min(380px,85vw)] rounded-xl border border-white/10 bg-slate-900/95 p-3.5 text-start shadow-2xl backdrop-blur">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            <span className="text-slate-200" dir="auto">{unit.sourceName} · {unit.unitLabel}</span>
            <span className="ms-auto shrink-0 rounded-full bg-white/5 px-1.5 py-0.5 text-slate-300 ring-1 ring-inset ring-white/10">
              {ROLE_LABEL[unit.role] ?? "Related"} · {relative}%
            </span>
          </div>
          {unit.title ? (
            <div className="mt-1.5 text-[13px] font-semibold text-white" dir="auto">{unit.title}</div>
          ) : null}
          <p className="mt-1.5 max-h-60 overflow-y-auto text-[12.5px] leading-relaxed text-slate-300" dir="auto">
            {unit.text}
          </p>
        </div>
      </div>
    </div>
  );
}

function CardRail({ title, units, topScore }: { title: string; units: RetrievedUnit[]; topScore: number }) {
  if (units.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
        {title} <span className="text-slate-600">({units.length})</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {units.map((u) => (
          <ArticleChip key={`${u.role}-${u.unitKey}`} unit={u} topScore={topScore} />
        ))}
      </div>
    </div>
  );
}

// At-a-glance outcome derived from the finding severities. Wording stays
// advisory — it never asserts compliance/approval.
function advisoryOutcome(findings: AIReviewOutput["findings"]) {
  const rank: Record<string, number> = { GREEN: 0, YELLOW: 1, RED: 2, BLACK: 3 };
  const max = findings.reduce((m, f) => Math.max(m, rank[f.severity] ?? 0), -1);
  if (max >= 2) return { key: "review.outcome.concerns", en: "Concerns to review", badge: "tg-sev-red" };
  if (max === 1) return { key: "review.outcome.weigh", en: "Points to weigh", badge: "tg-sev-yellow" };
  return { key: "review.outcome.none", en: "No specific concerns", badge: "tg-sev-green" };
}

// AI advisory — the primary outcome of a review, presented as a prominent card
// so it reads as the hero of the page rather than as plain body text.
function FindingsBlock({ output, locale }: { output: AIReviewOutput; locale: Locale }) {
  const outcome = advisoryOutcome(output.findings);
  return (
    <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/[0.04] shadow-[0_18px_50px_-24px_rgba(2,6,23,0.85)]">
      {/* Header: names the advisory + the at-a-glance outcome + human-decision boundary */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span aria-hidden className="h-2 w-2 rounded-full bg-cyan-400" />
          <span className="text-[13px] font-semibold tracking-tight text-white">
            {t(locale, "review.advisory", "AI advisory")}
          </span>
          <span className="text-[11px] text-slate-500">
            {t(locale, "review.pendingHuman", "· pending human decision")}
          </span>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] ${outcome.badge}`}>
          {t(locale, outcome.key, outcome.en)}
        </span>
      </div>

      {/* Body: the executive summary is the hero text */}
      <div className="space-y-4 px-5 py-5">
        <p className="max-w-3xl text-[15.5px] leading-[1.6] text-slate-100" dir="auto">
          {output.executiveSummary}
        </p>

        {output.questionsForReviewer.length > 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              {t(locale, "review.reviewerQuestions", "Questions for the reviewer")}
            </div>
            <ul className="mt-2 list-disc space-y-1 ps-5 text-[12.5px] leading-relaxed text-slate-300 marker:text-slate-500">
              {output.questionsForReviewer.map((qn, i) => (
                <li key={i} dir="auto">{qn}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {output.findings.length > 0 ? (
          <div className="space-y-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              {t(locale, "review.findings", "Findings")}{" "}
              <span className="text-slate-600">({output.findings.length})</span>
            </div>
            <div className="tg-scroll-rail flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 pt-1">
              {output.findings.map((f, i) => {
          const rec = output.recommendations.find((r) => r.findingTitle === f.title);
          return (
            <div key={i} className="tg-hover-lift flex w-[320px] shrink-0 snap-start flex-col rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:w-[340px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${SEVERITY_STYLE[f.severity] ?? SEVERITY_STYLE.YELLOW}`}>
                  {f.severity}
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
                  {f.category.replace(/_/g, " ")}
                </span>
                {f.escalationRequired ? (
                  <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                    Escalate
                  </span>
                ) : null}
              </div>
              <div className="mt-2 text-[14px] font-semibold text-white">{f.title}</div>
              <p className="mt-1 line-clamp-4 text-[12.5px] leading-relaxed text-slate-300">{f.explanation}</p>
              {f.sourceReferences && f.sourceReferences.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {f.sourceReferences.map((s) => (
                    <span key={s.source_unit_id} className="rounded-md border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                      {s.source_unit_id.replace("PDPL_ART_", "PDPL — Article ")}
                    </span>
                  ))}
                </div>
              ) : null}
              {rec?.saferWording ? (
                <div className="mt-auto pt-3">
                  <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] p-2.5">
                    <div className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-300">Safer wording</div>
                    <p className="mt-1 line-clamp-3 text-[12px] leading-relaxed text-emerald-100">{rec.saferWording}</p>
                  </div>
                </div>
              ) : null}
            </div>
          );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Footer: advisory-only boundary notice */}
      <div
        className="border-t border-white/10 bg-white/[0.02] px-5 py-3 text-[11px] leading-relaxed text-slate-500"
        dir="auto"
      >
        {output.boundaryNotice}
      </div>
    </div>
  );
}

const PRIMARY_BTN =
  "tg-btn-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-[13.5px] font-semibold";

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: { q?: string; review?: string };
}) {
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  const wantReview = searchParams.review === "1";

  const locale = getLocale();

  let bundle: RetrievalBundle | null = null;
  let review: AIReviewOutput | null = null;
  let reviewError: string | null = null;

  if (q.trim()) {
    const engine = await getSemanticEngine();
    bundle = await engine.retrieveBundle({
      organizationId: DEMO_ORG_ID,
      text: q,
      k: SEMANTIC_BUNDLE_K,
      minScore: SEMANTIC_RELEVANCE_FLOOR,
    });

    if (wantReview && bundle.primary.length > 0) {
      try {
        const result = await runGroundedReview(
          { retrieval: engine, provider: defaultAIProvider },
          {
            text: q,
            mode: "PUBLIC_CLAIMS_REVIEW",
            organizationId: DEMO_ORG_ID,
            k: SEMANTIC_BUNDLE_K,
            minScore: SEMANTIC_RELEVANCE_FLOOR,
          },
        );
        review = result.output;
      } catch (e) {
        reviewError = e instanceof Error ? e.message : "AI review failed";
      }
    }
  }

  const empty =
    bundle &&
    bundle.primary.length === 0 &&
    bundle.context.length === 0 &&
    bundle.related.length === 0;
  const refScore = bundle?.primary[0]?.score ?? 1;
  const reviewHref = `/review?q=${encodeURIComponent(q)}&review=1`;

  return (
    <section className="space-y-8">
      {/* Header — minimal */}
      <header className="border-b border-white/10 pb-5">
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] font-semibold tracking-tight text-white">
            {t(locale, "review.title", "Review")}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {t(locale, "review.badge", "On-device · AI advisory")}
          </span>
        </div>
        <p className="mt-2 text-[13.5px] text-slate-400">
          {t(
            locale,
            "review.subtitle",
            "Paste an ad or announcement to check it against the approved sources.",
          )}
        </p>
      </header>

      {/* Input */}
      <form method="get" className="space-y-3">
        <label htmlFor="q" className="sr-only">
          Advertisement or announcement text
        </label>
        {/* key={q} remounts the uncontrolled textarea when q changes (Try chips).
            dir="auto" mirrors a pasted Arabic ad to RTL. */}
        <textarea
          key={q}
          id="q"
          name="q"
          rows={3}
          dir="auto"
          defaultValue={q}
          placeholder={t(locale, "review.placeholder", "Paste the wording to check…")}
          className="block w-full resize-y rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-[14px] text-slate-100 transition-colors placeholder:text-slate-500 hover:border-white/20 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/15"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={PRIMARY_BTN}>
            {t(locale, "review.button", "Review")}
          </button>
          {/* Retrieval currently matches English source text only. */}
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-amber-300/80">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-amber-400/80" />
            {t(
              locale,
              "review.englishOnly",
              "Note: retrieval matches English text only at this time.",
            )}
          </span>
        </div>
        {/* Samples — shown only before there are results, to keep the results
            view focused (progressive disclosure). */}
        {!bundle ? (
        <div className="space-y-2 pt-1">
          <div className="text-[11.5px] font-medium text-slate-500">
            {t(locale, "review.samples", "Or try a sample — scroll and pick one:")}
          </div>
          <div className="tg-scroll-rail flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 pt-1">
            {EXAMPLES.map((ex, i) => (
              <Link
                key={i}
                href={`/review?q=${encodeURIComponent(ex.text)}`}
                className="tg-hover-lift group flex w-[250px] shrink-0 snap-start flex-col rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-start sm:w-[270px]"
              >
                <span className="text-[12px] font-semibold text-white">
                  {ex.title}
                </span>
                <span
                  className="mt-1.5 line-clamp-3 text-[11.5px] leading-relaxed text-slate-400 group-hover:text-slate-300"
                  dir="auto"
                >
                  {ex.text}
                </span>
                <span className="mt-auto pt-2.5 text-[11px] font-medium text-cyan-300/90">
                  {t(locale, "review.tryThis", "Try this →")}
                </span>
              </Link>
            ))}
          </div>
        </div>
        ) : null}
      </form>

      {bundle ? (
        <div className="space-y-8">
          {empty ? (
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-5">
              <div className="text-[13.5px] font-semibold text-emerald-200">
                {t(locale, "review.reviewedEmpty", "No likely concern found")}
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-300/80">
                Nothing here rose above the relevance floor for the source set.
              </p>
            </div>
          ) : (
            <>
              {/* AI advisory — the primary outcome of a review */}
              <div className="space-y-3">
                {review ? (
                  <FindingsBlock output={review} locale={locale} />
                ) : reviewError ? (
                  <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-[12.5px] text-rose-200">
                    AI review unavailable: {reviewError}. (Source units still shown below.)
                  </div>
                ) : (
                  <RunAIReviewButton href={reviewHref} />
                )}
              </div>

              {/* Cited sources — the three retrieval tiers grouped under one heading */}
              <div className="space-y-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {t(locale, "review.citedSources", "Cited sources")}
                </div>
                <CardRail title={t(locale, "coverage.relevant", "Relevant articles")} units={bundle.primary} topScore={refScore} />
                <CardRail title={t(locale, "coverage.context", "Required context")} units={bundle.context} topScore={refScore} />
                <CardRail title={t(locale, "coverage.related", "Related")} units={bundle.related} topScore={refScore} />
              </div>
            </>
          )}

          {/* Save as a review record — final step; calm, not a loud panel */}
          {q.trim() ? (
            <form
              action={createReviewFromDemoAction}
              className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:flex-row sm:items-center"
            >
              <input type="hidden" name="inputText" value={q} />
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-semibold text-white">
                  {t(locale, "review.save.title", "Save as a review record")}
                </div>
                <p className="mt-0.5 text-[11.5px] text-slate-400">
                  {t(
                    locale,
                    "review.save.desc",
                    "Creates a connected record — it appears in the queue, dashboard, and audit log for a human decision.",
                  )}
                </p>
              </div>
              <input
                name="title"
                maxLength={200}
                placeholder={t(locale, "review.save.titlePlaceholder", "Title (optional)…")}
                className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[13px] text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/15 sm:w-56"
              />
              <button
                type="submit"
                className="tg-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold"
              >
                {t(locale, "review.save.submit", "Submit for review")}
              </button>
            </form>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
