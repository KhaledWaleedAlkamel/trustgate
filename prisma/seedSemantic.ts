// Entrypoint for the semantic source seed. Run with: npm run db:seed:semantic
// Seeds every semantic-retrieval document (PDPL + NCA ECC) into Postgres,
// loading the embedding model once and reusing it across documents.
import { prisma } from "@/lib/db/prisma";
import { createFastembedEmbedder } from "@/lib/sources/fastembedEmbedder";
import {
  ensureDemoTenancy,
  seedSemanticDraft,
} from "@/features/sources/ingestion/seedSemanticDraft";
import { PDPL_DRAFT } from "@/features/sources/ingestion/fixtures/pdpl";
import { NCA_ECC_DRAFT } from "@/features/sources/ingestion/fixtures/ncaEcc";
import { ECL_DRAFT } from "@/features/sources/ingestion/fixtures/ecommerceLawFull";
import { PDPL_IR_DRAFT } from "@/features/sources/ingestion/fixtures/pdplImplementingRegulation";
import { GENAI_DRAFT } from "@/features/sources/ingestion/fixtures/genaiGuidelines";

(async () => {
  await ensureDemoTenancy();
  const embedder = await createFastembedEmbedder(); // load the model once
  for (const draft of [PDPL_DRAFT, NCA_ECC_DRAFT, ECL_DRAFT, PDPL_IR_DRAFT, GENAI_DRAFT]) {
    const result = await seedSemanticDraft(draft, embedder);
    console.log("Seeded:", result);
  }
})()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
