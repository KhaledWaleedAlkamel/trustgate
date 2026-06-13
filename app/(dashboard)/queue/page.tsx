import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { approvalsService } from "@/features/approvals/service";
import { REVIEW_MODE_LABEL, humanizeEnum } from "@/components/ui/AuditLogTable";

export const dynamic = "force-dynamic";

// ── Inline icons (1.75 stroke, unified) ──────────────────────────────

function IconArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}
function IconChevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 5l5 5-5 5" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6v4l2.5 2" />
    </svg>
  );
}
function IconAlert() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2.5l8 14H2l8-14z" />
      <path d="M10 8v4M10 14.5v.5" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2.5l6 2v5.5c0 3.5-2.5 6.5-6 7.5-3.5-1-6-4-6-7.5V4.5l6-2z" />
      <path d="M7.5 10l1.75 1.75L13 8" />
    </svg>
  );
}
function IconLink() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8.5 11.5a3 3 0 004.2 0l2.8-2.8a3 3 0 10-4.2-4.2l-1 1" />
      <path d="M11.5 8.5a3 3 0 00-4.2 0L4.5 11.3a3 3 0 104.2 4.2l1-1" />
    </svg>
  );
}
function IconStack() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 3l7 3.5L10 10 3 6.5 10 3z" />
      <path d="M3 10l7 3.5L17 10M3 13.5L10 17l7-3.5" />
    </svg>
  );
}

// ── Chip tones ────────────────────────────────────────────────────────

const RISK_TONE: Record<string, string> = {
  GREEN: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  YELLOW: "bg-amber-50 text-amber-800 ring-amber-200",
  RED: "bg-rose-50 text-rose-700 ring-rose-200",
  BLACK: "bg-slate-900 text-white ring-slate-900",
};

const RISK_RAIL: Record<string, string> = {
  GREEN: "bg-emerald-300",
  YELLOW: "bg-amber-300",
  RED: "bg-rose-400",
  BLACK: "bg-slate-900",
};

function chipClass(map: Record<string, string>, key: string | null): string {
  if (!key) return "bg-slate-50 text-slate-600 ring-slate-200";
  return map[key] ?? "bg-slate-50 text-slate-600 ring-slate-200";
}

