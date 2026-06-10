import { requireUser } from "@/lib/auth/session";
import { auditService } from "@/features/audit/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { AuditLogTable } from "@/components/ui/AuditLogTable";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const user = await requireUser();
  const events = await auditService.listRecentEnrichedForUser(user);

  return (
    <section>
      <PageHeader
        title="Audit log"
        subtitle="Read-only record of recent actions in this organization. Showing the latest 50 events. The audit log is a record of activity, not a regulatory attestation."
      />

      {events.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">No audit events recorded yet.</p>
          <p className="mt-2 text-xs text-slate-500">
            Audit rows appear here as reviews are created, analyzed, and decided.
          </p>
        </Card>
      ) : (
        <Card className="p-0">
          <AuditLogTable events={events} />
        </Card>
      )}

      <div className="mt-6">
        <BoundaryNotice />
      </div>
    </section>
  );
}
