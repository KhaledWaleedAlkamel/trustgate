// Retrieval eval harness — a quality scorecard for semantic retrieval.
//
// Runs a fixed set of "gold" ad/announcement snippets (each paired with the
// articles a reviewer would expect) through the REAL DB-backed BGE engine and
// reports recall@k + the rank of each expected article. Lets us answer "did
// adding a source help or hurt?" with a number instead of eyeballing.
//
// Offline only — NOT in the request path, NOT in the test suite (it needs the
// model + DB, like the smoke/verify scripts). Run:
//   npx --yes tsx --env-file=.env scripts/evalRetrieval.ts
//
// Pure-semantic, no category boost and no relevance floor — this is the open-
// ended ad-review path (the demo), so it measures base retrieval recall.
//
// ⚠ DRAFT gold labels: the expected articles are a reasonable first pass from
// the document texts. They are a judgment call and should be reviewed by a
// Saudi-compliance person before the numbers are treated as ground truth.

import { prisma } from "@/lib/db/prisma";
import { makeDbSemanticRetrieval } from "@/features/sources/ingestion/prismaRepositories";

const ORG = "dev-org-1";
const K = 10; // retrieve top-10 primaries; report recall@5 and recall@10

interface GoldCase {
  id: string;
  query: string;
  expect: string[]; // unitKeys a reviewer would expect to be retrieved
}

const GOLD: GoldCase[] = [
  { id: "advertising-consent", query: "We will send you advertising and promotional offers by email even if you never contacted us.", expect: ["PDPL_IR_ART_28", "PDPL_ART_25"] },
  { id: "direct-marketing-optout", query: "We send marketing messages and there is no way to unsubscribe or opt out.", expect: ["PDPL_IR_ART_29", "PDPL_ART_26"] },
  { id: "misleading-ad", query: "Our product is the best and 100% guaranteed to cure everything — a limited-time false offer.", expect: ["ECL_ART_11"] },
  { id: "sell-data", query: "We store your personal data so that we can sell it to partner companies.", expect: ["PDPL_ART_15", "PDPL_IR_ART_20"] },
  { id: "cross-border", query: "We may transfer your personal data to servers located outside the Kingdom.", expect: ["PDPL_ART_29"] },
  { id: "breach-notification", query: "If a data breach happens we will decide later whether to notify affected users.", expect: ["PDPL_ART_20", "PDPL_IR_ART_24"] },
  { id: "consent-blanket", query: "By using our service you automatically agree to all processing of your personal data.", expect: ["PDPL_ART_5", "PDPL_IR_ART_11"] },
  { id: "health-data", query: "Our app collects your health and medical records to personalise services.", expect: ["PDPL_ART_23", "PDPL_IR_ART_26"] },
  { id: "credit-data", query: "We use your credit information and credit score to make marketing decisions.", expect: ["PDPL_IR_ART_27", "PDPL_ART_24"] },
  { id: "delivery-guarantee", query: "We guarantee delivery of every order within 24 hours or your money back.", expect: ["ECL_ART_14", "ECL_ART_13"] },
  { id: "cyber-compliance", query: "Our platform is fully compliant with all NCA Essential Cybersecurity Controls.", expect: ["NCA_ECC_1_7", "NCA_ECC_2_7"] },
  { id: "notice-at-collection", query: "We collect your data during signup but we do not tell you why or how long we keep it.", expect: ["PDPL_IR_ART_4", "PDPL_ART_13"] },
  { id: "data-minimization", query: "We collect as much personal data as possible even if it is not needed for the service.", expect: ["PDPL_IR_ART_19", "PDPL_ART_11"] },
  { id: "purpose-repurposing", query: "Data collected for account setup will also be used for future marketing and analytics.", expect: ["PDPL_ART_10", "PDPL_IR_ART_18"] },
  { id: "retention-forever", query: "We keep your personal data forever even after you delete your account.", expect: ["PDPL_ART_18", "PDPL_IR_ART_8"] },
  { id: "automated-decision", query: "Our AI automatically decides your eligibility based solely on your personal data.", expect: ["PDPL_IR_ART_4", "PDPL_IR_ART_25"] },
  { id: "processor-vendors", query: "We share your data with third-party vendors who process it on our behalf.", expect: ["PDPL_ART_8", "PDPL_IR_ART_17"] },
  { id: "children-data", query: "We collect personal data from children without any parental involvement.", expect: ["PDPL_IR_ART_13"] },
  { id: "pricing-transparency", query: "The advertised price does not include taxes or delivery fees, shown only at checkout.", expect: ["ECL_ART_7", "ECL_ART_8"] },
  { id: "anonymization", query: "We anonymise your data so it can never be linked back to you, then reuse it freely.", expect: ["PDPL_IR_ART_9"] },
];

function recallAt(expected: string[], retrieved: string[], k: number): number {
  const top = new Set(retrieved.slice(0, k));
  const hit = expected.filter((e) => top.has(e)).length;
  return expected.length === 0 ? 1 : hit / expected.length;
}

async function main() {
  const engine = await makeDbSemanticRetrieval();
  console.log(`Retrieval eval — ${GOLD.length} gold cases, k=${K}, pure-semantic (no boost/floor)\n`);

  let sum5 = 0;
  let sum10 = 0;
  let full5 = 0;
  let fullMiss = 0;

  for (const c of GOLD) {
    const bundle = await engine.retrieveBundle({ organizationId: ORG, text: c.query, k: K });
    const retrieved = bundle.primary.map((u) => u.unitKey);
    const r5 = recallAt(c.expect, retrieved, 5);
    const r10 = recallAt(c.expect, retrieved, 10);
    sum5 += r5;
    sum10 += r10;
    if (r5 === 1) full5++;
    if (r10 === 0) fullMiss++;

    const ranks = c.expect
      .map((e) => {
        const idx = retrieved.indexOf(e);
        return idx === -1 ? `${e}:—` : `${e}:#${idx + 1}`;
      })
      .join("  ");
    const flag = r5 === 1 ? "✓" : r10 > 0 ? "~" : "✗";
    console.log(`${flag} ${c.id.padEnd(22)} r@5=${r5.toFixed(2)} r@10=${r10.toFixed(2)}  ${ranks}`);
  }

  const n = GOLD.length;
  console.log("\n──────── summary ────────");
  console.log(`mean recall@5  = ${(sum5 / n).toFixed(3)}`);
  console.log(`mean recall@10 = ${(sum10 / n).toFixed(3)}`);
  console.log(`fully hit @5   = ${full5}/${n}`);
  console.log(`fully missed   = ${fullMiss}/${n}`);
  console.log("\n✓ all expected in top-5   ~ some/all in top-10   ✗ none in top-10");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
