// Entrypoint for the semantic source seed. Run with: npm run db:seed:semantic
// Seeds every semantic-retrieval document (PDPL + NCA ECC) into Postgres,
// loading the embedding model once and reusing it across documents.
import { prisma } from "@/lib/db/prisma";
import { createConfiguredEmbedder } from "@/lib/sources/fastembedEmbedder";
import {
  ensureDemoTenancy,
  seedSemanticDraft,
} from "@/features/sources/ingestion/seedSemanticDraft";
import { PDPL_DRAFT } from "@/features/sources/ingestion/fixtures/pdpl";
import { NCA_ECC_DRAFT } from "@/features/sources/ingestion/fixtures/ncaEcc";
import { ECL_DRAFT } from "@/features/sources/ingestion/fixtures/ecommerceLawFull";

(async () => {
  await ensureDemoTenancy();
  // EMBEDDING_MODEL chooses BGE (default) or multilingual E5 (Arabic). The query
  // engine reads the same env, so documents and queries always share a model.
  const embedder = await createConfiguredEmbedder(); // load the model once
  console.log("Seeding with embedder:", embedder.model, `(${embedder.dimensions}-dim)`);
  for (const draft of [PDPL_DRAFT, NCA_ECC_DRAFT, ECL_DRAFT]) {
    const result = await seedSemanticDraft(draft, embedder);
    console.log("Seeded:", result);
  }
})()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
