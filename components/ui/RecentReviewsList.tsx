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
  DRAFT: "bg-white/5 text-slate-300 ring-white/10",
  READY_FOR_REVIEW: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  DECIDED: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
};

const RISK_TONE: Record<string, string> = {
  GREEN: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
  YELLOW: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  RED: "bg-rose-400/10 text-rose-300 ring-rose-400/20",
  BLACK: "bg-slate-900 text-white ring-white/15",
};

function chipClass(map: Record<string, string>, key: string): string {
  return map[key] ?? "bg-white/5 text-slate-300 ring-white/10";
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
      <div className="rounded-lg border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-400">
        No recent reviews yet.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-white/10">
      {reviews.map((r) => (
        <li key={r.id} className="first:pt-0 last:pb-0">
          <Link
            href={`/reviews/${r.id}`}
            className="-mx-2 block rounded-lg px-2 py-3 transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium text-white">
                  {r.title}
                </div>
                <div className="mt-1 text-[12px] text-slate-400">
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
            <div className="mt-1.5 text-[11px] text-slate-500">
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
