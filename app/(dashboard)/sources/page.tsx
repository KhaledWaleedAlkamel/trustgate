import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/lib/auth/session";
import {
  listIngestedCorpus,
  listCoverageByDocument,
  type IngestedCorpusDoc,
  type CoverageDoc,
} from "@/features/sources/repository";

export const dynamic = "force-dynamic";

// Per-document accent for the live coverage chips (cycled by document order).
const COVERAGE_TONES = [
  "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
  "border-sky-400/20 bg-sky-400/10 text-sky-200",
  "border-violet-400/20 bg-violet-400/10 text-violet-200",
  "border-amber-400/20 bg-amber-400/10 text-amber-200",
  "border-white/10 bg-white/[0.04] text-slate-200",
];

// Live view of what has actually been ingested for semantic retrieval, via the
// sources repository (pages do not touch Prisma directly). "Retrievable" =
// approved units that carry an embedding. Returns null if unavailable so the
// static governance content below still renders.
async function loadIngestedCorpus(): Promise<IngestedCorpusDoc[] | null> {
  try {
    const user = await getCurrentUser();
    if (!user) return null;
    return await listIngestedCorpus(user.organizationId);
  } catch {
    return null;
  }
}

// Live article/control coverage per document (every retrievable source unit),
// so the page reflects the real corpus rather than a fixed hardcoded subset.
async function loadCoverage(): Promise<CoverageDoc[]> {
  try {
    const user = await getCurrentUser();
    if (!user) return [];
    return await listCoverageByDocument(user.organizationId);
  } catch {
    return [];
  }
}

