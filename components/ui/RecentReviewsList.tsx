// Compact read-only list of the latest review requests for the dashboard.
//
// What is intentionally NOT rendered:
//   - inputText (submitted content under review).
//   - audience, riskTolerance free text.
//   - any raw AI prompt / completion metadata.
// What is rendered:
//   - title, human review-mode label, status, risk level, createdAt.

import Link from "next/link";
import { REVIEW_MODE_LABEL, humanizeEnum } from "./AuditLogTable";

export interface RecentReviewView {
  id: string;
  title: string;
  mode: string;
  status: string;
  riskLevel: string | null;
  createdAt: Date;
}

function modeLabel(mode: string): string {
  return REVIEW_MODE_LABEL[mode] ?? humanizeEnum(mode);
}

function statusLabel(status: string): string {
  return humanizeEnum(status);
}

export function RecentReviewsList({
  reviews,
}: {
  reviews: RecentReviewView[];
}) {
  if (reviews.length === 0) {
    return <p className="text-sm text-slate-600">No recent reviews yet.</p>;
  }
  return (
    <ul className="divide-y divide-slate-200">
      {reviews.map((r) => (
        <li key={r.id} className="py-2 first:pt-0 last:pb-0">
          <Link
            href={`/reviews/${r.id}`}
            className="block rounded px-1 hover:bg-slate-50"
          >
            <div className="truncate text-sm font-medium text-slate-900">
              {r.title}
            </div>
            <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-slate-500">
              <span>{modeLabel(r.mode)}</span>
              <span aria-hidden="true">·</span>
              <span>{statusLabel(r.status)}</span>
              {r.riskLevel ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Risk {humanizeEnum(r.riskLevel)}</span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <time dateTime={new Date(r.createdAt).toISOString()}>
                {new Date(r.createdAt).toLocaleString()}
              </time>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
