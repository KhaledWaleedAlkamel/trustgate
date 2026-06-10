import { prisma } from "@/lib/db/prisma";
import type {
  CreateFindingInput,
  RiskFindingRecord,
} from "./types";

export type { CreateFindingInput, RiskFindingRecord };

export interface FindingsRepository {
  createForReview(input: CreateFindingInput): Promise<RiskFindingRecord>;
  listByReview(reviewRequestId: string): Promise<RiskFindingRecord[]>;
}

export const prismaFindingsRepository: FindingsRepository = {
  async createForReview(input) {
    return prisma.riskFinding.create({
      data: {
        reviewRequestId: input.reviewRequestId,
        claimId: input.claimId ?? null,
        category: input.category,
        severity: input.severity,
        title: input.title,
        explanation: input.explanation,
        evidence: input.evidence ?? null,
        escalationRequired: input.escalationRequired,
      },
    });
  },

  async listByReview(reviewRequestId) {
    return prisma.riskFinding.findMany({
      where: { reviewRequestId },
      orderBy: { createdAt: "asc" },
    });
  },
};
