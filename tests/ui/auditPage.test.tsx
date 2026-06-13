// Structural + render tests for the audit log page.
// We do not invoke the page (its imports pull in Prisma). The structural
// assertions cover layering, copy boundaries, and required UI affordances;
// the formatter render tests cover the safe-summary helper which is the only
// non-trivial UI logic on the page.

import { describe, it, expect, beforeEach } from "vitest";
import { render, cleanup, screen } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import {
  AuditEventRow,
  type AuditViewEvent,
} from "@/components/ui/AuditLogTable";

const PAGE = path.resolve(
  __dirname,
  "..",
  "..",
  "app",
  "(dashboard)",
  "audit",
  "page.tsx",
);

function read() {
  return fs.readFileSync(PAGE, "utf8");
}

describe("audit page — layering", () => {
  it("does not import Prisma directly", () => {
    const src = read();
    expect(src).not.toMatch(/from\s+["']@prisma\/client["']/);
    expect(src).not.toMatch(/from\s+["']@\/lib\/db\/prisma["']/);
  });

  it("calls the audit service through the feature layer", () => {
    const src = read();
    expect(src).toMatch(/auditService/);
    expect(src).toMatch(/listRecent(Enriched)?ForUser/);
  });

  it("uses requireUser() for the current session", () => {
    const src = read();
    expect(src).toMatch(/requireUser\s*\(/);
  });
});

describe("audit page — copy boundaries", () => {
  it("contains the empty-state copy", () => {
    expect(read()).toMatch(/No audit events recorded yet\./);
  });

  it("contains the read-only activity workspace copy", () => {
    const src = read();
    expect(src).toMatch(/Read-only audit trail/i);
    expect(src).toMatch(/Activity overview/i);
    expect(src).toMatch(/Read-only activity record/i);
    expect(src).toMatch(/Audit events support traceability/i);
    expect(src).toMatch(/Not a regulatory attestation/i);
  });

  it("computes summary indicators from the loaded events", () => {
    const src = read();
    expect(src).toMatch(/events\.length/);
    expect(src).toMatch(/countAction\(events, "REVIEW_REQUEST_ANALYZED"\)/);
    expect(src).toMatch(/countAction\(events, "REVIEW_REQUEST_CREATED"\)/);
    expect(src).toMatch(/countAction\(events, "AI_REVIEW_COMPLETED"\)/);
  });

  it("avoids banned wording", () => {
    const src = read();
    expect(src).not.toMatch(/legally approved/i);
    expect(src).not.toMatch(/\bcompliant\b/i);
    expect(src).not.toMatch(/\bcertified\b/i);
    expect(src).not.toMatch(/legal opinion/i);
    expect(src).not.toMatch(/automatic approval/i);
    expect(src).not.toMatch(/(?<![A-Za-z])safe(?![A-Za-z])/i);
    expect(src).not.toMatch(/\bchunk(s|ed|ing)?\b/i);
  });

  it("does not echo a `prompt` or `completion` field name (no raw AI text on screen)", () => {
    const src = read();
    expect(src).not.toMatch(/\bprompt\s*:/i);
    expect(src).not.toMatch(/\bcompletion\s*:/i);
    expect(src).not.toMatch(/inputText/);
  });
});

describe("AuditEventRow — safe summary formatter", () => {
  beforeEach(() => cleanup());

  function row(overrides: Partial<AuditViewEvent>): AuditViewEvent {
    return {
      id: "ev_1",
      action: "REVIEW_REQUEST_CREATED",
      actorId: "u_actor",
      entityType: "ReviewRequest",
      entityId: "rev_1",
      metadata: null,
      createdAt: new Date("2026-06-10T10:00:00Z"),
      ...overrides,
    };
  }

  function table(ev: AuditViewEvent) {
    return render(
      <table>
        <tbody>
          <AuditEventRow event={ev} />
        </tbody>
      </table>,
    );
  }

  it("renders REVIEW_REQUEST_CREATED with the safe review mode label, not the raw enum", () => {
    const { container } = table(
      row({
        action: "REVIEW_REQUEST_CREATED",
        metadata: { mode: "PUBLIC_CLAIMS_REVIEW" },
      }),
    );
    expect(screen.getByText(/Public claims review/i)).toBeInTheDocument();
    expect(container.textContent ?? "").not.toMatch(/PUBLIC_CLAIMS_REVIEW/);
  });

  it("renders each ReviewMode enum value as its safe label, never the raw enum", () => {
    const cases: { enum: string; label: RegExp }[] = [
      { enum: "PUBLIC_CLAIMS_REVIEW", label: /Public claims review/i },
      { enum: "AI_OUTPUT_SOURCE_REVIEW", label: /AI output source review/i },
      {
        enum: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
        label: /Proposal.*customer message review/i,
      },
      { enum: "LEGAL_PRE_REVIEW", label: /Legal pre-review/i },
    ];
    for (const c of cases) {
      cleanup();
      const { container } = table(
        row({ action: "REVIEW_REQUEST_CREATED", metadata: { mode: c.enum } }),
      );
      expect(screen.getByText(c.label)).toBeInTheDocument();
      expect(container.textContent ?? "").not.toMatch(c.enum);
    }
  });

  it("renders the Action column with a human label, not the raw audit-action enum", () => {
    const cases: { action: string; label: RegExp }[] = [
      { action: "REVIEW_REQUEST_CREATED", label: /Review created/i },
      { action: "REVIEW_REQUEST_ANALYZED", label: /Rule analysis run/i },
      { action: "AI_REVIEW_COMPLETED", label: /AI review completed/i },
      { action: "REVIEW_DECISION_RECORDED", label: /Human decision recorded/i },
    ];
    for (const c of cases) {
      cleanup();
      const { container } = table(row({ action: c.action }));
      expect(screen.getByText(c.label)).toBeInTheDocument();
      expect(container.textContent ?? "").not.toMatch(c.action);
    }
  });

  it("renders the actor email when available; otherwise falls back to the actor id", () => {
    cleanup();
    const withEmail = table(
      row({
        actorId: "u_1",
        // The row accepts an optional actorEmail enrichment field.
        ...({ actorEmail: "demo@example.test" } as Partial<AuditViewEvent>),
      }),
    );
    expect(
      withEmail.container.textContent ?? "",
    ).toMatch(/demo@example\.test/);
    expect(withEmail.container.textContent ?? "").not.toMatch(/\bu_1\b/);

    cleanup();
    const withoutEmail = table(row({ actorId: "u_1" }));
    expect(withoutEmail.container.textContent ?? "").toMatch(/u_1/);
  });

  it("renders REVIEW_DECISION_RECORDED with the safe decision label", () => {
    table(
      row({
        action: "REVIEW_DECISION_RECORDED",
        metadata: { decision: "NEEDS_REVISION" },
      }),
    );
    expect(screen.getByText(/Needs revision/)).toBeInTheDocument();
  });

  it("renders AI_REVIEW_COMPLETED with model + token counts, never raw text", () => {
    table(
      row({
        action: "AI_REVIEW_COMPLETED",
        metadata: {
          provider: "mock",
          model: "mock-trust-gate-v1",
          promptVersion: "p1.0",
          tokenInput: 42,
          tokenOutput: 240,
        },
      }),
    );
    expect(screen.getByText(/mock-trust-gate-v1/)).toBeInTheDocument();
    expect(screen.getByText(/provider: mock/)).toBeInTheDocument();
    expect(screen.getByText(/p1\.0/)).toBeInTheDocument();
    expect(screen.getByText(/42/)).toBeInTheDocument();
    expect(screen.getByText(/240/)).toBeInTheDocument();
  });

  it("does NOT render anything if metadata carries a raw prompt or completion field", () => {
    const { container } = table(
      row({
        action: "AI_REVIEW_COMPLETED",
        metadata: {
          model: "mock-trust-gate-v1",
          prompt: "this raw prompt must never appear on screen",
          completion: "neither should this completion text",
        },
      }),
    );
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/this raw prompt must never appear on screen/);
    expect(text).not.toMatch(/neither should this completion text/);
  });

  it("never renders inputText even if a misbehaving caller stuffs it into metadata", () => {
    const { container } = table(
      row({
        action: "REVIEW_REQUEST_CREATED",
        metadata: {
          mode: "PUBLIC_CLAIMS_REVIEW",
          inputText: "private content under review",
        },
      }),
    );
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/private content under review/);
  });

  it("renders unknown actions with a compact metadata summary, not a dump", () => {
    table(
      row({
        action: "SOMETHING_UNKNOWN" as AuditViewEvent["action"],
        metadata: { tinyKey: "tinyValue" },
      }),
    );
    expect(screen.getByText(/tinyKey/)).toBeInTheDocument();
    expect(screen.getByText(/tinyValue/)).toBeInTheDocument();
  });

  it("renders an em-dash when metadata is null", () => {
    table(row({ metadata: null }));
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});
