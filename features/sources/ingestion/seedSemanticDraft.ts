// Generic semantic seeder: ingest ANY verified draft into Postgres for semantic
// retrieval — persist DRAFT → approve active units → embed + store vectors.
// Idempotent. Used for PDPL, NCA ECC, and any future document.

import { prisma } from "@/lib/db/prisma";
import type { SessionUser } from "@/lib/auth/session";
import { prismaAuditLogger } from "@/features/audit/service";
import {
  DEMO_ORGANIZATION_ID,
  DEMO_USER_ID,
} from "@/features/reviews/seed/demoData";
import {
  createConfiguredEmbedder,
  type BatchEmbedder,
} from "@/lib/sources/fastembedEmbedder";
import {
  IngestionDocumentDraftSchema,
  type IngestionDocumentDraftInput,
} from "./contract";
import { makeIngestionService } from "./persistence";
import { prismaIngestionRepository } from "./prismaRepositories";

export interface SemanticSeedResult {
  sourceKey: string;
  created: number;
  approved: number;
  embedded: number;
  skipped: boolean;
}

export async function ensureDemoTenancy(): Promise<void> {
  await prisma.organization.upsert({
    where: { id: DEMO_ORGANIZATION_ID },
    update: {},
    create: { id: DEMO_ORGANIZATION_ID, name: "Demo Organization (DEMO-ONLY)", slug: "demo-org" },
  });
  await prisma.user.upsert({
    where: { id: DEMO_USER_ID },
    update: {},
    create: {
      id: DEMO_USER_ID,
      organizationId: DEMO_ORGANIZATION_ID,
      email: "dev@local",
      name: "Demo User",
      role: "ADMIN",
    },
  });
}

export async function seedSemanticDraft(
  draftInput: IngestionDocumentDraftInput,
  embedder?: BatchEmbedder,
): Promise<SemanticSeedResult> {
  const draft = IngestionDocumentDraftSchema.parse(draftInput);
  const user: SessionUser = {
    id: DEMO_USER_ID,
    email: "dev@local",
    organizationId: DEMO_ORGANIZATION_ID,
    role: "ADMIN",
  };
  const service = makeIngestionService({
    repo: prismaIngestionRepository,
    audit: prismaAuditLogger,
  });

  const persisted = await service.persistDraft(user, draft);

  const activeUnits = draft.units.filter((u) => u.lifecycleStatus === "ACTIVE");
  const approved = await service.approveUnits(
    user,
    draft.sourceKey,
    activeUnits.map((u) => u.unitKey),
  );

  const emb = embedder ?? (await createConfiguredEmbedder());
  const vectors = await emb.embedDocuments(
    activeUnits.map((u) => [u.title, u.text, u.topicTags.join(" ")].join(" ")),
  );
  const vectorByKey = new Map(activeUnits.map((u, i) => [u.unitKey, vectors[i]]));

  const persistedUnits = await prismaIngestionRepository.listUnitsBySourceInOrg(
    DEMO_ORGANIZATION_ID,
    draft.sourceKey,
  );
  let embedded = 0;
  for (const unit of persistedUnits) {
    const vec = vectorByKey.get(unit.unitKey);
    if (!vec) continue;
    await prisma.sourceUnit.update({
      where: { id: unit.id },
      data: { embedding: vec, embeddingModel: emb.model, embeddedAt: new Date() },
    });
    embedded += 1;
  }

  return {
    sourceKey: draft.sourceKey,
    created: persisted.created,
    approved,
    embedded,
    skipped: persisted.skipped,
  };
}
