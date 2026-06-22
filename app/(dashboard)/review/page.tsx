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
import { SEMANTIC_BUNDLE_K, SEMANTIC_RELEVANCE_FLOOR } from "@/lib/sources/retrievalConfig";
import { createReviewFromDemoAction } from "@/features/reviews/actions";
import { REVIEW_SAMPLES } from "@/features/reviews/sampleAds";
import { RunAIReviewButton } from "@/components/review/RunAIReviewButton";
import { getLocale } from "@/lib/i18n/locale";
import { detectContentLanguage, type ContentLanguage } from "@/lib/sources/detectContentLanguage";
import { unitText, unitTitle } from "@/lib/sources/localizedUnit";
import { t, type Locale } from "@/lib/i18n/strings";

export const dynamic = "force-dynamic";

// DEMO_ORGANIZATION_ID — the dev-session org the semantic units are seeded under.
const DEMO_ORG_ID = "dev-org-1";

let semanticPromise: Promise<SemanticRetrievalService> | null = null;
function getSemanticEngine() {
  return (semanticPromise ??= makeDbSemanticRetrieval());
}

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
function ArticleChip({
  unit,
  topScore,
  lang,
}: {
  unit: RetrievedUnit;
  topScore: number;
  lang: ContentLanguage;
}) {
  const relative = topScore > 0 ? Math.round((unit.score / topScore) * 100) : 0;
  // The cited TEXT follows the language of the ad under review (Arabic ad → the
  // binding Arabic article), falling back to English when no Arabic is stored.
  const citedTitle = unitTitle(unit, lang);
  const citedText = unitText(unit, lang);
  return (
    <div className="group relative inline-block">
      <span
        tabIndex={0}
        className="inline-flex cursor-help items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[12.5px] text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.07] focus:outline-none focus-visible:border-white/30"
      >
        <span
          aria-hidden
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${ROLE_DOT[unit.role] ?? ROLE_DOT.RELATED}`}
        />
        <span className="font-medium text-white" dir="auto">
          {unit.sourceName}
        </span>
        <span aria-hidden className="text-slate-500">
          ·
        </span>
        <span className="font-semibold text-white">{unit.unitLabel}</span>
      </span>
      {/* Hover/focus popover with the article text. `pt-2` bridges the gap to the
          chip so moving the cursor into the popover keeps it open and scrollable. */}
      <div className="absolute start-0 top-full z-50 hidden pt-2 group-hover:block group-focus-within:block">
        <div className="w-[min(380px,85vw)] rounded-xl border border-white/10 bg-slate-900/95 p-3.5 text-start shadow-2xl backdrop-blur">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            <span className="text-slate-200" dir="auto">
              {unit.sourceName} · {unit.unitLabel}
            </span>
            <span className="ms-auto shrink-0 rounded-full bg-white/5 px-1.5 py-0.5 text-slate-300 ring-1 ring-inset ring-white/10">
              {ROLE_LABEL[unit.role] ?? "Related"} · {relative}%
            </span>
          </div>
          {citedTitle ? (
            <div className="mt-1.5 text-[13px] font-semibold text-white" dir="auto">
              {citedTitle}
            </div>
          ) : null}
          <p
            className="mt-1.5 max-h-60 overflow-y-auto text-[12.5px] leading-relaxed text-slate-300"
            dir="auto"
          >
            {citedText}
          </p>
        </div>
      </div>
    </div>
  );
}

function CardRail({
  title,
  units,
  topScore,
  lang,
}: {
  title: string;
  units: RetrievedUnit[];
  topScore: number;
  lang: ContentLanguage;
}) {
  if (units.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
        {title} <span className="text-slate-600">({units.length})</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {units.map((u) => (
          <ArticleChip key={`${u.role}-${u.unitKey}`} unit={u} topScore={topScore} lang={lang} />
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
  if (max >= 2)
    return { key: "review.outcome.concerns", en: "Concerns to review", badge: "tg-sev-red" };
  if (max === 1)
    return { key: "review.outcome.weigh", en: "Points to weigh", badge: "tg-sev-yellow" };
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
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] ${outcome.badge}`}
        >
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
                <li key={i} dir="auto">
                  {qn}
                </li>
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
                  <div
                    key={i}
                    className="tg-hover-lift flex w-[320px] shrink-0 snap-start flex-col rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:w-[340px]"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${SEVERITY_STYLE[f.severity] ?? SEVERITY_STYLE.YELLOW}`}
                      >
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
                    <p className="mt-1 line-clamp-4 text-[12.5px] leading-relaxed text-slate-300">
                      {f.explanation}
                    </p>
                    {f.sourceReferences && f.sourceReferences.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {f.sourceReferences.map((s) => (
                          <span
                            key={s.source_unit_id}
                            className="rounded-md border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[11px] font-semibold text-slate-200"
                          >
                            {s.source_unit_id.replace("PDPL_ART_", "PDPL — Article ")}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {rec?.saferWording ? (
                      <div className="mt-auto pt-3">
                        <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] p-2.5">
                          <div className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                            Safer wording
                          </div>
                          <p className="mt-1 line-clamp-3 text-[12px] leading-relaxed text-emerald-100">
                            {rec.saferWording}
                          </p>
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
  // Citation display language follows the AD, not the UI toggle: an Arabic ad
  // gets Arabic article text (when available), an English ad gets English.
  const contentLang: ContentLanguage = detectContentLanguage(q);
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
            language: contentLang,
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
          {/* Arabic input is translated for matching; Arabic ads get Arabic
              citations where the source has Arabic text, else English. */}
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-emerald-300/80">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
            {t(locale, "review.langNote", "Arabic and English input are both supported.")}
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
              {REVIEW_SAMPLES.map((ex, i) => (
                <Link
                  key={i}
                  href={`/review?q=${encodeURIComponent(ex.text)}`}
                  className="tg-hover-lift group flex w-[250px] shrink-0 snap-start flex-col rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-start sm:w-[270px]"
                >
                  <span className="text-[12px] font-semibold text-white">{ex.title}</span>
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
                <CardRail
                  title={t(locale, "coverage.relevant", "Relevant articles")}
                  units={bundle.primary}
                  topScore={refScore}
                  lang={contentLang}
                />
                <CardRail
                  title={t(locale, "coverage.context", "Required context")}
                  units={bundle.context}
                  topScore={refScore}
                  lang={contentLang}
                />
                <CardRail
                  title={t(locale, "coverage.related", "Related")}
                  units={bundle.related}
                  topScore={refScore}
                  lang={contentLang}
                />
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
