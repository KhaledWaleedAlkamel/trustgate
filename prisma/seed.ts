// Prisma seed entrypoint.
//
// Run with:  npx prisma db seed
// (the runner is configured in package.json under "prisma.seed".)
//
// What it does, in order:
//   1. Idempotently seeds the Saudi E-Commerce Law corpus (one PolicySource +
//      26 source units + 8 dependency rows) so the citation pipeline has
//      something to retrieve. See `features/sources/seed/ecommerceLaw.ts`.
//   2. Seeds the synthetic demo reviews so a presenter can open `/queue`,
//      `/reviews`, and `/reviews/[id]/report` without typing anything live.
//      See `features/reviews/seed/demoData.ts`.
//
// All content is obviously synthetic. There is no real client, no real
// confidential matter, and no real personal data. See `docs/DEMO_DATA.md`.

import { PrismaClient } from "@prisma/client";
import { prismaReviewsRepository } from "@/features/reviews/repository";
import { prismaClaimsRepository } from "@/features/claims/repository";
import { prismaFindingsRepository } from "@/features/findings/repository";
import { prismaRecommendationsRepository } from "@/features/recommendations/repository";
import { prismaApprovalsRepository } from "@/features/approvals/repository";
import { prismaCitationsRepository } from "@/features/citations/repository";
import {
  prismaCitationReadRepository,
  prismaSourcesRepository,
} from "@/features/sources/repository";
import { makeCitationRetrievalService } from "@/features/sources/citationRetrieval";
import { makeAttachCitations } from "@/features/citations/attachmentService";
import { seedECommerceLaw } from "@/features/sources/seed/ecommerceLaw";
import {
  IPCP_SOURCE_KEY,
  seedInternalProposalPolicy,
} from "@/features/sources/seed/internalProposalPolicy";
import { seedPdplDemoSourceUnits } from "@/features/sources/seed/pdplDemo";
import { seedNcaEccDemoSourceUnits } from "@/features/sources/seed/ncaEccDemo";
import {
  DEMO_ORGANIZATION_ID,
  DEMO_USER_ID,
  seedDemoReviews,
} from "@/features/reviews/seed/demoData";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  // 1. Tenancy. PolicySource → Organization and ReviewRequest → User are
  //    onDelete: Cascade FKs in the schema, so the parents must exist before
  //    any child rows are written. We use upserts keyed on the well-known
  //    demo ids so re-running the seed is a no-op for these rows.
  await prisma.organization.upsert({
    where: { id: DEMO_ORGANIZATION_ID },
    update: {},
    create: {
      id: DEMO_ORGANIZATION_ID,
      name: "Demo Organization (DEMO-ONLY)",
      slug: "demo-org",
    },
  });
  await prisma.user.upsert({
    where: { id: DEMO_USER_ID },
    update: {},
    create: {
      id: DEMO_USER_ID,
      organizationId: DEMO_ORGANIZATION_ID,
      // The dev session hardcodes this email. See lib/auth/session.ts.
      email: "dev@local",
      name: "Demo User",
      role: "ADMIN",
    },
  });
  console.log("Tenancy upserts complete (Organization + User).");

  // 2. ECL source corpus. The seed checks for an existing source key and
  //    short-circuits if already present.
  const existingSource = await prisma.policySource.findUnique({
    where: {
      organizationId_sourceKey: {
        organizationId: DEMO_ORGANIZATION_ID,
        sourceKey: "sa-ecommerce-law",
      },
    },
  });
  if (!existingSource) {
    await seedECommerceLaw(
      { sources: prismaSourcesRepository },
      DEMO_ORGANIZATION_ID,
    );
    console.log("Seeded Saudi E-Commerce Law source corpus.");
  } else {
    console.log("ECL source corpus already present — skipping.");
  }

  // 2b. [DEMO] Draft Internal Proposal & Commercial Commitments Policy.
  //     DEMO / DRAFT content only — NOT an approved real company policy.
  //     It exists to demonstrate how an internal policy can ground findings
  //     during a Trust Gate demo, and must be replaced by manager-approved
  //     policy text before any real pilot use.
  //     Idempotent by (organizationId + sourceKey). `approvalStatus` on the
  //     seeded units means retrieval / citation eligibility only — not legal
  //     or compliance authority.
  const existingIpcp = await prisma.policySource.findUnique({
    where: {
      organizationId_sourceKey: {
        organizationId: DEMO_ORGANIZATION_ID,
        sourceKey: IPCP_SOURCE_KEY,
      },
    },
  });
  if (!existingIpcp) {
    await seedInternalProposalPolicy(
      { sources: prismaSourcesRepository },
      DEMO_ORGANIZATION_ID,
    );
    console.log("Seeded Internal Proposal & Commercial Commitments Policy.");
  } else {
    console.log("Internal proposal policy already present — skipping.");
  }

  // 2c. PDPL demo source units. This seeds only the first three manually
  //     verified English-PDF source units for demo retrieval. Verification
  //     status is "verified for demo"; pilot approval and Arabic governing
  //     text verification remain pending. SourceUnit approval means
  //     retrieval / citation eligibility only.
  const pdpl = await seedPdplDemoSourceUnits(
    { sources: prismaSourcesRepository },
    DEMO_ORGANIZATION_ID,
  );
  if (pdpl.created) {
    console.log("Seeded PDPL demo source units.");
  } else {
    console.log("PDPL demo source units already present — skipping.");
  }

  // 2d. NCA ECC selective demo source units. This seeds only four manually
  //     selected control-area source units for demo/internal retrieval. NCA
  //     ECC remains SELECTIVE, not full-document ingestion. Pilot approval and
  //     Arabic governing text verification remain pending. SourceUnit approval
  //     means retrieval / citation eligibility only.
  const ncaEcc = await seedNcaEccDemoSourceUnits(
    { sources: prismaSourcesRepository },
    DEMO_ORGANIZATION_ID,
  );
  if (ncaEcc.created) {
    console.log("Seeded NCA ECC selective demo source units.");
  } else {
    console.log("NCA ECC selective demo source units already present — skipping.");
  }

  // 3. Demo reviews. Idempotent via the [DEMO] title marker.
  const attachCitations = makeAttachCitations({
    citations: prismaCitationsRepository,
    retrieval: makeCitationRetrievalService({
      repo: prismaCitationReadRepository,
    }),
  });
  const result = await seedDemoReviews({
    reviews: prismaReviewsRepository,
    claims: prismaClaimsRepository,
    findings: prismaFindingsRepository,
    recommendations: prismaRecommendationsRepository,
    approvals: prismaApprovalsRepository,
    attachCitations,
  });
  if (result.created > 0) {
    console.log(`Seeded ${result.created} synthetic demo review(s).`);
  } else {
    console.log(
      `Demo reviews already present (skipped ${result.skipped} existing record(s)).`,
    );
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