function modeLabel(mode: string): string {
  return REVIEW_MODE_LABEL[mode] ?? humanizeEnum(mode);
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

const HIGH_RISK = new Set(["RED", "BLACK"]);

// Sort ordering: BLACK > RED > YELLOW > GREEN > null. Stable within bucket
// so the underlying queue order (typically createdAt) is preserved.
const RISK_RANK: Record<string, number> = { BLACK: 0, RED: 1, YELLOW: 2, GREEN: 3 };
function riskRank(level: string | null): number {
  return level && RISK_RANK[level] !== undefined ? RISK_RANK[level] : 4;
}

// ── Page ──────────────────────────────────────────────────────────────

export default async function QueuePage() {
  const user = await requireUser();
  const queue = await approvalsService.listApprovalQueueForUser(user);

  // Derived counts — from the loaded queue array only. No fake metrics.
  const readyCount = queue.length;
  const highRiskCount = queue.filter(
    (i) => i.riskLevel && HIGH_RISK.has(i.riskLevel),
  ).length;
  const groundedCount = queue.filter((i) => i.hasCitations).length;

  // Sort by risk priority for scanning; identity of records is unchanged.
  const sorted = [...queue].sort((a, b) => riskRank(a.riskLevel) - riskRank(b.riskLevel));

  return (
    <section className="space-y-8">
      {/* ── ZONE · Header ─────────────────────────────────────────── */}
      <header className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">
                Approval queue
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Advisory · pending human review
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-slate-600">
              Review records ready for a human reviewer&rsquo;s final internal
              decision.
            </p>
          </div>
        </div>
      </header>

      {/* ── ZONE · Attention strip ────────────────────────────────── */}
      {queue.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative overflow-hidden rounded-xl border border-amber-200/70 bg-amber-50/50 px-4 py-3">
            <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-amber-400" />
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white text-amber-700 ring-1 ring-inset ring-amber-200">
                <IconClock />
              </span>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                  Ready for decision
                </div>
                <div
                  className="text-[20px] font-semibold leading-tight tracking-tight text-slate-900"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {readyCount}
                </div>
              </div>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-rose-200/70 bg-rose-50/40 px-4 py-3">
            <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-rose-400" />
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white text-rose-700 ring-1 ring-inset ring-rose-200">
                <IconAlert />
              </span>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-rose-700">
                  High-risk
                </div>
                <div
                  className="text-[20px] font-semibold leading-tight tracking-tight text-slate-900"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {highRiskCount}
                </div>
              </div>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-emerald-200/70 bg-emerald-50/40 px-4 py-3">
            <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-emerald-400" />
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <IconLink />
              </span>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
                  Source-grounded
                </div>
                <div
                  className="text-[20px] font-semibold leading-tight tracking-tight text-slate-900"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {groundedCount}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ── ZONE · Queue list ─────────────────────────────────────── */}
      {queue.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-12 text-center">
          <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-500 ring-1 ring-inset ring-slate-200">
            <IconShield />
          </div>
          <div className="mt-4 text-[15px] font-semibold text-slate-900">
            Nothing ready for review
          </div>
          <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-slate-600">
            Review records appear here once analysis completes.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
            >
              View reviews
            </Link>
            <Link
              href="/reviews/new"
              className="group inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-[1px] hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              New review
              <span className="transition-transform group-hover:translate-x-0.5"><IconArrow /></span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200">
                <IconStack />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-slate-900">
                  Waiting on you
                </div>
                <div className="text-[11.5px] text-slate-500">
                  {queue.length} {queue.length === 1 ? "record" : "records"} · sorted by risk
                </div>
              </div>
            </div>
          </div>
          <ul className="divide-y divide-slate-100">
            {sorted.map((item) => {
              const rail = item.riskLevel ? RISK_RAIL[item.riskLevel] ?? "bg-slate-200" : "bg-slate-200";
              return (
                <li key={item.id}>
                  <Link
                    href={`/reviews/${item.id}`}
                    className="group relative block px-5 py-4 transition-colors hover:bg-slate-50/70 focus-visible:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-slate-700 sm:px-6"
                  >
                    <span aria-hidden="true" className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-full ${rail}`} />
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          {modeLabel(item.mode)}
                        </div>
                        <div className="mt-1 truncate text-[14.5px] font-semibold text-slate-900">
                          {item.title}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <IconClock />
                            <time dateTime={new Date(item.createdAt).toISOString()}>
                              {relativeTime(item.createdAt)}
                            </time>
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <div className="hidden flex-wrap items-center justify-end gap-1.5 sm:flex">
                          {item.riskLevel ? (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${chipClass(RISK_TONE, item.riskLevel)}`}
                            >
                              Risk {humanizeEnum(item.riskLevel)}
                            </span>
                          ) : null}
                          {item.hasCitations ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200"
                              title="At least one finding has an approved source unit attached."
                            >
                              <IconLink />
                              Source-grounded
                            </span>
                          ) : (
                            <span
                              className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500 ring-1 ring-inset ring-slate-200"
                              title="No source units attached yet."
                            >
                              No citations
                            </span>
                          )}
                        </div>
                        <span
                          aria-hidden="true"
                          className="text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-slate-500"
                        >
                          <IconChevron />
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:hidden">
                      {item.riskLevel ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${chipClass(RISK_TONE, item.riskLevel)}`}
                        >
                          Risk {humanizeEnum(item.riskLevel)}
                        </span>
                      ) : null}
                      {item.hasCitations ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <IconLink />
                          Source-grounded
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500 ring-1 ring-inset ring-slate-200">
                          No citations
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ── ZONE · Human decision boundary (compact strip) ────────── */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60">
        <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-slate-400" />
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-slate-600 ring-1 ring-inset ring-slate-200">
            <IconShield />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Human decision boundary
            </div>
            <p className="text-[12.5px] leading-relaxed text-slate-600">
              A human reviewer records the final internal decision. Trust Gate
              does not approve, publish, send, file, or authorize use.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
