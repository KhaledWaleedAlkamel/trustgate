// Prisma-backed AuditLogger implementation.
// Services that need audit logging take an AuditLogger via dependency injection;
// production wires this prismaAuditLogger, tests wire InMemoryAuditLogger.

import type { AuditEventInput, AuditLogger } from "@/lib/audit/log";
import { prismaAuditRepository } from "./repository";

export const prismaAuditLogger: AuditLogger = {
  async record(event: AuditEventInput) {
    await prismaAuditRepository.create(event);
  },
};

export { recordAuditEvent } from "@/lib/audit/log";
