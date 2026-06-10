import { prisma } from "@/lib/db/prisma";
import type { CreatePromptRunInput, PromptRunRecord } from "./types";

export type { CreatePromptRunInput, PromptRunRecord };

export interface PromptRunsRepository {
  create(input: CreatePromptRunInput): Promise<PromptRunRecord>;
  listByReview(reviewRequestId: string): Promise<PromptRunRecord[]>;
}

export const prismaPromptRunsRepository: PromptRunsRepository = {
  async create(input) {
    return prisma.promptRun.create({ data: input });
  },
  async listByReview(reviewRequestId) {
    return prisma.promptRun.findMany({
      where: { reviewRequestId },
      orderBy: { createdAt: "desc" },
    });
  },
};
