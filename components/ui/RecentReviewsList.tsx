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

const STATUS_TONE: Record<string, string> = {
  DRAFT: "bg-slate-50 text-slate-600 ring-slate-200",
  READY_FOR_REVIEW: "bg-amber-50 text-amber-800 ring-amber-200",
  DECIDED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const RISK_TONE: Record<string, string> = {
  GREEN: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  YELLOW: "bg-amber-50 text-amber-800 ring-amber-200",
  RED: "bg-rose-50 text-rose-700 ring-rose-200",
  BLACK: "bg-slate-900 text-white ring-slate-900",
};

function chipClass(map: Record<string, string>, key: string): string {
  return map[key] ?? "bg-slate-50 text-slate-600 ring-slate-200";
}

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

export function RecentReviewsList({
  reviews,
}: {
  reviews: RecentReviewView[];
}) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
        No recent reviews yet.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-slate-100">
      {reviews.map((r) => (
        <li key={r.id} className="first:pt-0 last:pb-0">
          <Link
            href={`/reviews/${r.id}`}
            className="-mx-2 block rounded-lg px-2 py-3 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium text-slate-900">
                  {r.title}
                </div>
                <div className="mt-1 text-[12px] text-slate-500">
                  {modeLabel(r.mode)}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ring-1 ring-inset ${chipClass(STATUS_TONE, r.status)}`}
                >
                  {statusLabel(r.status)}
                </span>
                {r.riskLevel ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${chipClass(RISK_TONE, r.riskLevel)}`}
                  >
                    Risk {humanizeEnum(r.riskLevel)}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              <time dateTime={new Date(r.createdAt).toISOString()}>
                {relativeTime(r.createdAt)}
              </time>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
