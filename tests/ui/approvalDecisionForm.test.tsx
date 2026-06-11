// Rendering tests for ApprovalDecisionForm.
// The form must surface the safe UI label + a short helper sentence per
// option, and must NEVER show the raw FinalDecision enum identifiers to a
// reviewer. The hidden radio `value` still carries the enum string so the
// form submission and the audit log keep their machine-readable identifier.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { ApprovalDecisionForm } from "@/components/ui/ApprovalDecisionForm";

// The action module re-exports server actions that pull in Prisma. We don't
// invoke them here — the form is only rendered, not submitted — so a stub is
// safe.
vi.mock("@/features/approvals/actions", () => ({
  recordDecisionAction: async () => {},
}));

const ENUM_VALUES = [
  "APPROVED_FOR_USE",
  "NEEDS_REVISION",
  "ESCALATE_TO_LEGAL",
  "REJECTED",
] as const;

const SAFE_LABELS = {
  APPROVED_FOR_USE: "Approved for internal use",
  NEEDS_REVISION: "Needs revision",
  ESCALATE_TO_LEGAL: "Escalate for expert review",
  REJECTED: "Do not use",
} as const;

const HELPER_TEXT = {
  APPROVED_FOR_USE: "Content may be used internally under this review record.",
  NEEDS_REVISION: "Revise the content and review the updated version.",
  ESCALATE_TO_LEGAL: "Send to the appropriate expert owner before use.",
  REJECTED: "Do not use this wording in its current form.",
} as const;

describe("ApprovalDecisionForm — safe labels and helper text", () => {
  beforeEach(() => cleanup());

  it("does not pass an invalid native form action during React rendering", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />);
      const messages = errorSpy.mock.calls.map((args) => args.join(" "));
      expect(messages.join("\n")).not.toMatch(/Invalid value for prop `action`/i);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("renders each safe UI label as visible text", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />);
    for (const v of ENUM_VALUES) {
      expect(screen.getByText(SAFE_LABELS[v])).toBeInTheDocument();
    }
  });

  it("renders the short helper sentence for each decision", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />);
    for (const v of ENUM_VALUES) {
      expect(screen.getByText(HELPER_TEXT[v])).toBeInTheDocument();
    }
  });
});

describe("ApprovalDecisionForm — enum identifiers stay out of visible UI", () => {
  beforeEach(() => cleanup());

  it("does not display any FinalDecision enum identifier as visible text", () => {
    const { container } = render(
      <ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />,
    );
    const visibleText = container.textContent ?? "";
    for (const v of ENUM_VALUES) {
      expect(
        visibleText.includes(v),
        `enum identifier ${v} must not appear in visible UI`,
      ).toBe(false);
    }
  });

  it("still carries each enum identifier on the radio input value attribute (form integrity)", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    const radioValues = new Set(radios.map((r) => r.value));
    for (const v of ENUM_VALUES) {
      expect(
        radioValues.has(v),
        `radio for ${v} must keep its enum-valued submission`,
      ).toBe(true);
    }
  });
});

describe("ApprovalDecisionForm — high-risk badge", () => {
  beforeEach(() => cleanup());

  it("shows the suggestion badge for ESCALATE_TO_LEGAL when riskLevel=RED", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="RED" />);
    const escalateLabel = screen.getByText(SAFE_LABELS.ESCALATE_TO_LEGAL);
    const labelEl = escalateLabel.closest("label") as HTMLElement;
    expect(
      within(labelEl).getByText(/Suggested for high-risk content/i),
    ).toBeInTheDocument();
  });

  it("shows the suggestion badge for ESCALATE_TO_LEGAL when riskLevel=BLACK", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="BLACK" />);
    expect(
      screen.getByText(/Suggested for high-risk content/i),
    ).toBeInTheDocument();
  });

  it("does not show the suggestion badge when riskLevel=YELLOW", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />);
    expect(
      screen.queryByText(/Suggested for high-risk content/i),
    ).toBeNull();
  });

  it("does not show the suggestion badge when riskLevel=GREEN", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="GREEN" />);
    expect(
      screen.queryByText(/Suggested for high-risk content/i),
    ).toBeNull();
  });

  it("does not show the suggestion badge when riskLevel is null", () => {
    render(<ApprovalDecisionForm reviewRequestId="rev_1" riskLevel={null} />);
    expect(
      screen.queryByText(/Suggested for high-risk content/i),
    ).toBeNull();
  });
});

describe("ApprovalDecisionForm — banned wording", () => {
  beforeEach(() => cleanup());

  it("never renders any banned word in visible UI", () => {
    const { container } = render(
      <ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="RED" />,
    );
    const visible = container.textContent ?? "";
    expect(visible).not.toMatch(/legally approved/i);
    expect(visible).not.toMatch(/\bcompliant\b/i);
    expect(visible).not.toMatch(/\bcertified\b/i);
    expect(visible).not.toMatch(/legal opinion/i);
    expect(visible).not.toMatch(/automatic approval/i);
    expect(visible).not.toMatch(/(?<![A-Za-z])safe(?![A-Za-z])/i);
  });

  it("does not show the old 'legal sign-off' / 'certify' framing", () => {
    const { container } = render(
      <ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />,
    );
    const visible = container.textContent ?? "";
    expect(visible).not.toMatch(/legal sign-off/i);
    expect(visible).not.toMatch(/sign-off/i);
    expect(visible).not.toMatch(/\bcertify\b/i);
  });

  it("renders the safer internal-decision framing", () => {
    const { container } = render(
      <ApprovalDecisionForm reviewRequestId="rev_1" riskLevel="YELLOW" />,
    );
    const visible = container.textContent ?? "";
    expect(visible).toMatch(/records a human reviewer.{0,5}s internal decision/i);
    expect(visible).toMatch(
      /does not publish, send, file, or authorize external use/i,
    );
  });
});
