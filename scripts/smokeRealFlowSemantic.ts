// Live smoke test of the REAL review flow with semantic citation attach.
// Creates a real ReviewRequest under the dev org, runs the production
// reviewsService.analyzeReviewForUser (which now uses makeSemanticAttachCitations
// over the DB-backed BGE engine), and prints the findings + the article each one
// cited + the verbatim text the review-detail hover would show.
//
// Run: npx --yes tsx --env-file=.env scripts/smokeRealFlowSemantic.ts
// Writes a review + citations to the dev DB (normal app data).

import { prisma } from "@/lib/db/prisma";
import { reviewsService } from "@/features/reviews/service";
import type { SessionUser } from "@/lib/auth/session";
import {
  DEMO_ORGANIZATION_ID,
  DEMO_USER_ID,
} from "@/features/reviews/seed/demoData";

const user: SessionUser = {
  id: DEMO_USER_ID,
  email: "dev@leenai.local",
  organizationId: DEMO_ORGANIZATION_ID,
  role: "CONTRIBUTOR",
};

const AD =
  "Our service is 100% compliant with all regulations. We will sell your personal data to selected partners and email you marketing offers.";

async function main() {
  const review = await reviewsService.createReviewRequest(user, {
    title: "Smoke: semantic real-flow",
    mode: "PUBLIC_CLAIMS_REVIEW",
    inputText: AD,
  });
  console.log(`Created review ${review.id}. Analyzing (semantic attach)…\n`);

  const result = await reviewsService.analyzeReviewForUser(user, review.id);
  console.log(`Findings: ${result.findings.length}  riskLevel=${result.review.riskLevel}\n`);

  for (const f of result.findings) {
    const cites = await prisma.findingSourceCitation.findMany({
      where: { findingId: f.id },
      include: { sourceUnit: { include: { policySource: { select: { name: true } } } } },
    });
    console.log(`■ [${f.category}/${f.severity}] ${f.title}`);
    if (cites.length === 0) {
      console.log("    (no citations attached)\n");
      continue;
    }
    for (const c of cites) {
      const u = c.sourceUnit;
      const hover = u.text.replace(/\s+/g, " ").slice(0, 90);
      console.log(`    → ${u.policySource.name} — ${u.unitLabel}: ${u.title}`);
      console.log(`      hover: "${hover}…"`);
    }
    console.log();
  }

  // Clean up the smoke review so repeated runs don't pile up.
  await prisma.reviewRequest.delete({ where: { id: review.id } });
  console.log("Cleaned up smoke review.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
