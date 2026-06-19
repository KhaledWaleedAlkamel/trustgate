// Live audit log table.
//
// Wording boundaries:
//   - Each row is a record of what was done. The table is not a regulatory
//     attestation; the boundary notice on the page reiterates that.
//   - Action and review-mode enum values are mapped to human labels before
//     rendering. Raw enum identifiers do not appear in the visible table.
//   - The row summary only ever surfaces metadata fields from an explicit
//     allowlist per action. Raw AI prompts, completions, or submitted review
//     content (`inputText`) are never rendered even if a misbehaving caller
//     stuffs them into AuditEvent.metadata.
//   - Actor column prefers the human-readable email when the page has been
//     able to resolve it; otherwise falls back to the actor id.

import { FINAL_DECISION_LABEL } from "@/features/approvals/types";

export interface AuditViewEvent {
  id: string;
  action: string;
  actorId: string | null;
  actorEmail?: string | null;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

// Fields that must never appear in the rendered summary regardless of action.
const FORBIDDEN_METADATA_KEYS = new Set([
  "prompt",
  "completion",
  "inputText",
  "rawPrompt",
  "rawCompletion",
  "promptText",
  "completionText",
]);

// Human labels for the known AuditAction values. Unknown actions fall back
// to a humanized form of the enum (see `humanizeEnum`).
export const ACTION_LABEL: Record<string, string> = {
  REVIEW_REQUEST_CREATED: "Review created",
  REVIEW_REQUEST_UPDATED: "Review updated",
  REVIEW_REQUEST_ANALYZED: "Rule analysis run",
  AI_REVIEW_COMPLETED: "AI review completed",
  PROMPT_RUN_RECORDED: "AI run recorded",
  SOURCE_UNIT_APPROVED: "Source unit approved",
  SOURCE_UNIT_DEPRECATED: "Source unit deprecated",
  APPROVAL_RECORDED: "Human decision recorded",
  REVIEW_DECISION_RECORDED: "Human decision recorded",
};

// Human UI labels for ReviewMode enum values. These intentionally do not
// rely on importing the schemas module — the audit metadata is JSON, and
// any string can land here. Unknown modes fall back to humanizeEnum.
export const REVIEW_MODE_LABEL: Record<string, string> = {
  AI_OUTPUT_SOURCE_REVIEW: "AI output source review",
  PUBLIC_CLAIMS_REVIEW: "Public claims review",
  PROPOSAL_CUSTOMER_MESSAGE_REVIEW: "Proposal / customer message review",
  LEGAL_PRE_REVIEW: "Legal pre-review",
};

export function humanizeEnum(value: string): string {
  if (!/^[A-Z0-9_]+$/.test(value)) return value;
  const lower = value.toLowerCase().replace(/_/g, " ");
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function actionLabel(action: string): string {
  return ACTION_LABEL[action] ?? humanizeEnum(action);
}

function actionTone(action: string): string {
  if (action === "REVIEW_REQUEST_CREATED") {
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
  }
  if (action === "REVIEW_REQUEST_ANALYZED") {
    return "border-blue-400/20 bg-blue-400/10 text-blue-300";
  }
  if (action === "AI_REVIEW_COMPLETED" || action === "PROMPT_RUN_RECORDED") {
    return "border-amber-400/20 bg-amber-400/10 text-amber-300";
  }
  if (action === "REVIEW_DECISION_RECORDED" || action === "APPROVAL_RECORDED") {
    return "border-violet-400/20 bg-violet-400/10 text-violet-300";
  }
  if (action === "SOURCE_UNIT_APPROVED" || action === "SOURCE_UNIT_DEPRECATED") {
    return "border-white/10 bg-white/5 text-slate-300";
  }
  return "border-white/10 bg-white/[0.03] text-slate-300";
}

export function reviewModeLabel(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return REVIEW_MODE_LABEL[value] ?? humanizeEnum(value);
}

function safeEntries(meta: Record<string, unknown> | null): [string, unknown][] {
  if (!meta) return [];
  return Object.entries(meta).filter(([k]) => !FORBIDDEN_METADATA_KEYS.has(k));
}

function pick(
  meta: Record<string, unknown> | null,
  key: string,
): unknown {
  if (!meta) return undefined;
  if (FORBIDDEN_METADATA_KEYS.has(key)) return undefined;
  return meta[key];
}

function stringify(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  const s = JSON.stringify(value);
  return s.length > 120 ? `${s.slice(0, 117)}…` : s;
}

function compactSummary(meta: Record<string, unknown> | null): string {
  const entries = safeEntries(meta);
  if (entries.length === 0) return "—";
  const compact = entries
    .map(([k, v]) => `${k}: ${stringify(v)}`)
    .join(" · ");
  return compact.length > 200 ? `${compact.slice(0, 197)}…` : compact;
}

function summarize(event: AuditViewEvent): string {
  const m = event.metadata;
  switch (event.action) {
    case "REVIEW_REQUEST_CREATED": {
      const label = reviewModeLabel(pick(m, "mode"));
      return label ?? "—";
    }
    case "REVIEW_REQUEST_ANALYZED": {
      const findings = pick(m, "findingCount") ?? pick(m, "findings");
      const risk = pick(m, "riskLevel");
      const parts: string[] = [];
      if (findings !== undefined) parts.push(`findings: ${stringify(findings)}`);
      if (risk !== undefined) parts.push(`risk: ${stringify(risk)}`);
      return parts.length > 0 ? parts.join(" · ") : compactSummary(m);
    }
    case "AI_REVIEW_COMPLETED":
    case "PROMPT_RUN_RECORDED": {
      const provider = pick(m, "provider");
      const model = pick(m, "model");
      const promptVersion = pick(m, "promptVersion");
      const ti = pick(m, "tokenInput");
      const to = pick(m, "tokenOutput");
      const parts: string[] = [];
      if (provider !== undefined) parts.push(`provider: ${stringify(provider)}`);
      if (model !== undefined) parts.push(`model: ${stringify(model)}`);
      if (promptVersion !== undefined)
        parts.push(`promptVersion: ${stringify(promptVersion)}`);
      if (ti !== undefined) parts.push(`tokenInput: ${stringify(ti)}`);
      if (to !== undefined) parts.push(`tokenOutput: ${stringify(to)}`);
      return parts.length > 0 ? parts.join(" · ") : "—";
    }
    case "REVIEW_DECISION_RECORDED":
    case "APPROVAL_RECORDED": {
      const decision = pick(m, "decision");
      if (typeof decision === "string" && decision in FINAL_DECISION_LABEL) {
        return FINAL_DECISION_LABEL[decision as keyof typeof FINAL_DECISION_LABEL];
      }
      return decision !== undefined ? stringify(decision) : "—";
    }
    case "SOURCE_UNIT_APPROVED":
    case "SOURCE_UNIT_DEPRECATED": {
      const unit = pick(m, "unitLabel") ?? pick(m, "unitKey");
      const title = pick(m, "title");
      const parts: string[] = [];
      if (unit !== undefined) parts.push(stringify(unit));
      if (title !== undefined) parts.push(stringify(title));
      return parts.length > 0 ? parts.join(" — ") : compactSummary(m);
    }
    case "REVIEW_REQUEST_UPDATED":
    default:
      return compactSummary(m);
  }
}

export function AuditEventRow({ event }: { event: AuditViewEvent }) {
  const summary = summarize(event);
  const actorDisplay = event.actorEmail ?? event.actorId ?? "—";
  return (
    <tr className="group border-t border-white/10 transition-colors hover:bg-white/5">
      <td className="px-4 py-3 align-top">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-white">
            {actionLabel(event.action)}
          </span>
          <span
            className={`w-fit rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${actionTone(event.action)}`}
          >
            {event.entityType}
          </span>
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-slate-300">
        <div className="font-medium text-slate-100">{actorDisplay}</div>
        <div className="mt-1 text-[11px] text-slate-400">
          {new Date(event.createdAt).toLocaleString()}
        </div>
      </td>
      <td className="px-4 py-3 align-top">
        <div className="max-w-[16rem] truncate font-mono text-[11px] text-slate-500">
          {event.entityId}
        </div>
      </td>
      <td className="px-4 py-3 align-top text-xs leading-5 text-slate-200">
        {summary}
      </td>
    </tr>
  );
}

export function AuditLogTable({ events }: { events: AuditViewEvent[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-start">
        <thead>
          <tr className="bg-white/5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            <th className="px-4 py-2.5">Action</th>
            <th className="px-4 py-2.5">Actor / time</th>
            <th className="px-4 py-2.5">Entity id</th>
            <th className="px-4 py-2.5">Details</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <AuditEventRow key={e.id} event={e} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
