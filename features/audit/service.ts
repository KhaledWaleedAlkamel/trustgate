// Audit feature service.
//
// Write side: services that need audit logging take an AuditLogger via DI;
// production wires `prismaAuditLogger`, tests wire `InMemoryAuditLogger`.
//
// Read side: `makeAuditService({ repo })` exposes `listRecentForUser(user, limit)`.
// Read-only, org-scoped, role-gated (VIEWER and up), hard-capped at 50 rows.

import type { SessionUser, UserRole } from "@/lib/auth/session";
import { assertRole } from "@/lib/security/roles";
import type { AuditEventInput, AuditLogger } from "@/lib/audit/log";
import type { AuditRepository } from "./repository";
import { prismaAuditRepository } from "./repository";
import type { AuditEventRecord } from "./types";

const READ_ROLES: UserRole[] = ["VIEWER", "CONTRIBUTOR", "REVIEWER", "ADMIN"];
const MAX_LIMIT = 50;

export const prismaAuditLogger: AuditLogger = {
  async record(event: AuditEventInput) {
    await prismaAuditRepository.create(event);
  },
};

export interface AuditServiceDeps {
  repo: AuditRepository;
}

export interface EnrichedAuditEvent extends AuditEventRecord {
  actorEmail: string | null;
}

export function makeAuditService(deps: AuditServiceDeps) {
  const { repo } = deps;
  return {
    async listRecentForUser(
      user: SessionUser,
      limit: number = MAX_LIMIT,
    ): Promise<AuditEventRecord[]> {
      assertRole(user, READ_ROLES);
      const capped = Math.min(Math.max(limit, 0), MAX_LIMIT);
      return repo.listByOrg(user.organizationId, capped);
    },

    async listRecentEnrichedForUser(
      user: SessionUser,
      limit: number = MAX_LIMIT,
    ): Promise<EnrichedAuditEvent[]> {
      assertRole(user, READ_ROLES);
      const capped = Math.min(Math.max(limit, 0), MAX_LIMIT);
      const events = await repo.listByOrg(user.organizationId, capped);
      const uniqueActorIds = Array.from(
        new Set(
          events
            .map((e) => e.actorId)
            .filter((id): id is string => typeof id === "string" && id.length > 0),
        ),
      );
      const emails = await repo.findActorEmailsInOrg(
        user.organizationId,
        uniqueActorIds,
      );
      return events.map((e) => ({
        ...e,
        actorEmail: e.actorId ? emails[e.actorId] ?? null : null,
      }));
    },
  };
}

export const auditService = makeAuditService({ repo: prismaAuditRepository });

export { recordAuditEvent } from "@/lib/audit/log";
