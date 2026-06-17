import Link from "next/link";
import { makePdplDemoRetrieval } from "@/features/sources/ingestion/fixtures/pdplDemoRepo";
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

export const dynamic = "force-dynamic";

// DEMO_ORGANIZATION_ID — the dev-session org the semantic units are seeded under.
const DEMO_ORG_ID = "dev-org-1";

// Lexical engine: in-memory fixture (the comparison toggle). Semantic engine:
// DB-backed (Postgres), loaded once with the fastembed model.
const lexicalEngine = makePdplDemoRetrieval();
let semanticPromise: Promise<SemanticRetrievalService> | null = null;
function getSemanticEngine() {
  return (semanticPromise ??= makeDbSemanticRetrieval());
}

const EXAMPLES = [
  "your data is stored so that we can sell it to some companies",
  "We will email you our latest advertising offers and promotions.",
  "We may transfer your data to servers outside the Kingdom.",
  "data of all users will not be reserved, and if collected we will tell you why",
];

const ROLE_STYLE: Record<string, { label: string; tag: string }> = {
  PRIMARY: { label: "Primary", tag: "bg-slate-900 text-white" },
  CONTEXT: { label: "Required context", tag: "bg-amber-100 text-amber-900 border border-amber-200" },
  RELATED: { label: "Related", tag: "bg-slate-100 text-slate-600 border border-slate-200" },
};

const SEVERITY_STYLE: Record<string, string> = {
  GREEN: "bg-emerald-100 text-emerald-800 border border-emerald-200",
  YELLOW: "bg-amber-100 text-amber-900 border border-amber-200",
  RED: "bg-rose-100 text-rose-800 border border-rose-200",
  BLACK: "bg-slate-900 text-white",
};

function CitationCard({ unit, topScore }: { unit: RetrievedUnit; topScore: number }) {
  const role = ROLE_STYLE[unit.role] ?? ROLE_STYLE.RELATED;
  const relative = topScore > 0 ? Math.round((unit.score / topScore) * 100) : 0;
  return (
    <div className="group relative rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-400">
      <div className="flex flex-wrap items-center gap-2">
        <span className="cursor-help rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-[12.5px] font-semibold text-slate-900 underline decoration-dotted decoration-slate-400 underline-offset-4">
          {unit.sourceName} — {unit.unitLabel}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${role.tag}`}>
          {role.label}
        </span>
        {unit.isGlobalContext ? (
          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">
            Definitions
          </span>
        ) : null}
        <span className="ml-auto text-[11px] tabular-nums text-slate-400">relevance {relative}%</span>
      </div>
      <div className="mt-2 text-[13.5px] font-medium text-slate-800">{unit.title}</div>
      <div className="pointer-events-none absolute left-4 right-4 top-full z-20 mt-1 hidden rounded-lg border border-slate-200 bg-white p-3 text-[12.5px] leading-relaxed text-slate-700 shadow-xl group-hover:block">
        <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          {unit.unitLabel} · verbatim text
        </div>
        {unit.text}
      </div>
    </div>
  );
}

function Group({ title, units, topScore }: { title: string; units: RetrievedUnit[]; topScore: number }) {
  if (units.length === 0) return null;
  return (
    <div className="space-y-2">
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
        {title} <span className="text-slate-400">({units.length})</span>
      </div>
      <div className="grid gap-3">
        {units.map((u) => (
          <CitationCard key={`${u.role}-${u.unitKey}`} unit={u} topScore={topScore} />
        ))}
      </div>
    </div>
  );
}

function FindingsSection({ output }: { output: AIReviewOutput }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          AI advisory review · pending human decision
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-700">{output.executiveSummary}</p>
      </div>

      {output.findings.map((f, i) => {
        const rec = output.recommendations.find((r) => r.findingTitle === f.title);
        return (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${SEVERITY_STYLE[f.severity] ?? SEVERITY_STYLE.YELLOW}`}>
                {f.severity}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-600">
                {f.category.replace(/_/g, " ")}
              </span>
              {f.escalationRequired ? (
                <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                  Escalate
                </span>
              ) : null}
            </div>
            <div className="mt-2 text-[14px] font-semibold text-slate-900">{f.title}</div>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-700">{f.explanation}</p>
            {f.sourceReferences && f.sourceReferences.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {f.sourceReferences.map((s) => (
                  <span key={s.source_unit_id} className="rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11.5px] font-semibold text-slate-800">
                    {s.source_unit_id.replace("PDPL_ART_", "PDPL — Article ")}
                  </span>
                ))}
              </div>
            ) : null}
            {rec?.saferWording ? (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-700">Safer wording</div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-900">{rec.saferWording}</p>
              </div>
            ) : null}
          </div>
        );
      })}

      {output.questionsForReviewer.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Questions for the reviewer</div>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[12.5px] leading-relaxed text-slate-700">
            {output.questionsForReviewer.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="text-[11px] leading-relaxed text-slate-400">{output.boundaryNotice}</p>
    </div>
  );
}

const INPUT =
  "mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-700/15";

