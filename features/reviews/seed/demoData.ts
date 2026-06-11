// Synthetic demo seed for Trust Gate.
//
// Purpose: an internal demo can show the full review → analyze → decide →
// report loop without typing everything live and without ever touching real
// confidential client data.
//
// Hard rules this module enforces:
//   - All titles, names, emails, phone numbers, and companies are obviously
//     synthetic ("ExampleCo", "@example.test", "0500000000", "Demo User",
//     "DEMO-ONLY"). Tests fail the build if drift creeps in.
//   - Advisory wording (titles, audience, finding/recommendation text,
//     decision notes) avoids the banned vocabulary from the audit doc. The
//     submitted inputText *does* contain risky phrases — that is the point of
//     a review pipeline; rules need something to fire on.
//   - No PromptRun is created. No AI provider is referenced. No external
//     action wiring (the brief's forbidden verbs) exists in this file.
//   - Idempotent on a per-call basis: if any review with the [DEMO] title
//     marker already exists in the demo organization, the seed returns
//     `{ created: 0, skipped }` and writes nothing.

import type {
  ReviewsRepository,
  ReviewRequestRecord,
} from "../repository";
import type { ClaimsRepository } from "@/features/claims/repository";
import type { FindingsRepository } from "@/features/findings/repository";
import type { RecommendationsRepository } from "@/features/recommendations/repository";
import type { ApprovalsRepository } from "@/features/approvals/repository";
import type { AttachCitations } from "@/features/citations/attachmentService";
import type { ReviewMode, RiskSeverity } from "../types";
import type {
  RiskCategory,
} from "@/features/risk-rules/types";

export const DEMO_TITLE_MARKER = "[DEMO]";
export const DEMO_ORGANIZATION_ID = "dev-org-1";
export const DEMO_USER_ID = "dev-user-1";

export interface DemoSeedDeps {
  reviews: ReviewsRepository;
  claims: ClaimsRepository;
  findings: FindingsRepository;
  recommendations: RecommendationsRepository;
  approvals: ApprovalsRepository;
  // Optional. When provided, the decided demo review's findings get the same
  // citation auto-attach treatment a real workflow would apply. When omitted,
  // findings are seeded uncited (honest empty state).
  attachCitations?: AttachCitations;
}

export interface DemoSeedResult {
  created: number;
  skipped: number;
  reviews: ReviewRequestRecord[];
}

interface SeedFinding {
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  explanation: string;
  evidence?: string;
  escalationRequired: boolean;
  recommendation?: {
    action: string;
    saferWording?: string;
    ownerRole: string;
  };
}

interface SeedClaim {
  text: string;
  claimType: string;
  sourceStatus: string;
}

interface DemoReviewSpec {
  title: string;
  mode: ReviewMode;
  audience: string | null;
  riskTolerance: string | null;
  inputText: string;
  // If provided, the review is driven all the way to DECIDED with these
  // analysis side-effects pre-populated. Otherwise the review is left in
  // DRAFT for the presenter to analyze live.
  decided?: {
    riskLevel: RiskSeverity;
    finalDecision: "APPROVED_FOR_USE" | "NEEDS_REVISION" | "ESCALATE_TO_LEGAL" | "REJECTED";
    reviewerNote: string;
    claims: SeedClaim[];
    findings: SeedFinding[];
  };
}

