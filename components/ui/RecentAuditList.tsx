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

export function RecentAuditList({
  events,
}: {
  events: RecentAuditView[];
}) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-slate-600">No recent audit events yet.</p>
    );
  }
  return (
    <ul className="divide-y divide-slate-200">
      {events.map((e) => {
        const actor = e.actorEmail ?? e.actorId ?? "—";
        return (
          <li key={e.id} className="py-2 first:pt-0 last:pb-0">
            <div className="text-sm font-medium text-slate-900">
              {actionLabel(e.action)}
            </div>
            <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-slate-500">
              <span className="truncate">{actor}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={new Date(e.createdAt).toISOString()}>
                {new Date(e.createdAt).toLocaleString()}
              </time>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