function ModeToggle({ mode, q }: { mode: string; q: string }) {
  const base = "rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors";
  const on = "bg-slate-900 text-white";
  const off = "bg-white text-slate-600 border border-slate-200 hover:border-slate-400";
  const href = (m: string) => `/sources/retrieval-demo?mode=${m}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  return (
    <div className="inline-flex items-center gap-2">
      <Link href={href("semantic")} className={`${base} ${mode === "semantic" ? on : off}`}>Semantic (BGE)</Link>
      <Link href={href("lexical")} className={`${base} ${mode === "lexical" ? on : off}`}>Lexical (TF-IDF)</Link>
    </div>
  );
}

export default async function RetrievalDemoPage({
  searchParams,
}: {
  searchParams: { q?: string; mode?: string; review?: string };
}) {
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  const mode = searchParams.mode === "lexical" ? "lexical" : "semantic";
  const wantReview = searchParams.review === "1" && mode === "semantic";

  let bundle: RetrievalBundle | null = null;
  let review: AIReviewOutput | null = null;
  let reviewError: string | null = null;

  if (q.trim()) {
    const engine = mode === "lexical" ? lexicalEngine : await getSemanticEngine();
    const orgId = mode === "semantic" ? DEMO_ORG_ID : "demo";
    bundle = await engine.retrieveBundle({
      organizationId: orgId,
      text: q,
      k: SEMANTIC_BUNDLE_K,
      minScore: mode === "semantic" ? SEMANTIC_RELEVANCE_FLOOR : undefined,
    });

    if (wantReview && bundle.primary.length > 0) {
      try {
        const result = await runGroundedReview(
          { retrieval: engine, provider: defaultAIProvider },
          {
            text: q,
            mode: "PUBLIC_CLAIMS_REVIEW",
            organizationId: orgId,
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

  const empty = bundle && bundle.primary.length === 0 && bundle.context.length === 0 && bundle.related.length === 0;
  const refScore = bundle?.primary[0]?.score ?? 1;
  const reviewHref = `/sources/retrieval-demo?mode=semantic&q=${encodeURIComponent(q)}&review=1`;

  return (
    <section className="space-y-8">
      <header className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Source retrieval — demo</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {mode === "semantic" ? "On-device retrieval · AI review" : "In-memory · TF-IDF"}
          </span>
        </div>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-slate-600">
          Paste an advertisement or announcement. Retrieval finds the relevant PDPL
          articles (hover an <span className="font-medium text-slate-800">article number</span> for the
          verbatim text); the AI review step then decides which are an actual concern —
          citing only retrieved articles.
        </p>
        <div className="mt-4"><ModeToggle mode={mode} q={q} /></div>
      </header>

      <form method="get" className="space-y-3">
        <input type="hidden" name="mode" value={mode} />
        <label htmlFor="q" className="text-[12.5px] font-medium text-slate-700">Advertisement / announcement text</label>
        {/* key={q} remounts the (uncontrolled) textarea whenever q changes — e.g.
            clicking a "Try" chip soft-navigates to ?q=…; without the key the
            defaultValue would only apply on first mount and the box would keep
            its stale text. */}
        <textarea key={q} id="q" name="q" rows={4} defaultValue={q} placeholder="Paste the wording to check…" className={`${INPUT} resize-y`} />
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-slate-800">
            Retrieve sources
          </button>
          <span className="text-[11.5px] text-slate-400">Try:</span>
          {EXAMPLES.map((ex) => (
            <Link key={ex} href={`/sources/retrieval-demo?mode=${mode}&q=${encodeURIComponent(ex)}`} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900">
              {ex.length > 34 ? `${ex.slice(0, 34)}…` : ex}
            </Link>
          ))}
        </div>
      </form>

      {bundle ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-[12.5px] text-slate-600">
            Reviewed text: <span className="font-medium text-slate-800">“{q}”</span>
          </div>

          {empty ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
              <div className="text-[13.5px] font-semibold text-emerald-900">No likely violation found</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-800">
                Nothing in this text rose above the relevance floor for the PDPL source set — it does not appear to touch a personal-data obligation.
              </p>
            </div>
          ) : (
            <>
              {/* AI review step */}
              {mode === "semantic" ? (
                review ? (
                  <FindingsSection output={review} />
                ) : reviewError ? (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 text-[12.5px] text-rose-800">
                    AI review unavailable: {reviewError}. (Retrieval still works below.)
                  </div>
                ) : (
                  <Link href={reviewHref} className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-slate-800">
                    Run AI review on these articles →
                  </Link>
                )
              ) : null}

              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-[12px] leading-relaxed text-slate-500">
                  Articles this text is <span className="font-medium text-slate-700">reviewed against</span> — not confirmed violations. The AI review above decides which are an actual concern.
                </div>
                <Group title="Relevant articles to review" units={bundle.primary} topScore={refScore} />
                <Group title="Required context" units={bundle.context} topScore={refScore} />
                <Group title="Related" units={bundle.related} topScore={refScore} />
              </div>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
