// Compact read-only list of the latest audit events for the dashboard.
//
// Renders only the audit projection — action label, actor email (or id), and
// time. No metadata dump, no raw prompt/completion/inputText exposure.

import { actionLabel } from "./AuditLogTable";
import type { AuditViewEvent } from "./AuditLogTable";

export type RecentAuditView = Pick<
  AuditViewEvent,
  "id" | "action" | "actorId" | "actorEmail" | "createdAt"
>;

function relativeTime(date: Date): string {
  const now = Date.now();
  const t = new Date(date).getTime();
  const diff = Math.max(0, now - t);
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(date).toLocaleDateString();
}

export function RecentAuditList({
  events,
}: {
  events: RecentAuditView[];
}) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
        No recent audit events yet.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-slate-100">
      {events.map((e) => {
        const actor = e.actorEmail ?? e.actorId ?? "—";
        return (
          <li
            key={e.id}
            className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            <span
              aria-hidden="true"
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-medium text-slate-900">
                {actionLabel(e.action)}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-slate-500">
                <span className="truncate">{actor}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <time
                  className="text-slate-400"
                  dateTime={new Date(e.createdAt).toISOString()}
                >
                  {relativeTime(e.createdAt)}
                </time>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
