import { requireUser } from "@/lib/auth/session";
import { auditService } from "@/features/audit/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { AuditLogTable } from "@/components/ui/AuditLogTable";

export const dynamic = "force-dynamic";

function countAction(
  events: Awaited<ReturnType<typeof auditService.listRecentEnrichedForUser>>,
  action: string,
): number {
  return events.filter((event) => event.action === action).length;
}

export default async function AuditPage() {
  const user = await requireUser();
  const events = await auditService.listRecentEnrichedForUser(user);
  const summary = [
    {
      label: "Latest events",
      value: events.length,
      note: "loaded from this organization",
      tone: "border-white/10 bg-white/[0.03] text-white",
    },
    {
      label: "Rule analysis",
      value: countAction(events, "REVIEW_REQUEST_ANALYZED"),
      note: "recent analysis events",
      tone: "border-blue-400/20 bg-blue-400/10 text-blue-300",
    },
    {
      label: "Review created",
      value: countAction(events, "REVIEW_REQUEST_CREATED"),
      note: "recent review starts",
      tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    },
    {
      label: "AI review completed",
      value: countAction(events, "AI_REVIEW_COMPLETED"),
      note: "mock advisory runs",
      tone: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    },
  ];

  return (
    <section className="space-y-6">
      <PageHeader
        title="Audit log"
        subtitle="Read-only audit trail for recent activity in this organization. Showing the latest 50 events; this is not a regulatory attestation."
        actions={<BoundaryNotice variant="inline" />}
      />

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Activity overview
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Counts are computed from the events currently loaded on this page.
            </p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-semibold text-slate-200">
            Read-only activity record
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summary.map((item) => (
            <div
              key={item.label}
              className={`rounded-xl border p-3 shadow-sm ${item.tone}`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                {item.value}
              </p>
              <p className="mt-1 text-xs opacity-70">{item.note}</p>
            </div>
          ))}
        </div>
      </section>

      {events.length === 0 ? (
        <Card className="border-dashed border-white/10 bg-white/5 text-center">
          <p className="text-sm font-semibold text-white">
            No audit events recorded yet.
          </p>
          <p className="mx-auto mt-2 max-w-md text-xs text-slate-400">
            Audit trail entries appear here as reviews are created, analyzed,
            updated, and decided. No fake events are shown.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden border-white/10 bg-white/[0.03] p-0 shadow-sm backdrop-blur">
          <div className="border-b border-white/10 bg-white/[0.03] px-4 py-3">
            <h2 className="text-sm font-semibold text-white">
              Recent audit activity
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Action, actor, time, entity, and details are shown without raw
              submitted text.
            </p>
          </div>
          <AuditLogTable events={events} />
        </Card>
      )}

      <section className="rounded-2xl border border-white/15 bg-slate-950 p-4 text-white shadow-sm">
        <div className="grid gap-3 text-sm md:grid-cols-3">
          <p>Read-only activity record.</p>
          <p>Audit events support traceability.</p>
          <p>Not a regulatory attestation.</p>
        </div>
      </section>
    </section>
  );
}
