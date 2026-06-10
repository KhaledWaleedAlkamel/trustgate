// Data access for ApprovalRecord. The only place that touches Prisma for approvals.
// Services depend on the ApprovalsRepository interface, not on Prisma directly.

import { prisma } from "@/lib/db/prisma";
import type { ApprovalRecordRecord, FinalDecision } from "./types";

export interface CreateApprovalRecordInput {
  reviewRequestId: string;
  reviewerId: string;
  decision: FinalDecision;
  comment?: string | null;
}

export interface ApprovalsRepository {
  create(input: CreateApprovalRecordInput): Promise<ApprovalRecordRecord>;
  listByReview(reviewRequestId: string): Promise<ApprovalRecordRecord[]>;
}

export const prismaApprovalsRepository: ApprovalsRepository = {
  async create(input) {
    return prisma.approvalRecord.create({
      data: {
        reviewRequestId: input.reviewRequestId,
        reviewerId: input.reviewerId,
        decision: input.decision,
        comment: input.comment ?? null,
      },
    });
  },
  async listByReview(reviewRequestId) {
    return prisma.approvalRecord.findMany({
      where: { reviewRequestId },
      orderBy: { createdAt: "asc" },
    });
  },
};
