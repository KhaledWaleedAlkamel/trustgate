// Audit logging interface. Real Prisma writes wired in Step 4.
// Every state-changing action must funnel through recordAuditEvent so we can prove the audit
// requirement (review creation, AI runs, source approvals, human decisions).

export type AuditAction =
  | "REVIEW_REQUEST_CREATED"
  | "REVIEW_REQUEST_UPDATED"
  | "REVIEW_REQUEST_ANALYZED"
  | "AI_REVIEW_COMPLETED"
  | "PROMPT_RUN_RECORDED"
  | "SOURCE_DOCUMENT_INGESTED"
  | "SOURCE_UNIT_APPROVED"
  | "SOURCE_UNIT_DEPRECATED"
  | "APPROVAL_RECORDED"
  | "REVIEW_DECISION_RECORDED";

export interface AuditEventInput {
  organizationId: string;
  actorId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

export interface AuditLogger {
  record(event: AuditEventInput): Promise<void>;
}

// In-memory logger used by tests and the skeleton until DB writes are wired.
export class InMemoryAuditLogger implements AuditLogger {
  public events: AuditEventInput[] = [];
  async record(event: AuditEventInput): Promise<void> {
    this.events.push(event);
  }
}

// Default export resolved lazily so production code can swap to a Prisma-backed logger.
let active: AuditLogger = new InMemoryAuditLogger();

export function setAuditLogger(logger: AuditLogger) {
  active = logger;
}

export function recordAuditEvent(event: AuditEventInput): Promise<void> {
  return active.record(event);
}

export function getAuditLoggerForTests(): InMemoryAuditLogger {
  if (!(active instanceof InMemoryAuditLogger)) {
    throw new Error("Audit logger is not InMemoryAuditLogger in this context");
  }
  return active;
}
