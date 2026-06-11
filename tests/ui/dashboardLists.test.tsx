// Dashboard polish v1 — render tests for the two list components that
// replaced the placeholder cards. These exercise the components directly
// because importing the dashboard page would pull in Prisma transitively.

import { describe, it, expect, beforeEach } from "vitest";
import { render, cleanup, screen } from "@testing-library/react";
import {
  RecentReviewsList,
  type RecentReviewView,
} from "@/components/ui/RecentReviewsList";
import {
  RecentAuditList,
  type RecentAuditView,
} from "@/components/ui/RecentAuditList";

function review(overrides: Partial<RecentReviewView> = {}): RecentReviewView {
  return {
    id: "rev_1",
    title: "Quarterly newsletter",
    mode: "PUBLIC_CLAIMS_REVIEW",
    status: "READY_FOR_REVIEW",
    riskLevel: "YELLOW",
    createdAt: new Date("2026-06-10T10:00:00Z"),
    ...overrides,
  };
}

function audit(overrides: Partial<RecentAuditView> = {}): RecentAuditView {
  return {
    id: "ev_1",
    action: "REVIEW_REQUEST_CREATED",
    actorId: "u_actor",
    actorEmail: null,
    createdAt: new Date("2026-06-10T10:00:00Z"),
    ...overrides,
  };
}

describe("RecentReviewsList", () => {
  beforeEach(() => cleanup());

  it("renders one row per review when data exists", () => {
    render(
      <RecentReviewsList
        reviews={[
          review({ id: "rev_1", title: "First" }),
          review({ id: "rev_2", title: "Second" }),
        ]}
      />,
    );
    expect(screen.getByText("First")).toBeInTheDocument();
    expect(screen.getByText("Second")).toBeInTheDocument();
  });

  it("renders the empty-state copy when no reviews exist", () => {
    render(<RecentReviewsList reviews={[]} />);
    expect(screen.getByText(/No recent reviews yet\./)).toBeInTheDocument();
  });

  it("renders human-readable review mode labels, never the raw enum", () => {
    const { container } = render(
      <RecentReviewsList
        reviews={[
          review({ mode: "PUBLIC_CLAIMS_REVIEW" }),
          review({
            id: "rev_2",
            mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
          }),
          review({ id: "rev_3", mode: "AI_OUTPUT_SOURCE_REVIEW" }),
          review({ id: "rev_4", mode: "LEGAL_PRE_REVIEW" }),
        ]}
      />,
    );
    expect(screen.getByText(/Public claims review/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Proposal.*customer message review/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/AI output source review/i)).toBeInTheDocument();
    expect(screen.getByText(/Legal pre-review/i)).toBeInTheDocument();
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/PUBLIC_CLAIMS_REVIEW/);
    expect(text).not.toMatch(/PROPOSAL_CUSTOMER_MESSAGE_REVIEW/);
    expect(text).not.toMatch(/AI_OUTPUT_SOURCE_REVIEW/);
    expect(text).not.toMatch(/LEGAL_PRE_REVIEW/);
  });

  it("does not render review inputText / submitted content", () => {
    // The list view never sees inputText — type guarantee. Sanity-check that
    // the component does not somehow surface fields it was not given.
    const r = review({ title: "Public title only" });
    // Inject a forbidden field at runtime to mimic a misbehaving caller.
    (r as unknown as { inputText: string }).inputText =
      "PRIVATE CONTENT UNDER REVIEW";
    const { container } = render(<RecentReviewsList reviews={[r]} />);
    expect(container.textContent ?? "").not.toMatch(
      /PRIVATE CONTENT UNDER REVIEW/,
    );
  });
});

describe("RecentAuditList", () => {
  beforeEach(() => cleanup());

  it("renders one row per audit event when data exists", () => {
    render(
      <RecentAuditList
        events={[
          audit({ id: "ev_1", action: "REVIEW_REQUEST_CREATED" }),
          audit({ id: "ev_2", action: "AI_REVIEW_COMPLETED" }),
        ]}
      />,
    );
    expect(screen.getByText(/Review created/i)).toBeInTheDocument();
    expect(screen.getByText(/AI review completed/i)).toBeInTheDocument();
  });

  it("renders the empty-state copy when no events exist", () => {
    render(<RecentAuditList events={[]} />);
    expect(
      screen.getByText(/No recent audit events yet\./),
    ).toBeInTheDocument();
  });

  it("renders human-readable audit action labels, never the raw enum", () => {
    const cases: { action: string; label: RegExp }[] = [
      { action: "REVIEW_REQUEST_CREATED", label: /Review created/i },
      { action: "REVIEW_REQUEST_ANALYZED", label: /Rule analysis run/i },
      { action: "AI_REVIEW_COMPLETED", label: /AI review completed/i },
      { action: "REVIEW_DECISION_RECORDED", label: /Human decision recorded/i },
    ];
    for (const c of cases) {
      cleanup();
      const { container } = render(
        <RecentAuditList events={[audit({ action: c.action })]} />,
      );
      expect(screen.getByText(c.label)).toBeInTheDocument();
      expect(container.textContent ?? "").not.toMatch(c.action);
    }
  });

  it("prefers actor email when available, otherwise falls back to actor id", () => {
    const withEmail = render(
      <RecentAuditList
        events={[audit({ actorId: "u_1", actorEmail: "demo@example.test" })]}
      />,
    );
    expect(withEmail.container.textContent ?? "").toMatch(
      /demo@example\.test/,
    );
    cleanup();
    const idOnly = render(
      <RecentAuditList events={[audit({ actorId: "u_1", actorEmail: null })]} />,
    );
    expect(idOnly.container.textContent ?? "").toMatch(/u_1/);
  });

  it("never renders raw prompt / completion / inputText even if metadata leaks them", () => {
    // Inject a metadata-looking object at runtime; the dashboard list takes
    // only the projected fields so the forbidden content must not appear.
    const ev = audit({ action: "AI_REVIEW_COMPLETED" });
    (ev as unknown as { metadata: Record<string, unknown> }).metadata = {
      prompt: "RAW PROMPT MUST NOT APPEAR",
      completion: "RAW COMPLETION MUST NOT APPEAR",
      inputText: "RAW INPUT TEXT MUST NOT APPEAR",
    };
    const { container } = render(<RecentAuditList events={[ev]} />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/RAW PROMPT MUST NOT APPEAR/);
    expect(text).not.toMatch(/RAW COMPLETION MUST NOT APPEAR/);
    expect(text).not.toMatch(/RAW INPUT TEXT MUST NOT APPEAR/);
  });
});
