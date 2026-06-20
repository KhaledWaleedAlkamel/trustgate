import { requireUser } from "@/lib/auth/session";
import { auditService } from "@/features/audit/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { AuditLogTable } from "@/components/ui/AuditLogTable";

export const dynamic = "force-dynamic";

function countAction(
  events: Awaited<ReturnType<typeof auditService.listRecentEnrichedForUser>>,
  action: string,
): number {
  return events.filter((event) => event.action === action).length;
}

// Glossy accent styling per stat card.
const ACCENT: Record<
  string,
  { num: string; iconWrap: string; glow: string }
> = {
  slate: {
    num: "text-white",
    iconWrap: "border-white/15 bg-white/[0.06] text-slate-200",
    glow: "bg-slate-400/10",
  },
  blue: {
    num: "text-blue-300",
    iconWrap: "border-blue-400/25 bg-blue-400/10 text-blue-300",
    glow: "bg-blue-500/25",
  },
  emerald: {
    num: "text-emerald-300",
    iconWrap: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    glow: "bg-emerald-500/25",
  },
  amber: {
    num: "text-amber-300",
    iconWrap: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    glow: "bg-amber-500/25",
  },
};

const ICON_PROPS = {
  className: "h-4 w-4",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const STAT_ICON: Record<string, JSX.Element> = {
  slate: (
    <svg {...ICON_PROPS}>
      <path d="M3.5 7.5 12 3l8.5 4.5L12 12 3.5 7.5Z" />
      <path d="M3.5 12 12 16.5 20.5 12" />
      <path d="M3.5 16.5 12 21l8.5-4.5" />
    </svg>
  ),
  blue: (
    <svg {...ICON_PROPS}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.8-3.8" />
    </svg>
  ),
  emerald: (
    <svg {...ICON_PROPS}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M12 18v-5" />
      <path d="M9.5 15.5h5" />
    </svg>
  ),
  amber: (
    <svg {...ICON_PROPS}>
      <path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z" />
    </svg>
  ),
};

export default async function AuditPage() {
  const user = await requireUser();
  const events = await auditService.listRecentEnrichedForUser(user);
  const summary = [
    {
      label: "Latest events",
      value: events.length,
      note: "loaded from this organization",
      accent: "slate",
    },
    {
      label: "Rule analysis",
      value: countAction(events, "REVIEW_REQUEST_ANALYZED"),
      note: "recent analysis events",
      accent: "blue",
    },
    {
      label: "Review created",
      value: countAction(events, "REVIEW_REQUEST_CREATED"),
      note: "recent review starts",
      accent: "emerald",
    },
    {
      label: "AI review completed",
      value: countAction(events, "AI_REVIEW_COMPLETED"),
      note: "AI advisory runs",
      accent: "amber",
    },
  ];

  return (
    <section className="space-y-7">
      <PageHeader
        title="Audit log"
        subtitle="Read-only audit trail for recent activity in this organization. Showing the latest 50 events; this is not a regulatory attestation."
      />

      {/* Activity overview — glossy stat cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Activity overview</h2>
            <p className="mt-1 text-xs text-slate-400">
              Counts are computed from the events currently loaded on this page.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-slate-300 backdrop-blur">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Read-only activity record
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summary.map((item) => {
            const a = ACCENT[item.accent] ?? ACCENT.slate;
            return (
              <div
                key={item.label}
                className="tg-hover-lift relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_18px_44px_-30px_rgba(2,6,23,0.9)] backdrop-blur"
              >
                <div
                  aria-hidden
                  className={`pointer-events-none absolute -top-10 -end-10 h-28 w-28 rounded-full blur-3xl ${a.glow}`}
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {item.label}
                  </span>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border ${a.iconWrap}`}
                  >
                    {STAT_ICON[item.accent] ?? STAT_ICON.slate}
                  </span>
                </div>
                <div
                  className={`relative mt-3 text-[30px] font-semibold leading-none tracking-tight tabular-nums ${a.num}`}
                >
                  {item.value}
                </div>
                <div className="relative mt-1.5 text-[11.5px] text-slate-500">
                  {item.note}
                </div>
              </div>
            );
          })}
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
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_18px_44px_-30px_rgba(2,6,23,0.9)] backdrop-blur">
          <div className="border-b border-white/10 bg-white/[0.02] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-white">
              Recent audit activity
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Action, actor, time, entity, and details are shown without raw
              submitted text.
            </p>
          </div>
          <AuditLogTable events={events} />
        </div>
      )}

      {/* Boundary strip */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        {[
          "Read-only activity record.",
          "Audit events support traceability.",
          "Not a regulatory attestation.",
        ].map((line) => (
          <div
            key={line}
            className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-[12.5px] text-slate-300 backdrop-blur"
          >
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
            {line}
          </div>
        ))}
      </div>
    </section>
  );
}
