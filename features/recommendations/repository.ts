import { prisma } from "@/lib/db/prisma";
import type { CreateRecommendationInput, RecommendationRecord } from "./types";

export type { CreateRecommendationInput, RecommendationRecord };

export interface RecommendationsRepository {
  createForFinding(input: CreateRecommendationInput): Promise<RecommendationRecord>;
  listByFinding(findingId: string): Promise<RecommendationRecord[]>;
}

export const prismaRecommendationsRepository: RecommendationsRepository = {
  async createForFinding(input) {
    return prisma.recommendation.create({
      data: {
        findingId: input.findingId,
        action: input.action,
        saferWording: input.saferWording ?? null,
        ownerRole: input.ownerRole,
      },
    });
  },
  async listByFinding(findingId) {
    return prisma.recommendation.findMany({
      where: { findingId },
      orderBy: { createdAt: "asc" },
    });
  },
};
