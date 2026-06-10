import { prisma } from "@/lib/db/prisma";
import type { CitationRecord, CreateCitationInput } from "./types";

export type { CitationRecord, CreateCitationInput };

export interface CitationsRepository {
  createForFinding(input: CreateCitationInput): Promise<CitationRecord>;
  listByFinding(findingId: string): Promise<CitationRecord[]>;
}

export const prismaCitationsRepository: CitationsRepository = {
  async createForFinding(input) {
    return prisma.findingSourceCitation.create({
      data: {
        findingId: input.findingId,
        sourceUnitId: input.sourceUnitId,
        quote: input.quote ?? null,
        relevanceNote: input.relevanceNote ?? null,
      },
    });
  },
  async listByFinding(findingId) {
    return prisma.findingSourceCitation.findMany({
      where: { findingId },
      orderBy: { createdAt: "asc" },
    });
  },
};
