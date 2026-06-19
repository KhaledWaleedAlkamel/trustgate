// Clear the transactional data to start fresh: audit log + all review records
// (findings, claims, documents, approvals, prompt runs cascade from the review).
// The ingested source corpus (PolicySource / SourceUnit) and org/users are kept.
//
// Run with:  npx tsx --env-file=.env prisma/resetTransactional.ts
//        or: npm run db:reset:transactional
import { prisma } from "@/lib/db/prisma";

async function main() {
  const audit = await prisma.auditEvent.deleteMany({});
  // ReviewRequest cascades to RiskFinding, Claim, ReviewDocument, ApprovalRecord,
  // and PromptRun (onDelete: Cascade in schema.prisma).
  const reviews = await prisma.reviewRequest.deleteMany({});
  console.log(
    `Cleared ${audit.count} audit event(s) and ${reviews.count} review record(s) ` +
      `(+ cascaded findings / claims / approvals / prompt runs). Source corpus kept.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
