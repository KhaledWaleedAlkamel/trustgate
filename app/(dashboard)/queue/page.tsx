import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { approvalsService } from "@/features/approvals/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { SeverityBadge } from "@/components/ui/SeverityBadge";

export const dynamic = "force-dynamic";

export default async function QueuePage() {
  const user = await requireUser();
  const queue = await approvalsService.listApprovalQueueForUser(user);

  return (
    <section>
      <PageHeader
        title="Approval queue"
        subtitle="Reviews ready for a human reviewer's internal review decision. Trust Gate never records the decision itself."
      />

      {queue.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">
            Nothing is ready for review right now. Reviews appear here once
            rule-based or AI analysis has completed.
          </p>
        </Card>
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-slate-200 text-sm">
            {queue.map((item) => (
              <li key={item.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/reviews/${item.id}`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      {item.title}
                    </Link>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {item.mode} · created{" "}
                      {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <SeverityBadge severity={item.riskLevel} />
                    <span
                      className={
                        "rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide " +
                        (item.hasCitations
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600")
                      }
                      title={
                        item.hasCitations
                          ? "At least one finding has an approved source unit attached."
                          : "No source units attached yet."
                      }
                    >
                      {item.hasCitations
                        ? "Source-grounded"
                        : "No citations yet"}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-6">
        <BoundaryNotice />
      </div>
    </section>
  );
}
