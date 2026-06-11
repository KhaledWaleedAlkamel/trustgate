import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  RecentReviewsList,
  type RecentReviewView,
} from "@/components/ui/RecentReviewsList";
import {
  RecentAuditList,
  type RecentAuditView,
} from "@/components/ui/RecentAuditList";
import { requireUser } from "@/lib/auth/session";
import { reviewsService } from "@/features/reviews/service";
import { auditService } from "@/features/audit/service";

export const dynamic = "force-dynamic";

const DASHBOARD_LIST_LIMIT = 5;

export default async function DashboardPage() {
  const user = await requireUser();
  const [metrics, recentReviews, recentAudit] = await Promise.all([
    reviewsService.getDashboardMetricsForUser(user),
    reviewsService.listRecentForUser(user, DASHBOARD_LIST_LIMIT),
    auditService.listRecentEnrichedForUser(user, DASHBOARD_LIST_LIMIT),
  ]);

  const reviewRows: RecentReviewView[] = recentReviews.map((r) => ({
    id: r.id,
    title: r.title,
    mode: r.mode,
    status: r.status,
    riskLevel: r.riskLevel,
    createdAt: r.createdAt,
  }));

  const auditRows: RecentAuditView[] = recentAudit.map((e) => ({
    id: e.id,
    action: e.action,
    actorId: e.actorId,
    actorEmail: e.actorEmail,
    createdAt: e.createdAt,
  }));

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
              Trust Gate flags risks. It does not publish, send, file, or authorize use.
            </li>
            <li>
              <span className="font-medium text-slate-900">
                Human reviewers make the final decision.
              </span>{" "}
              Every review remains pending a human reviewer&rsquo;s internal decision
              before the content moves forward.
            </li>
            <li>
              <span className="font-medium text-slate-900">
                Source-grounded findings.
              </span>{" "}
              Findings carry citations to approved source units with dependency
              expansion for context.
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
            subtitle="Document-profile based ingestion."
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
                Source approval controls retrieval and citation eligibility only.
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
          <RecentReviewsList reviews={reviewRows} />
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
          <RecentAuditList events={auditRows} />
        </Card>
      </div>

      <BoundaryNotice />
    </section>
  );
}
