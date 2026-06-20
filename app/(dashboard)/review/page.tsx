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

export const dynamic = "force-dynamic";

// DEMO_ORGANIZATION_ID — the dev-session org the semantic units are seeded under.
const DEMO_ORG_ID = "dev-org-1";

let semanticPromise: Promise<SemanticRetrievalService> | null = null;
function getSemanticEngine() {
  return (semanticPromise ??= makeDbSemanticRetrieval());
}

const EXAMPLES = [
  "We will email you our latest advertising offers and promotions.",
  "your data is stored so that we can sell it to some companies",
  "We may transfer your data to servers outside the Kingdom.",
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

// AI advisory findings, also as a rail of cards.
function FindingsBlock({ output }: { output: AIReviewOutput }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
        AI advisory · pending human decision
      </div>
      <p className="max-w-3xl text-[13px] leading-relaxed text-slate-300">{output.executiveSummary}</p>
      <div className="tg-scroll-rail flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 pt-2">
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
      <p className="text-[11px] leading-relaxed text-slate-500">{output.boundaryNotice}</p>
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
    <section className="space-y-6">
      {/* Header — minimal */}
      <header className="border-b border-white/10 pb-5">
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] font-semibold tracking-tight text-white">Review</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            On-device · AI advisory
          </span>
        </div>
        <p className="mt-2 text-[13.5px] text-slate-400">
          Paste an ad or announcement to check it against the approved sources.
        </p>
      </header>

      {/* Save as a review record — placed above the input. Shown once there is
          reviewed text; creates a connected record (queue / dashboard / audit). */}
      {q.trim() ? (
        <form
          action={createReviewFromDemoAction}
          className="flex flex-col gap-3 rounded-xl border border-cyan-400/20 bg-gradient-to-r from-cyan-400/[0.08] to-blue-500/[0.06] p-4 sm:flex-row sm:items-center"
        >
          <input type="hidden" name="inputText" value={q} />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-semibold text-white">Save as a review record</div>
            <p className="mt-0.5 text-[11.5px] text-slate-400">
              Creates a connected record — it appears in the queue, dashboard, and audit log.
            </p>
          </div>
          <input
            name="title"
            maxLength={200}
            placeholder="Title (optional)…"
            className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[13px] text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/15 sm:w-56"
          />
          <button
            type="submit"
            className="tg-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold"
          >
            Submit for review
          </button>
        </form>
      ) : null}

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
          placeholder="Paste the wording to check…"
          className="block w-full resize-y rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-[14px] text-slate-100 transition-colors placeholder:text-slate-500 hover:border-white/20 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/15"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className={PRIMARY_BTN}>
            Review
          </button>
          <span className="text-[11.5px] text-slate-500">Try:</span>
          {EXAMPLES.map((ex) => (
            <Link
              key={ex}
              href={`/review?q=${encodeURIComponent(ex)}`}
              className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-slate-400 transition-colors hover:border-white/20 hover:text-white"
            >
              {ex.length > 32 ? `${ex.slice(0, 32)}…` : ex}
            </Link>
          ))}
        </div>
      </form>

      {bundle ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-[12.5px] text-slate-400">
            Reviewed: <span className="font-medium text-slate-200" dir="auto">“{q}”</span>
          </div>

          {empty ? (
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-5">
              <div className="text-[13.5px] font-semibold text-emerald-200">No likely concern found</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-300/80">
                Nothing here rose above the relevance floor for the source set.
              </p>
            </div>
          ) : (
            <>
              {review ? (
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-2 rounded-md border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-[13px] font-semibold text-emerald-300">
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 10.5l3.5 3.5L16 6" />
                    </svg>
                    AI review completed
                  </span>
                  <FindingsBlock output={review} />
                </div>
              ) : reviewError ? (
                <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-[12.5px] text-rose-200">
                  AI review unavailable: {reviewError}. (Articles still shown below.)
                </div>
              ) : (
                <RunAIReviewButton href={reviewHref} />
              )}

              <CardRail title="Relevant articles" units={bundle.primary} topScore={refScore} />
              <CardRail title="Required context" units={bundle.context} topScore={refScore} />
              <CardRail title="Related" units={bundle.related} topScore={refScore} />
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
