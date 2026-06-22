// Backfill Arabic citation text (textAr/titleAr) onto already-seeded SourceUnits.
//
// The Arabic lives in each doc's `*.ar.ts` overlay, merged into the draft units.
// Retrieval reads textAr from the DB at runtime, so after wiring a doc's overlay
// we just UPDATE its rows — no re-seed, no rebuild. Idempotent: re-running sets
// the same values. Run with:  npx tsx --env-file=.env scripts/backfillArabic.ts
//
// The English text/title are never touched — these are the display-only Arabic
// parallels for the ad-language citation feature (Phase 2).

import { prisma } from "@/lib/db/prisma";
import { PDPL_DRAFT } from "@/features/sources/ingestion/fixtures/pdpl";
import { PDPL_IR_DRAFT } from "@/features/sources/ingestion/fixtures/pdplImplementingRegulation";
import { NCA_ECC_DRAFT } from "@/features/sources/ingestion/fixtures/ncaEcc";
import { ECL_DRAFT } from "@/features/sources/ingestion/fixtures/ecommerceLawFull";
import { GENAI_DRAFT } from "@/features/sources/ingestion/fixtures/genaiGuidelines";

const DRAFTS = [PDPL_DRAFT, PDPL_IR_DRAFT, NCA_ECC_DRAFT, ECL_DRAFT, GENAI_DRAFT];

async function main() {
  for (const draft of DRAFTS) {
    let updated = 0;
    for (const unit of draft.units) {
      const textAr = (unit as { textAr?: string }).textAr;
      const titleAr = (unit as { titleAr?: string }).titleAr;
      if (!textAr && !titleAr) continue;
      const res = await prisma.sourceUnit.updateMany({
        where: {
          unitKey: unit.unitKey,
          policySource: { sourceKey: draft.sourceKey },
        },
        data: { textAr: textAr ?? null, titleAr: titleAr ?? null },
      });
      updated += res.count;
    }
    console.log(`${draft.sourceKey}: backfilled Arabic on ${updated} unit(s)`);
  }
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
