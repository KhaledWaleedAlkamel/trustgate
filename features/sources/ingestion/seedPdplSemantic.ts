// PDPL-specific convenience wrapper around the generic semantic seeder.
// Kept for direct/standalone use; the main runner (prisma/seedSemantic.ts)
// seeds all documents via seedSemanticDraft.

import { PDPL_DRAFT } from "./fixtures/pdpl";
import {
  ensureDemoTenancy,
  seedSemanticDraft,
  type SemanticSeedResult,
} from "./seedSemanticDraft";

export async function seedPdplSemantic(): Promise<SemanticSeedResult> {
  await ensureDemoTenancy();
  return seedSemanticDraft(PDPL_DRAFT);
}
