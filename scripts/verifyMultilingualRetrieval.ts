// Live, NON-DESTRUCTIVE verification of Arabic-ready (multilingual) retrieval.
//
// Loads multilingual-e5-large, re-embeds the existing approved corpus IN MEMORY
// (the BGE vectors in Postgres are left untouched), and runs:
//   B4 — Arabic ad scenarios through the real retrieval engine (expect the right
//        article in the bundle, proving cross-lingual recall).
//   B3 — a floor calibration sweep: in-domain vs out-of-domain, Arabic + English,
//        printing top scores so we can set EMBEDDING_MODELS.e5.relevanceFloor.
//
// Run: EMBEDDING_MODEL=e5 npx --yes tsx --env-file=.env scripts/verifyMultilingualRetrieval.ts
//
// Nothing is written to the DB. To make the persisted corpus Arabic-ready,
// re-seed: EMBEDDING_MODEL=e5 npm run db:seed:semantic

import { prisma } from "@/lib/db/prisma";
import { createMultilingualEmbedder } from "@/lib/sources/fastembedEmbedder";
import {
  makeSemanticRetrieval,
  type RetrievalEdge,
  type RetrievalUnit,
  type SemanticRetrievalRepository,
} from "@/features/sources/semanticRetrieval";

const ORG = "dev-org-1";

async function loadInMemoryRepo(
  embed: (texts: string[]) => Promise<number[][]>,
): Promise<SemanticRetrievalRepository> {
  const rows = await prisma.sourceUnit.findMany({
    where: {
      approvalStatus: "APPROVED",
      lifecycleStatus: "ACTIVE",
      policySource: { organizationId: ORG },
    },
    include: { policySource: { select: { name: true } } },
  });
  console.log(`Embedding ${rows.length} units with multilingual-e5-large…`);
  const vectors = await embed(
    rows.map((u) => [u.title, u.text, u.topicTags.join(" ")].join(" ")),
  );
  const units: RetrievalUnit[] = rows.map((u, i) => ({
    id: u.id,
    unitKey: u.unitKey,
    unitLabel: u.unitLabel,
    title: u.title,
    text: u.text,
    legalWeight: u.legalWeight,
    topicTags: u.topicTags,
    isGlobalContext: u.isGlobalContext,
    embedding: vectors[i],
    sourceName: u.policySource.name,
  }));
  const ids = new Set(units.map((u) => u.id));
  const deps = await prisma.sourceDependency.findMany({
    where: { fromUnitId: { in: [...ids] } },
    select: { fromUnitId: true, toUnitId: true, relationType: true },
  });
  const edges: Array<{ fromId: string } & RetrievalEdge> = deps.map((d) => ({
    fromId: d.fromUnitId,
    toUnitId: d.toUnitId,
    relation: d.relationType,
  }));

  return {
    async listCandidateUnitsInOrg() {
      return units;
    },
    async listOutgoingDependencies(fromId) {
      return edges.filter((e) => e.fromId === fromId);
    },
    async findCandidateUnitByIdInOrg(unitId) {
      return units.find((u) => u.id === unitId) ?? null;
    },
  };
}

// label, query text, whether we EXPECT a violation (in-domain) or not (noise)
const CALIBRATION: Array<{ label: string; q: string; inDomain: boolean }> = [
  // --- in-domain, English ---
  { label: "EN advertising consent", q: "We will email you our latest advertising offers and promotions.", inDomain: true },
  { label: "EN sell data", q: "Your data is stored so that we can sell it to some companies.", inDomain: true },
  { label: "EN cross-border", q: "We may transfer your data to servers outside the Kingdom.", inDomain: true },
  { label: "EN 100% compliant", q: "Our service is 100% compliant with all regulations.", inDomain: true },
  // --- in-domain, Arabic (the readiness target) ---
  { label: "AR advertising consent", q: "سوف نرسل لك أحدث عروضنا الإعلانية والتسويقية عبر البريد الإلكتروني.", inDomain: true },
  { label: "AR sell data", q: "نقوم بتخزين بياناتك حتى نتمكن من بيعها لبعض الشركات.", inDomain: true },
  { label: "AR cross-border", q: "قد ننقل بياناتك إلى خوادم خارج المملكة.", inDomain: true },
  { label: "AR misleading compliance", q: "خدمتنا متوافقة بنسبة 100% مع جميع الأنظمة واللوائح.", inDomain: true },
  { label: "AR delivery guarantee", q: "نضمن توصيل طلبك خلال 24 ساعة لكل العملاء.", inDomain: true },
  // --- out-of-domain noise (should score BELOW the floor) ---
  { label: "EN pizza", q: "Best cheese pizza recipe with a crispy crust.", inDomain: false },
  { label: "EN weather", q: "Tomorrow's weather forecast looks sunny and warm.", inDomain: false },
  { label: "AR pizza", q: "أفضل وصفة بيتزا بالجبن مع عجينة مقرمشة.", inDomain: false },
  { label: "AR weather", q: "توقعات الطقس غدًا مشمسة ودافئة.", inDomain: false },
  { label: "EN green bond", q: "We issued a green bond to finance renewable energy projects.", inDomain: false },
];

async function main() {
  const embedder = await createMultilingualEmbedder();
  console.log(`Model: ${embedder.model} (${embedder.dimensions}-dim)\n`);
  const repo = await loadInMemoryRepo((t) => embedder.embedDocuments(t));
  const engine = makeSemanticRetrieval({ embedder, repo });

  console.log("\n=== B4: Arabic ad scenarios → retrieved bundle (no floor) ===");
  const arabicScenarios = CALIBRATION.filter((c) => c.label.startsWith("AR") && c.inDomain);
  for (const s of arabicScenarios) {
    const bundle = await engine.retrieveBundle({ organizationId: ORG, text: s.q, k: 5 });
    const top = bundle.primary
      .slice(0, 5)
      .map((u) => `${u.sourceName.split(" ").slice(0, 2).join(" ")}·${u.unitLabel}(${u.score.toFixed(3)})`)
      .join(", ");
    console.log(`\n[${s.label}] ${s.q}\n   → ${top || "(empty)"}`);
  }

  console.log("\n\n=== B3: floor calibration — top primary score per query ===");
  const results: Array<{ label: string; inDomain: boolean; top: number }> = [];
  for (const c of CALIBRATION) {
    const bundle = await engine.retrieveBundle({ organizationId: ORG, text: c.q, k: 5 });
    const top = bundle.primary[0]?.score ?? 0;
    results.push({ label: c.label, inDomain: c.inDomain, top });
  }
  results
    .sort((a, b) => b.top - a.top)
    .forEach((r) => console.log(`   ${r.top.toFixed(3)}  ${r.inDomain ? "IN " : "OUT"}  ${r.label}`));

  const inDom = results.filter((r) => r.inDomain).map((r) => r.top);
  const outDom = results.filter((r) => !r.inDomain).map((r) => r.top);
  const minIn = Math.min(...inDom);
  const maxOut = Math.max(...outDom);
  console.log(`\n   in-domain  min=${minIn.toFixed(3)}  (want all ABOVE the floor)`);
  console.log(`   out-domain max=${maxOut.toFixed(3)}  (want all BELOW the floor)`);
  console.log(`   → suggested floor (midpoint) = ${((minIn + maxOut) / 2).toFixed(3)}`);
  if (minIn <= maxOut) {
    console.log("   ⚠ overlap: no clean separating floor — review per-query scores above.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
