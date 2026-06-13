import Link from "next/link";
import { StatCard } from "@/components/ui/StatCard";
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

// ── Inline icons (1.75 stroke, unified family) ───────────────────────

function IconStack() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 3l7 3.5L10 10 3 6.5 10 3z" />
      <path d="M3 10l7 3.5L17 10M3 13.5L10 17l7-3.5" />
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
function IconCheck() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 10.5l3 3 7-8" />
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
function IconArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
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

function ZoneLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <span aria-hidden="true" className="h-px w-4 bg-slate-300" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {children}
      </span>
    </div>
  );
}

const CONTROLS: { title: string; body: string; tag: string }[] = [
  {
    tag: "Boundary",
    title: "Advisory review only.",
    body: "Trust Gate flags risks. It does not publish, send, file, or authorize use.",
  },
  {
    tag: "Decision",
    title: "Human reviewer decides.",
    body: "Every review remains pending a human reviewer's internal decision.",
  },
  {
    tag: "Grounding",
    title: "Source-grounded findings.",
    body: "Source approval controls retrieval and citation eligibility only.",
  },
];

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
    <section className="space-y-8">
      {/* ── ZONE · Command header ─────────────────────────────────── */}
      <header className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">
                Dashboard
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Advisory · pending human review
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-slate-600">
              Pre-publication review. Findings are advisory and pending human review.
            </p>
          </div>
          <Link
            href="/reviews/new"
            className="group inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-[13.5px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-[1px] hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            New review
            <span className="transition-transform group-hover:translate-x-0.5"><IconArrow /></span>
          </Link>
        </div>
      </header>

      {/* ── ZONE · Attention strip ────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-r from-amber-50 via-amber-50/60 to-white">
        <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-amber-400" />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-amber-700 ring-1 ring-inset ring-amber-200">
              <IconAlert />
            </span>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                Attention
              </div>
              <div className="text-[13px] font-medium text-slate-700">
                What needs review now
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:ml-auto">
            <Link
              href="/reviews"
              className="group flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-amber-100/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              <span
                className="text-[22px] font-semibold leading-none tracking-tight text-slate-900"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {metrics.readyForReview}
              </span>
              <span className="text-[12.5px] text-slate-600 group-hover:text-slate-900">
                ready for human review
              </span>
            </Link>
            <span aria-hidden="true" className="hidden h-5 w-px bg-amber-200 sm:block" />
            <Link
              href="/reviews"
              className="group flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-amber-100/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            >
              <span
                className="text-[22px] font-semibold leading-none tracking-tight text-rose-700"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {metrics.highRisk}
              </span>
              <span className="text-[12.5px] text-slate-600 group-hover:text-slate-900">
                high-risk reviews
              </span>
            </Link>
            <span aria-hidden="true" className="hidden h-5 w-px bg-amber-200 sm:block" />
            <div className="flex items-center gap-2">
              <span
                className="text-[22px] font-semibold leading-none tracking-tight text-emerald-700"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {metrics.decided}
              </span>
              <span className="text-[12.5px] text-slate-600">
                internal decisions recorded
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── ZONE · Overview ───────────────────────────────────────── */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6">
        <ZoneLabel>Overview</ZoneLabel>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total reviews"
            value={metrics.total}
            icon={<IconStack />}
            hint="Reviews in this organization."
          />
          <StatCard
            label="Ready for review"
            value={metrics.readyForReview}
            tone="amber"
            icon={<IconClock />}
            hint="Pending human decision."
          />
          <StatCard
            label="Decided"
            value={metrics.decided}
            tone="emerald"
            icon={<IconCheck />}
            hint="Internal decision recorded."
          />
          <StatCard
            label="High-risk reviews"
            value={metrics.highRisk}
            tone="rose"
            icon={<IconAlert />}
            hint="Risk RED or BLACK · escalate."
          />
        </div>
      </section>

      {/* ── ZONE · Work queue (primary) ───────────────────────────── */}
      <section>
        <ZoneLabel>Work queue</ZoneLabel>
        <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200">
                <IconStack />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-slate-900">
                  Recent reviews
                </div>
                <div className="text-[11.5px] text-slate-500">
                  Latest {reviewRows.length || DASHBOARD_LIST_LIMIT}
                </div>
              </div>
            </div>
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              View all
              <IconArrow />
            </Link>
          </div>
          <div className="px-5 py-4 sm:px-6">
            <RecentReviewsList reviews={reviewRows} />
          </div>
        </div>
      </section>

      {/* ── ZONE · Controls (secondary, calmer) ──────────────────── */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <ZoneLabel>Controls</ZoneLabel>
            <div className="text-[14px] font-semibold text-slate-900">
              How Trust Gate works
            </div>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              A safety net before content moves forward.
            </p>
          </div>
          <Link
            href="/sources"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:text-slate-900"
          >
            Source library
            <IconArrow />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {CONTROLS.map((c) => (
            <div
              key={c.title}
              className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
            >
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-200">
                  <IconCheck />
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {c.tag}
                </span>
              </div>
              <div className="mt-2 text-[13.5px] font-semibold leading-snug text-slate-900">
                {c.title}
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
                {c.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── ZONE · Audit (secondary) ──────────────────────────────── */}
      <section>
        <ZoneLabel>Audit</ZoneLabel>
        <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200">
                <IconClock />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-slate-900">
                  Recent audit activity
                </div>
                <div className="text-[11.5px] text-slate-500">
                  Read-only · system-recorded
                </div>
              </div>
            </div>
            <Link
              href="/audit"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              View all
              <IconArrow />
            </Link>
          </div>
          <div className="px-5 py-4 sm:px-6">
            <RecentAuditList events={auditRows} />
          </div>
        </div>
      </section>

      {/* ── ZONE · Advisory boundary (compact strip) ──────────────── */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60">
        <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-slate-400" />
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-slate-600 ring-1 ring-inset ring-slate-200">
            <IconShield />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Advisory boundary
            </div>
            <p className="text-[12.5px] leading-relaxed text-slate-600">
              Trust Gate produces advisory findings only. It does not publish,
              send, file, or authorize use. Every review remains pending a
              human reviewer&rsquo;s internal decision.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
