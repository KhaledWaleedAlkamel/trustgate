// Data access for ReviewRequest. ALL Prisma calls for reviews go through here.
// Pages and services must not import @prisma/client directly.

import { prisma } from "@/lib/db/prisma";
import type {
  FinalDecision,
  ReviewMode,
  ReviewRequestRecord,
  ReviewStatus,
} from "./types";

export interface CreateReviewInput {
  organizationId: string;
  createdById: string;
  title: string;
  mode: ReviewMode;
  audience?: string | null;
  riskTolerance?: string | null;
  inputText: string;
  status: ReviewStatus;
}

export interface ListReviewsParams {
  organizationId: string;
  limit?: number;
}

export interface UpdateAnalysisOutcome {
  status: ReviewStatus;
  riskLevel: import("./types").RiskSeverity;
}

export interface UpdateDecisionInput {
  finalDecision: FinalDecision;
  status: ReviewStatus;
}

export interface DashboardCounts {
  total: number;
  readyForReview: number;
  decided: number;
  highRisk: number;
}

export interface ReviewsRepository {
  create(input: CreateReviewInput): Promise<ReviewRequestRecord>;
  listByOrg(params: ListReviewsParams): Promise<ReviewRequestRecord[]>;
  listByStatusInOrg(
    organizationId: string,
    status: ReviewStatus,
  ): Promise<ReviewRequestRecord[]>;
  findByIdInOrg(id: string, organizationId: string): Promise<ReviewRequestRecord | null>;
  updateAnalysisOutcome(
    id: string,
    patch: UpdateAnalysisOutcome,
  ): Promise<ReviewRequestRecord>;
  updateDecision(id: string, patch: UpdateDecisionInput): Promise<ReviewRequestRecord>;
  getDashboardCountsInOrg(organizationId: string): Promise<DashboardCounts>;
}

export type { ReviewRequestRecord };

export const prismaReviewsRepository: ReviewsRepository = {
  async create(input) {
    return prisma.reviewRequest.create({
      data: {
        organizationId: input.organizationId,
        createdById: input.createdById,
        title: input.title,
        mode: input.mode,
        audience: input.audience ?? null,
        riskTolerance: input.riskTolerance ?? null,
        inputText: input.inputText,
        status: input.status,
      },
    });
  },

  async listByOrg({ organizationId, limit = 50 }) {
    return prisma.reviewRequest.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  },

  async listByStatusInOrg(organizationId, status) {
    return prisma.reviewRequest.findMany({
      where: { organizationId, status },
      orderBy: { createdAt: "desc" },
    });
  },

  async findByIdInOrg(id, organizationId) {
    return prisma.reviewRequest.findFirst({ where: { id, organizationId } });
  },

  async updateAnalysisOutcome(id, patch) {
    return prisma.reviewRequest.update({
      where: { id },
      data: { status: patch.status, riskLevel: patch.riskLevel },
    });
  },

  async updateDecision(id, patch) {
    return prisma.reviewRequest.update({
      where: { id },
      data: { status: patch.status, finalDecision: patch.finalDecision },
    });
  },

  async getDashboardCountsInOrg(organizationId) {
    const [total, readyForReview, decided, highRisk] = await Promise.all([
      prisma.reviewRequest.count({ where: { organizationId } }),
      prisma.reviewRequest.count({
        where: { organizationId, status: "READY_FOR_REVIEW" },
      }),
      prisma.reviewRequest.count({
        where: { organizationId, status: "DECIDED" },
      }),
      prisma.reviewRequest.count({
        where: { organizationId, riskLevel: { in: ["RED", "BLACK"] } },
      }),
    ]);
    return { total, readyForReview, decided, highRisk };
  },
};
