// Data access for AuditEvent.

import { prisma } from "@/lib/db/prisma";
import type { AuditEventInput } from "@/lib/audit/log";

export interface AuditRepository {
  create(event: AuditEventInput): Promise<void>;
}

export const prismaAuditRepository: AuditRepository = {
  async create(event) {
    await prisma.auditEvent.create({
      data: {
        organizationId: event.organizationId,
        actorId: event.actorId,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        metadata: (event.metadata ?? undefined) as object | undefined,
      },
    });
  },
};
