import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth/session";
import { reviewsService } from "@/features/reviews/service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const metrics = await reviewsService.getDashboardMetricsForUser(user);
  return (
    <section>
      <PageHeader
        title="Dashboard"
        subtitle="Pre-publication and pre-commitment review. Findings are advisory and pending human review."
        actions={
          <Link
            href="/reviews/new"
            className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            New review
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total reviews"
          value={metrics.total}
          hint="All review requests in this organization."
        />
        <StatCard
          label="Ready for review"
          value={metrics.readyForReview}
          hint="Analysis complete · pending human decision."
        />
        <StatCard
          label="Decided"
          value={metrics.decided}
          tone="emerald"
          hint="Human reviewer has recorded an internal decision."
        />
        <StatCard
          label="High-risk reviews"
          value={metrics.highRisk}
          tone="rose"
          hint="Risk level RED or BLACK · escalation recommended."
        />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="What Trust Gate does"
            subtitle="A safety net before content is published, sent, submitted, or relied upon."
          />
          <ul className="space-y-2 text-sm text-slate-700">
            <li>
              <span className="font-medium text-slate-900">Advisory review only.</span>{" "}
              Trust Gate flags risks. It does not publish, send, file, approve, or
              certify anything.
            </li>
            <li>
              <span className="font-medium text-slate-900">
                Human reviewers make the final decision.
              </span>{" "}
              Medium and high-risk findings require a human reviewer&rsquo;s internal
              review decision before the content moves forward.
            </li>
            <li>
              <span className="font-medium text-slate-900">
                Source-grounded findings.
              </span>{" "}
              Findings carry citations to approved source units &mdash; not random text
              chunks &mdash; with dependency expansion for context.
            </li>
            <li>
              <span className="font-medium text-slate-900">Audit trail.</span> Every
              review creation, AI run, source change, and human decision is recorded
              in the audit log.
            </li>
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Source grounding"
            subtitle="Document-profile based ingestion. No universal chunking."
          />
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Approved source units
              </dt>
              <dd className="text-base font-semibold text-slate-900">
                Eligible for retrieval and citation
              </dd>
              <p className="mt-1 text-xs text-slate-600">
                Approval = retrieval / citation eligibility only. Not legal approval or
                compliance certification.
              </p>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Ingestion strategy
              </dt>
              <dd className="text-sm text-slate-800">
                Each document is profiled before ingestion. Definitions and cross-law
                sections act as global context.
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Recent reviews"
            right={
              <Link href="/reviews" className="text-xs text-slate-600 hover:underline">
                View all
              </Link>
            }
          />
          <p className="text-sm text-slate-600">
            Recent review requests will appear here once submitted.
          </p>
        </Card>

        <Card>
          <CardHeader
            title="Recent audit activity"
            right={
              <Link href="/audit" className="text-xs text-slate-600 hover:underline">
                View all
              </Link>
            }
          />
          <p className="text-sm text-slate-600">
            Audit events for review creation, AI runs, source unit approvals, and human
            decisions will surface here.
          </p>
        </Card>
      </div>

      <BoundaryNotice />
    </section>
  );
}
