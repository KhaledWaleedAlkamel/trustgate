import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/lib/auth/session";
import {
  listIngestedCorpus,
  type IngestedCorpusDoc,
} from "@/features/sources/repository";

export const dynamic = "force-dynamic";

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

const statusStrip = [
  { label: "Active selective", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  { label: "Pending dependency", tone: "border-amber-200 bg-amber-50 text-amber-800" },
  { label: "Future selective", tone: "border-sky-200 bg-sky-50 text-sky-800" },
  { label: "Reference only", tone: "border-slate-200 bg-slate-50 text-slate-700" },
  { label: "Excluded / licensed", tone: "border-rose-200 bg-rose-50 text-rose-800" },
];

const sources = [
  {
    name: "PDPL",
    treatment: "ACTIVE_SELECTIVE",
    status: "partially implemented",
    eligibility: "Approved source units are eligible for retrieval/citation.",
    production: "Pilot owner approval and Arabic verification remain pending.",
    limitation: "Selective PDPL coverage only; not full legal coverage.",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  {
    name: "PDPL Implementing Regulation",
    treatment: "PENDING_DEPENDENCY",
    status: "package ready, not implemented",
    eligibility: "Not active retrieval until a PDPL dependency needs it.",
    production: "production_eligible=false",
    limitation:
      "Requires exact regulation location verification; Arabic binding verification pending.",
    tone: "border-amber-200 bg-amber-50 text-amber-800",
  },
  {
    name: "NCA ECC 2-2024",
    treatment: "ACTIVE_SELECTIVE",
    status: "partially implemented",
    eligibility: "Approved source units are eligible for retrieval/citation.",
    production: "Owner approval and Arabic interpretation review remain pending.",
    limitation: "Selective cybersecurity-control coverage only.",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  {
    name: "MoC Trader's Guide / advertising reference",
    treatment: "REFERENCE_ONLY",
    status: "package ready / context only",
    eligibility: "citation_eligible=false",
    production: "production_eligible=false",
    limitation: "Illustrative context only; not primary authority.",
    tone: "border-slate-200 bg-slate-50 text-slate-700",
  },
  {
    name: "NIST AI RMF",
    treatment: "FUTURE_SELECTIVE",
    status: "package ready, not implemented",
    eligibility: "Not active retrieval.",
    production: "production_eligible=false",
    limitation: "International guidance; does not prove KSA legal or regulatory compliance.",
    tone: "border-sky-200 bg-sky-50 text-sky-800",
  },
  {
    name: "OWASP LLM Top 10",
    treatment: "FUTURE_SELECTIVE",
    status: "package ready, not implemented",
    eligibility: "Not active retrieval.",
    production: "production_eligible=false",
    limitation: "International guidance; does not prove KSA legal or regulatory compliance.",
    tone: "border-sky-200 bg-sky-50 text-sky-800",
  },
  {
    name: "ISO/IEC 42001",
    treatment: "EXCLUDED",
    status: "licensed standard, not ingested unless access rights are obtained",
    eligibility: "no source units; citation_eligible=false",
    production: "production_eligible=false",
    limitation: "Excluded from ingestion unless licensed access is obtained.",
    tone: "border-rose-200 bg-rose-50 text-rose-800",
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

const pdplCoverage = [
  "Article 5 — Consent",
  "Article 10 — Collection source / purpose limitation",
  "Article 12 — Privacy policy transparency",
  "Article 13 — Notice at collection",
  "Article 15 — Disclosure",
  "Article 19 — Security safeguards",
  "Article 20 — Breach notification",
];

const ncaCoverage = [
  "Scope applicability",
  "2.2 — Identity and access management",
  "2.7 — Data/information protection",
  "2.13 — Incident and threat management",
  "4.1 — Third-party cybersecurity",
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
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            Pending human review
          </span>
        }
      />

      {visibleCorpus.length > 0 ? (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-950">
                Ingested corpus — live
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Documents persisted for semantic retrieval, read live from the
                database. &ldquo;Retrievable&rdquo; means approved source units that carry an
                embedding.
              </p>
            </div>
            <p className="text-xs font-medium text-slate-600">
              {retrievableTotal} retrievable unit(s) across {visibleCorpus.length} document(s)
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {visibleCorpus.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-950">{doc.name}</h3>
                  {doc.embedded > 0 ? (
                    <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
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
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700">
                    {doc.total} unit(s)
                  </span>
                  <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-sky-800">
                    {doc.approved} approved
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 ${
                      doc.embedded > 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-slate-50 text-slate-500"
                    }`}
                  >
                    {doc.embedded} retrievable
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            Approval and embedding here control retrieval/citation eligibility
            only — not legal approval. Source text remains pending human
            verification.
          </p>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-sky-50 p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-950">
              Governance status
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Static source statuses; no live approval workflow is implemented here.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Active coverage is selective.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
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
          <h2 className="text-base font-semibold text-slate-950">
            Source inventory
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            These statuses preserve which sources are active, pending, future,
            reference-only, or excluded.
          </p>
        </div>
        <div className="grid gap-3">
          {sources.map((source) => (
            <Card
              key={source.name}
              className="border-slate-200/80 bg-white/85 p-0 shadow-sm backdrop-blur"
            >
              <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.5fr)] lg:items-start">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-950">
                      {source.name}
                    </h3>
                    <TreatmentChip label={source.treatment} tone={source.tone} />
                  </div>
                  <p className="text-sm text-slate-700">{source.status}</p>
                </div>

                <div className="grid gap-2 text-xs text-slate-600 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <p className="font-semibold text-slate-900">Eligibility</p>
                    <p className="mt-1">{source.eligibility}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <p className="font-semibold text-slate-900">Production</p>
                    <p className="mt-1">{source.production}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <p className="font-semibold text-slate-900">Limitation</p>
                    <p className="mt-1">{source.limitation}</p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="bg-white/90 backdrop-blur">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-950">
              Source unit principles
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Retrieval quality depends on source governance before ingestion.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {principles.map((principle) => (
              <div
                key={principle.title}
                className="rounded-xl border border-slate-200 bg-slate-50/80 p-3"
              >
                <h3 className="text-sm font-semibold text-slate-950">
                  {principle.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  {principle.copy}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="bg-white/90 backdrop-blur">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-950">
              Active selective coverage
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Implemented coverage is selective and source-backed; it is not
              full legal or compliance coverage.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
              <h3 className="text-sm font-semibold text-emerald-950">PDPL</h3>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-emerald-950/80">
                {pdplCoverage.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
              <h3 className="text-sm font-semibold text-sky-950">NCA ECC</h3>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-sky-950/80">
                {ncaCoverage.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      </section>

      <section className="rounded-2xl border border-slate-300 bg-slate-950 p-4 text-white shadow-sm">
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
