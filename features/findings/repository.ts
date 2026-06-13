import { Prisma } from "@prisma/client";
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

// Translate `unknown | null | undefined` into a Prisma JSON value. `null`
// in Prisma JSON columns is ambiguous: Prisma.DbNull writes SQL NULL,
// Prisma.JsonNull writes a JSON null literal. v1 callers only ever pass
// either a validated object or null/undefined meaning "no metadata", so we
// map both to DbNull (the column stays NULL).
function toPrismaJson(
  v: unknown | null | undefined,
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (v === null || v === undefined) return Prisma.DbNull;
  return v as Prisma.InputJsonValue;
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
        metadata: toPrismaJson(input.metadata),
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