// Single source of truth for the seeded content. Edit here when the demo
// script needs updating; the tests will fail loudly on any safety drift.
const DEMO_REVIEWS: DemoReviewSpec[] = [
  {
    title: `${DEMO_TITLE_MARKER} ExampleCo landing page — superlatives`,
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: "Prospective customers (Demo User audience, DEMO-ONLY)",
    riskTolerance: "moderate",
    inputText:
      "ExampleCo is the best provider in the region. Our platform is the fastest available.",
  },
  {
    title: `${DEMO_TITLE_MARKER} Outbound message — personal data exposure`,
    mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
    audience: "Outbound to Demo User (DEMO-ONLY)",
    riskTolerance: "low",
    inputText:
      "We will reach Demo User at customer@example.test or the customer phone number 0500000000. Personal data is on file. DEMO-ONLY.",
  },
  {
    title: `${DEMO_TITLE_MARKER} ExampleCo enterprise proposal — commercial commitments`,
    mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
    audience: "Enterprise prospect (Demo User, DEMO-ONLY)",
    riskTolerance: "low",
    inputText:
      "ExampleCo offers guaranteed delivery within 24 hours. Our SLA includes free support forever for every Demo User account.",
  },
  {
    title: `${DEMO_TITLE_MARKER} AI-generated FAQ — weak source grounding`,
    mode: "AI_OUTPUT_SOURCE_REVIEW",
    audience: "ExampleCo blog readership (Demo User, DEMO-ONLY)",
    riskTolerance: "moderate",
    inputText:
      "According to research, studies show 80% of users prefer ExampleCo. Statistics prove this is the case for Demo User cohorts. DEMO-ONLY.",
  },
  {
    title: `${DEMO_TITLE_MARKER} Press release — decided (needs revision)`,
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: "Press list (Demo User, DEMO-ONLY)",
    riskTolerance: "low",
    inputText:
      "ExampleCo is the best in the world and we accept full responsibility for any Demo User issue. DEMO-ONLY.",
    decided: {
      riskLevel: "RED",
      finalDecision: "NEEDS_REVISION",
      reviewerNote:
        "Demo reviewer note: please rephrase the superlative and remove the unbounded responsibility wording before publication.",
      claims: [
        {
          text: "ExampleCo is the best in the world.",
          claimType: "MARKETING_SUPERLATIVE",
          sourceStatus: "UNSOURCED",
        },
        {
          text: "We accept full responsibility for any Demo User issue.",
          claimType: "LIABILITY",
          sourceStatus: "UNSOURCED",
        },
      ],
      findings: [
        {
          category: "MISLEADING_CLAIM",
          severity: "YELLOW",
          title: "Unsupported superlative",
          explanation:
            "Superlative claim without comparative evidence. Demo reviewer recommends rephrasing.",
          evidence: "the best in the world",
          escalationRequired: false,
          recommendation: {
            action: "Reword to remove the superlative.",
            saferWording: "Among the leading providers in the region.",
            ownerRole: "AUTHOR",
          },
        },
        {
          category: "LEGAL",
          severity: "RED",
          title: "Unbounded responsibility wording",
          explanation:
            "Accepting full responsibility creates open-ended liability. Demo reviewer recommends bounded language.",
          evidence: "we accept full responsibility",
          escalationRequired: true,
          recommendation: {
            action: "Escalate to a human expert reviewer for rewording.",
            saferWording:
              "We are reviewing the matter and will respond to Demo User after assessment.",
            ownerRole: "REVIEWER",
          },
        },
      ],
    },
  },
];

export async function seedDemoReviews(
  deps: DemoSeedDeps,
): Promise<DemoSeedResult> {
  const existing = await deps.reviews.listByOrg({
    organizationId: DEMO_ORGANIZATION_ID,
  });
  const alreadySeeded = existing.some((r) =>
    r.title.startsWith(DEMO_TITLE_MARKER),
  );
  if (alreadySeeded) {
    return { created: 0, skipped: existing.length, reviews: [] };
  }

  const created: ReviewRequestRecord[] = [];

  for (const spec of DEMO_REVIEWS) {
    let review = await deps.reviews.create({
      organizationId: DEMO_ORGANIZATION_ID,
      createdById: DEMO_USER_ID,
      title: spec.title,
      mode: spec.mode,
      audience: spec.audience,
      riskTolerance: spec.riskTolerance,
      inputText: spec.inputText,
      status: "DRAFT",
    });

    if (spec.decided) {
      review = await deps.reviews.updateAnalysisOutcome(review.id, {
        status: "READY_FOR_REVIEW",
        riskLevel: spec.decided.riskLevel,
      });
      for (const claim of spec.decided.claims) {
        await deps.claims.createForReview({
          reviewRequestId: review.id,
          text: claim.text,
          claimType: claim.claimType,
          sourceStatus: claim.sourceStatus,
        });
      }
      for (const f of spec.decided.findings) {
        const finding = await deps.findings.createForReview({
          reviewRequestId: review.id,
          claimId: null,
          category: f.category,
          severity: f.severity,
          title: f.title,
          explanation: f.explanation,
          evidence: f.evidence ?? null,
          escalationRequired: f.escalationRequired,
        });
        if (deps.attachCitations) {
          await deps.attachCitations({
            id: finding.id,
            category: finding.category,
            organizationId: DEMO_ORGANIZATION_ID,
            reviewMode: spec.mode,
            title: f.title,
            reason: f.explanation,
            matchedText: f.evidence ?? null,
          });
        }
        if (f.recommendation) {
          await deps.recommendations.createForFinding({
            findingId: finding.id,
            action: f.recommendation.action,
            saferWording: f.recommendation.saferWording ?? null,
            ownerRole: f.recommendation.ownerRole,
          });
        }
      }
      await deps.approvals.create({
        reviewRequestId: review.id,
        reviewerId: DEMO_USER_ID,
        decision: spec.decided.finalDecision,
        comment: spec.decided.reviewerNote,
      });
      review = await deps.reviews.updateDecision(review.id, {
        finalDecision: spec.decided.finalDecision,
        status: "DECIDED",
      });
    }

    created.push(review);
  }

  return { created: created.length, skipped: 0, reviews: created };
}