const statusStrip = [
  { label: "Live · ready for retrieval", tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" },
  { label: "Approved & embedded", tone: "border-sky-400/20 bg-sky-400/10 text-sky-300" },
  { label: "Pending human verification", tone: "border-amber-400/20 bg-amber-400/10 text-amber-300" },
];

// The live ingested corpus: 5 documents, all approved, embedded, and active for
// retrieval. (Earlier pending/future/excluded packages were removed — they are
// not part of the current corpus.)
const sources = [
  {
    name: "Personal Data Protection Law (PDPL)",
    treatment: "ACTIVE_SELECTIVE",
    status: "live · ready for retrieval",
    eligibility: "Approved source units are eligible for retrieval/citation.",
    production: "Source-backed advisory use; the final internal decision stays with a human reviewer.",
    limitation: "Selective PDPL coverage; not full legal coverage.",
    tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
  {
    name: "PDPL Implementing Regulation",
    treatment: "ACTIVE_SELECTIVE",
    status: "live · ready for retrieval",
    eligibility: "Approved source units are eligible for retrieval/citation.",
    production: "Clarifies PDPL articles; surfaced as required context during retrieval.",
    limitation: "Selective coverage of the regulation.",
    tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
  {
    name: "Essential Cybersecurity Controls (ECC-2:2024)",
    treatment: "ACTIVE_SELECTIVE",
    status: "live · ready for retrieval",
    eligibility: "Approved source units are eligible for retrieval/citation.",
    production: "Selective NCA cybersecurity-control coverage.",
    limitation: "Selective cybersecurity-control coverage only.",
    tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
  {
    name: "Saudi E-Commerce Law",
    treatment: "ACTIVE_SELECTIVE",
    status: "live · ready for retrieval",
    eligibility: "Approved source units are eligible for retrieval/citation.",
    production: "Commercial-commitment and consumer-claim coverage.",
    limitation: "Selective coverage of the law.",
    tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
  {
    name: "Generative AI Guidelines for Public (SDAIA)",
    treatment: "ACTIVE_SELECTIVE",
    status: "live · ready for retrieval",
    eligibility: "Approved source units are eligible for retrieval/citation.",
    production: "Interpretive SDAIA guidance for generative-AI usage.",
    limitation: "Interpretive guidance; supports the reading of binding rules.",
    tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
];

const principles = [
  {
    title: "Document profile before ingestion",
    copy: "Each source needs a document-specific profile before any source unit becomes eligible.",
  },
  {
    title: "No universal source splitting",
    copy: "Source units follow articles, controls, definitions, or other meaningful document boundaries.",
  },
  {
    title: "Dependencies preserved",
    copy: "Definitions, scope, and related provisions stay linked so retrieval can show required context.",
  },
  {
    title: "Eligibility only",
    copy: "Approval controls retrieval/citation eligibility only; it is not content approval.",
  },
];

function TreatmentChip({ label, tone }: { label: string; tone: string }) {
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${tone}`}>
      {label}
    </span>
  );
}

export default async function SourcesPage() {
  const corpus = await loadIngestedCorpus();
  const coverage = await loadCoverage();
  // Show only the real semantic corpus (approved units that carry an embedding).
  // Legacy pre-semantic demo seeds (embedded=0) are filtered out so the live
  // registry isn't cluttered with non-retrievable duplicates.
  const visibleCorpus = (corpus ?? []).filter((d) => d.embedded > 0);
  const retrievableTotal = visibleCorpus.reduce((n, d) => n + d.embedded, 0);

  return (
    <section className="space-y-6">
      <PageHeader
        title="Source units"
        subtitle="Controlled source governance for advisory findings. Approved source units are eligible for retrieval/citation only."
        actions={
          <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
            Pending human review
          </span>
        }
      />

      {visibleCorpus.length > 0 ? (
        <section className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Ingested corpus — live
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Documents persisted for semantic retrieval, read live from the
                database. &ldquo;Retrievable&rdquo; means approved source units that carry an
                embedding.
              </p>
            </div>
            <p className="text-xs font-medium text-slate-300">
              {retrievableTotal} retrievable unit(s) across {visibleCorpus.length} document(s)
            </p>
          </div>
          <div className="tg-scroll-rail flex snap-x snap-mandatory gap-3 overflow-x-auto py-2">
            {visibleCorpus.map((doc) => (
              <div
                key={doc.id}
                className="tg-hover-lift flex w-[260px] shrink-0 snap-start flex-col rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:w-[280px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{doc.name}</h3>
                  {doc.embedded > 0 ? (
                    <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                      Semantic
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400">{doc.sourceKey}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {[doc.version, doc.jurisdiction, doc.publisher]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </p>
                <div className="mt-auto flex flex-wrap gap-2 pt-3 text-[11px] font-semibold">
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-slate-300">
                    {doc.total} unit(s)
                  </span>
                  <span className="rounded-full border border-sky-400/20 bg-sky-400/10 px-2 py-0.5 text-sky-300">
                    {doc.approved} approved
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 ${
                      doc.embedded > 0
                        ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {doc.embedded} retrievable
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Approval and embedding here control retrieval/citation eligibility
            only — not legal approval. Source text remains pending human
            verification.
          </p>
        </section>
      ) : null}

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Governance status
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Where each ingested source sits in the pipeline. All five are approved, embedded, and live.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-400">
            Active coverage is selective.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {statusStrip.map((status) => (
            <div
              key={status.label}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${status.tone}`}
            >
              {status.label}
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h2 className="text-base font-semibold text-white">
            Source inventory
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            All five ingested sources are approved and live for retrieval.
          </p>
        </div>
        <div className="tg-scroll-rail flex snap-x gap-3 overflow-x-auto py-2">
          {sources.map((source) => (
            <div
              key={source.name}
              className="tg-hover-lift flex w-[300px] shrink-0 snap-start flex-col rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:w-[320px]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-white">{source.name}</h3>
                <TreatmentChip label={source.treatment} tone={source.tone} />
              </div>
              <p className="mt-1.5 text-[12.5px] text-slate-200">{source.status}</p>
              <dl className="mt-3 space-y-2 text-[11.5px] leading-5 text-slate-300">
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <dt className="font-semibold text-slate-100">Eligibility</dt>
                  <dd className="mt-0.5">{source.eligibility}</dd>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <dt className="font-semibold text-slate-100">Production</dt>
                  <dd className="mt-0.5">{source.production}</dd>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <dt className="font-semibold text-slate-100">Limitation</dt>
                  <dd className="mt-0.5">{source.limitation}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>

      <Card className="bg-white/[0.03] backdrop-blur">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-white">
            Source unit principles
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Retrieval quality depends on source governance before ingestion.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map((principle) => (
            <div
              key={principle.title}
              className="rounded-xl border border-white/10 bg-white/5 p-3"
            >
              <h3 className="text-sm font-semibold text-white">
                {principle.title}
              </h3>
              <p className="mt-1 text-xs leading-5 text-slate-300">
                {principle.copy}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Article & control coverage — read live per document, so it shows the
          real corpus (every retrievable unit) instead of a hardcoded subset.
          Each document is one horizontal rail of chips. */}
      {coverage.length > 0 ? (
        <Card className="bg-white/[0.03] backdrop-blur">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                Article &amp; control coverage
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Every retrievable source unit, grouped by document and read live
                from the corpus. Selective ingestion — this is not full legal or
                compliance coverage.
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold tabular-nums text-slate-300">
              {coverage.reduce((n, d) => n + d.units.length, 0)} units ·{" "}
              {coverage.length} documents
            </span>
          </div>
          <div className="space-y-4">
            {coverage.map((doc, di) => {
              const tone = COVERAGE_TONES[di % COVERAGE_TONES.length];
              return (
                <div key={doc.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[13px] font-semibold text-white" dir="auto">
                      {doc.name}
                    </h3>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10.5px] font-semibold tabular-nums text-slate-400">
                      {doc.units.length} units
                    </span>
                  </div>
                  <div className="tg-scroll-rail mt-2 flex snap-x gap-2 overflow-x-auto py-1">
                    {doc.units.map((u, i) => (
                      <span
                        key={`${doc.id}-${i}`}
                        className={`shrink-0 snap-start whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium ${tone}`}
                        dir="auto"
                      >
                        {u.title ? `${u.unitLabel} — ${u.title}` : u.unitLabel}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      <section className="rounded-2xl border border-white/15 bg-slate-950 p-4 text-white shadow-sm">
        <div className="grid gap-3 text-sm md:grid-cols-4">
          <p>Source approval controls retrieval and citation eligibility only.</p>
          <p>It is not legal approval.</p>
          <p>It is not compliance certification.</p>
          <p>Human reviewer records the final internal decision.</p>
        </div>
      </section>
    </section>
  );
}
