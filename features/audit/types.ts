export type { AuditAction, AuditEventInput } from "@/lib/audit/log";

// Read-side projection of a persisted AuditEvent. Intentionally narrower
// than the Prisma row — pages and services that *read* the audit log talk
// in these terms, not Prisma types.
export interface AuditEventRecord {
  id: string;
  organizationId: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}
