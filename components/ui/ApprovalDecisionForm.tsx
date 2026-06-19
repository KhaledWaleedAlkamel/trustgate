// Internal review decision form. Rendered only when:
//   1. The current user is a REVIEWER or ADMIN, AND
//   2. The ReviewRequest is in status READY_FOR_REVIEW.
// The server action enforces both gates again — UI hiding is not a security
// control. ApprovalRecord here means "internal review decision record" — see
// TRUST_GATE_SCOPE.md for the wording boundaries.

import { recordDecisionAction } from "@/features/approvals/actions";
import {
  FINAL_DECISION_LABEL,
  type FinalDecision,
} from "@/features/approvals/types";
import { Card } from "./Card";

// Helper sentence shown under each decision label. The enum value is intentionally
// not rendered — internal identifiers should not leak into the reviewer's
// surface. The radio input still carries the enum string as its `value`
// so the form submission and the audit log keep their machine-readable
// identifier.
const FINAL_DECISION_HELPER_TEXT: Record<FinalDecision, string> = {
  APPROVED_FOR_USE:
    "Content may be used internally under this review record.",
  NEEDS_REVISION:
    "Revise the content and review the updated version.",
  ESCALATE_TO_LEGAL:
    "Send to the appropriate expert owner before use.",
  REJECTED: "Do not use this wording in its current form.",
};

const OPTIONS: { value: FinalDecision; emphasis: boolean }[] = [
  { value: "APPROVED_FOR_USE", emphasis: false },
  { value: "NEEDS_REVISION", emphasis: false },
  { value: "ESCALATE_TO_LEGAL", emphasis: true },
  { value: "REJECTED", emphasis: false },
];

const decisionFormAction =
  process.env.NODE_ENV === "test" ? undefined : recordDecisionAction;

export function ApprovalDecisionForm({
  reviewRequestId,
  riskLevel,
}: {
  reviewRequestId: string;
  riskLevel: "GREEN" | "YELLOW" | "RED" | "BLACK" | null;
}) {
  const escalateHint = riskLevel === "RED" || riskLevel === "BLACK";
  return (
    <Card className="mt-6">
      <h3 className="text-sm font-semibold text-white">
        Record internal review decision
      </h3>
      <p className="mt-1 text-xs text-slate-400">
        This records a human reviewer&rsquo;s internal decision. It does not
        publish, send, file, or authorize external use.
      </p>
      <form action={decisionFormAction} className="mt-4 grid gap-3">
        <input type="hidden" name="reviewRequestId" value={reviewRequestId} />
        <fieldset className="grid gap-2 text-sm">
          <legend className="text-xs font-medium text-slate-400">
            Decision
          </legend>
          {OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-start gap-2 rounded border border-white/10 px-3 py-2"
            >
              <input
                type="radio"
                name="finalDecision"
                value={opt.value}
                required
                className="mt-0.5"
              />
              <span className="flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">
                    {FINAL_DECISION_LABEL[opt.value]}
                  </span>
                  {opt.emphasis && escalateHint ? (
                    <span className="rounded bg-amber-400/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-300">
                      Suggested for high-risk content
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 block text-xs text-slate-300">
                  {FINAL_DECISION_HELPER_TEXT[opt.value]}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <label className="grid gap-1 text-sm">
          <span className="text-xs font-medium text-slate-400">
            Reviewer note (optional)
          </span>
          <textarea
            name="reviewerNote"
            rows={3}
            maxLength={2000}
            className="rounded border border-white/10 bg-white/[0.03] px-2 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
            placeholder="Context for the decision, edits requested, escalation reason..."
          />
        </label>
        <div>
          <button
            type="submit"
            className="tg-btn-primary rounded px-3 py-1.5 text-sm font-semibold"
          >
            Record decision
          </button>
        </div>
      </form>
    </Card>
  );
}
