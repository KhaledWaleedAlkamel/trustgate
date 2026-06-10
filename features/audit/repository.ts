// Data access for AuditEvent. ALL Prisma calls for the audit log go through here.

import { prisma } from "@/lib/db/prisma";
import type { AuditEventInput } from "@/lib/audit/log";
import type { AuditEventRecord } from "./types";

export interface AuditRepository {
  create(event: AuditEventInput): Promise<void>;
  listByOrg(organizationId: string, limit?: number): Promise<AuditEventRecord[]>;
  // Org-scoped batch lookup of actor emails. Used by the audit viewer to
  // render `dev@local` instead of `dev-user-1` in the Actor column. The
  // query is bounded by both `organizationId` and the supplied id set, so
  // there is no cross-org leak and no join through the audit table.
  findActorEmailsInOrg(
    organizationId: string,
    actorIds: string[],
  ): Promise<Record<string, string>>;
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

  async listByOrg(organizationId, limit = 50) {
    const rows = await prisma.auditEvent.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.map((r) => ({
      id: r.id,
      organizationId: r.organizationId,
      actorId: r.actorId,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      metadata: (r.metadata as Record<string, unknown> | null) ?? null,
      createdAt: r.createdAt,
    }));
  },

  async findActorEmailsInOrg(organizationId, actorIds) {
    if (actorIds.length === 0) return {};
    const users = await prisma.user.findMany({
      where: { organizationId, id: { in: actorIds } },
      select: { id: true, email: true },
    });
    const out: Record<string, string> = {};
    for (const u of users) out[u.id] = u.email;
    return out;
  },
};
