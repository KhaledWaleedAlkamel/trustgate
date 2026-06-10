import { describe, it, expect } from "vitest";
import { InMemoryAuditLogger } from "@/lib/audit/log";

describe("InMemoryAuditLogger", () => {
  it("captures events in order", async () => {
    const logger = new InMemoryAuditLogger();
    await logger.record({
      organizationId: "org_A",
      actorId: "u_1",
      action: "REVIEW_REQUEST_CREATED",
      entityType: "ReviewRequest",
      entityId: "rev_1",
    });
    await logger.record({
      organizationId: "org_A",
      actorId: "u_1",
      action: "REVIEW_REQUEST_UPDATED",
      entityType: "ReviewRequest",
      entityId: "rev_1",
    });
    expect(logger.events).toHaveLength(2);
    expect(logger.events.map((e) => e.action)).toEqual([
      "REVIEW_REQUEST_CREATED",
      "REVIEW_REQUEST_UPDATED",
    ]);
  });
});
