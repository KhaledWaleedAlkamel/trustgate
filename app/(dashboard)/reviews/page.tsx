import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { reviewsService } from "@/features/reviews/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { SeverityBadge } from "@/components/ui/SeverityBadge";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const user = await requireUser();
  const reviews = await reviewsService.listForUser(user);

  return (
    <section>
      <PageHeader
        title="Reviews"
        subtitle="Review requests submitted to Trust Gate. All outputs are advisory and pending human review."
        actions={
          <Link
            href="/reviews/new"
            className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            New review
          </Link>
        }
      />

      {reviews.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">
            No review requests yet.{" "}
            <Link
              href="/reviews/new"
              className="font-medium text-slate-900 underline"
            >
              Start one
            </Link>{" "}
            to see it here.
          </p>
        </Card>
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-slate-200">
            {reviews.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/reviews/${r.id}`}
                  className="block px-5 py-4 hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900">
                        {r.title}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {r.mode} · status {r.status} ·{" "}
                        {new Date(r.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <SeverityBadge severity={r.riskLevel} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
