import { prisma } from "@/lib/db/prisma";
import type { ClaimRecord, CreateClaimInput } from "./types";

export type { ClaimRecord, CreateClaimInput };

export interface ClaimsRepository {
  createForReview(input: CreateClaimInput): Promise<ClaimRecord>;
  listByReview(reviewRequestId: string): Promise<ClaimRecord[]>;
}

export const prismaClaimsRepository: ClaimsRepository = {
  async createForReview(input) {
    return prisma.claim.create({
      data: {
        reviewRequestId: input.reviewRequestId,
        text: input.text,
        claimType: input.claimType,
        sourceStatus: input.sourceStatus,
        confidence: input.confidence ?? null,
      },
    });
  },
  async listByReview(reviewRequestId) {
    return prisma.claim.findMany({
      where: { reviewRequestId },
      orderBy: { createdAt: "asc" },
    });
  },
};
