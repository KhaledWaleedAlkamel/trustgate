import Link from "next/link";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { LandingTopNav } from "@/components/layout/LandingTopNav";
import { MobileNav } from "@/components/layout/MobileNav";
import { ScrollReveal } from "@/components/layout/ScrollReveal";
import { getCurrentUser } from "@/lib/auth/session";
import { listIngestedCorpus } from "@/features/sources/repository";
import { getLocale } from "@/lib/i18n/locale";
import { t, type Locale } from "@/lib/i18n/strings";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";

export const dynamic = "force-dynamic";

// ── Content ───────────────────────────────────────────────────────────

const NAV_LINKS: { href: string; label: string; tKey: string }[] = [
  { href: "#workflow", label: "Workflow", tKey: "landing.nav.workflow" },
  { href: "#coverage", label: "Coverage", tKey: "landing.nav.coverage" },
  { href: "#boundary", label: "Boundary", tKey: "landing.nav.boundary" },
  { href: "#pilots", label: "Pilots", tKey: "landing.nav.pilots" },
];

const WORKFLOW: { n: string; label: string; sub: string; lKey: string; sKey: string }[] = [
  {
    n: "01",
    label: "Submit text",
    sub: "Submit content for review",
    lKey: "landing.workflow.s1",
    sKey: "landing.workflow.s1sub",
  },
  {
    n: "02",
    label: "Advisory findings",
    sub: "Trust Gate detects risk signals",
    lKey: "landing.workflow.s2",
    sKey: "landing.workflow.s2sub",
  },
  {
    n: "03",
    label: "Source units",
    sub: "Findings link to approved source units",
    lKey: "landing.workflow.s3",
    sKey: "landing.workflow.s3sub",
  },
  {
    n: "04",
    label: "Reviewer checks",
    sub: "A reviewer checks findings and sources",
    lKey: "landing.workflow.s4",
    sKey: "landing.workflow.s4sub",
  },
  {
    n: "05",
    label: "Final decision",
    sub: "The reviewer records an internal decision",
    lKey: "landing.workflow.s5",
    sKey: "landing.workflow.s5sub",
  },
];

const BOUNDARIES: { title: string; body: string; tKey: string; bKey: string }[] = [
  {
    title: "Review-support only",
    body: "Advisory findings. No publish, send, file, or authorize external use.",
    tKey: "landing.boundary.b1t",
    bKey: "landing.boundary.b1b",
  },
  {
    title: "Human decision required",
    body: "Every review remains pending a human reviewer's final internal decision.",
    tKey: "landing.boundary.b2t",
    bKey: "landing.boundary.b2b",
  },
  {
    title: "Not legal advice",
    body: "Trust Gate does not provide legal advice or let AI or rules make the final decision.",
    tKey: "landing.boundary.b3t",
    bKey: "landing.boundary.b3b",
  },
  {
    title: "Not a compliance sign-off",
    body: "Source approval controls retrieval and citation eligibility only.",
    tKey: "landing.boundary.b4t",
    bKey: "landing.boundary.b4b",
  },
];

type CoverageCard = {
  name: string;
  scope: string;
  units: string;
  status: "Active · selective" | "Planned" | "Reference only";
  tone: "active" | "planned" | "reference";
};

// Fallback only — used when the live source registry can't be read (e.g. no DB
// session in production). The Coverage rail normally renders the LIVE ingested
// corpus via <CoverageRail/> so it never drifts from the Sources page. Keep
// these counts roughly aligned with the seeded corpus. `units` is the count;
// the "source units" suffix is added (and translated) at render.
const COVERAGE_FALLBACK: CoverageCard[] = [
  {
    name: "Personal Data Protection Law",
    scope: "Saudi Arabia · SDAIA",
    units: "42",
    status: "Active · selective",
    tone: "active",
  },
  {
    name: "PDPL Implementing Regulation",
    scope: "Saudi Arabia · SDAIA",
    units: "38",
    status: "Active · selective",
    tone: "active",
  },
  {
    name: "Essential Cybersecurity Controls (ECC-2:2024)",
    scope: "Saudi Arabia · NCA",
    units: "28",
    status: "Active · selective",
    tone: "active",
  },
  {
    name: "Saudi E-Commerce Law",
    scope: "Saudi Arabia · Bureau of Experts",
    units: "26",
    status: "Active · selective",
    tone: "active",
  },
  {
    name: "Generative AI Guidelines (SDAIA)",
    scope: "Saudi Arabia · SDAIA",
    units: "17",
    status: "Active · selective",
    tone: "active",
  },
];

const CHIP_TONE: Record<string, string> = {
  active: "tg-chip-active",
  planned: "tg-chip-planned",
  reference: "tg-chip-ref",
};

// Vivid per-tone accents for the coverage cards: a colored top edge + a faint
// tint so each card reads at a glance (active = live/green, planned = sky,
// reference = neutral).
const TONE_EDGE: Record<string, string> = {
  active: "bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent",
  planned: "bg-gradient-to-r from-transparent via-sky-400/60 to-transparent",
  reference: "bg-gradient-to-r from-transparent via-slate-400/50 to-transparent",
};

const TONE_TINT: Record<string, string> = {
  active: "bg-gradient-to-b from-emerald-400/[0.07] to-transparent",
  planned: "bg-gradient-to-b from-sky-400/[0.06] to-transparent",
  reference: "bg-gradient-to-b from-slate-400/[0.05] to-transparent",
};

// Live coverage — reads the same ingested corpus the Sources page does, so the
// landing-page counts can never drift from reality. Falls back to a static
// snapshot if the source registry is unavailable (e.g. no DB session in prod).
async function loadCoverageCards(): Promise<{
  cards: CoverageCard[];
  live: boolean;
  total: number;
}> {
  try {
    const user = await getCurrentUser();
    if (!user) return { cards: COVERAGE_FALLBACK, live: false, total: 0 };
    const docs = (await listIngestedCorpus(user.organizationId)).filter((d) => d.embedded > 0);
    if (docs.length === 0) return { cards: COVERAGE_FALLBACK, live: false, total: 0 };
    const cards: CoverageCard[] = docs.map((d) => ({
      name: d.name,
      scope: [d.jurisdiction, d.publisher].filter(Boolean).join(" · ") || "Approved source units",
      units: String(d.embedded),
      status: "Active · selective",
      tone: "active",
    }));
    const total = docs.reduce((n, d) => n + d.embedded, 0);
    return { cards, live: true, total };
  } catch {
    return { cards: COVERAGE_FALLBACK, live: false, total: 0 };
  }
}

// Hero stat strip — LIVE counts from the same ingested corpus the Coverage rail
// reads (falls back to the static snapshot when there's no DB session, e.g. a
// logged-out landing visitor), so the numbers are grounded, never hardcoded.
// Three stats; values are bottom-aligned (mt-auto in equal-height grid cells) so
// a two-line label like "Source documents" can't push its number out of line.
async function HeroMetrics({ locale }: { locale: Locale }) {
  const { cards } = await loadCoverageCards();
  const docCount = cards.length;
  const articleCount = cards.reduce((n, c) => n + (Number(c.units) || 0), 0);
  const metrics: { kKey: string; k: string; v: string }[] = [
    {
      kKey: "landing.metric.docs",
      k: "Source documents",
      v: `${docCount} ${t(locale, "landing.metric.live", "live")}`,
    },
    {
      kKey: "landing.metric.articles",
      k: "Total articles",
      v: String(articleCount),
    },
    {
      kKey: "landing.metric.decision",
      k: "Final decision",
      v: t(locale, "landing.metric.decisionVal", "Human"),
    },
  ];
  return (
    <div className="tg-fade-up tg-delay-4 mt-12 grid max-w-xl grid-cols-3 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/5">
      {metrics.map((m) => (
        <div key={m.k} className="flex flex-col bg-slate-950/40 px-4 py-3.5 backdrop-blur-sm">
          <div className="text-[10px] font-semibold uppercase leading-[1.3] tracking-[0.16em] text-slate-500">
            {t(locale, m.kKey, m.k)}
          </div>
          <div
            className="tg-tabular mt-auto pt-2 text-lg font-semibold tracking-tight text-white"
            dir="auto"
          >
            {m.v}
          </div>
        </div>
      ))}
    </div>
  );
}

// Async server child so IntroPage itself stays a thin, synchronous component.
async function CoverageRail({ locale }: { locale: Locale }) {
  const { cards, live, total } = await loadCoverageCards();
  const unitsSuffix = t(locale, "landing.coverage.unitsSuffix", "source units");
  return (
    <>
      {live ? (
        <p className="tg-fade-up mt-4 text-[12px] font-medium text-slate-500">
          {locale === "ar"
            ? `${total} ${t(locale, "landing.coverage.livePrefix", "retrievable source units across")} ${cards.length} ${t(locale, "landing.coverage.liveSuffix", "live document(s) · read from the source registry")}`
            : `${total} retrievable source units across ${cards.length} live document(s) · read from the source registry`}
        </p>
      ) : null}
      {/* Horizontal scroll-snap rail of larger, tone-accented coverage cards */}
      <div className="tg-scroll-rail mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 pt-2">
        {cards.map((c, i) => (
          <div
            key={c.name}
            className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass tg-hover-lift relative flex w-[290px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl p-6 sm:w-[310px] ${TONE_TINT[c.tone]}`}
          >
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-[2px] ${TONE_EDGE[c.tone]}`}
            />
            <div className="flex items-start justify-between gap-3">
              <div
                className="text-[16px] font-semibold leading-snug tracking-tight text-white"
                dir="auto"
              >
                {c.name}
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${CHIP_TONE[c.tone]}`}
              >
                {c.status === "Active · selective"
                  ? t(locale, "landing.coverage.statusActive", c.status)
                  : c.status}
              </span>
            </div>
            <div className="mt-2.5 text-[13px] leading-relaxed text-slate-400" dir="auto">
              {c.scope}
            </div>
            <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-[11.5px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="text-slate-400">
                  <IconDoc />
                </span>
                <span className="tg-tabular">
                  {c.units} {unitsSuffix}
                </span>
              </span>
              <span className="shrink-0 text-slate-500">
                {t(locale, "landing.coverage.retrievalOnly", "Retrieval-only")}
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

const PILOTS: { title: string; tag: string; tKey: string; tagKey: string }[] = [
  {
    title: "PDPL purpose limitation",
    tag: "Privacy",
    tKey: "landing.pilots.p1",
    tagKey: "landing.pilots.tagPrivacy",
  },
  {
    title: "PDPL breach notification",
    tag: "Privacy",
    tKey: "landing.pilots.p2",
    tagKey: "landing.pilots.tagPrivacy",
  },
  {
    title: "NCA incident management",
    tag: "Cybersecurity",
    tKey: "landing.pilots.p3",
    tagKey: "landing.pilots.tagCyber",
  },
  {
    title: "Open-ended commercial commitment",
    tag: "Commercial",
    tKey: "landing.pilots.p4",
    tagKey: "landing.pilots.tagCommercial",
  },
];

// ── Brand & Icons (inline SVG) ────────────────────────────────────────

function TGLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className="block"
    >
      <defs>
        <linearGradient id="tgGate" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#cbd5e1" />
          <stop offset="1" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      <rect
        x="2.5"
        y="2.5"
        width="27"
        height="27"
        rx="8"
        stroke="url(#tgGate)"
        strokeWidth="1.5"
        opacity="0.85"
      />
      <path
        d="M9 11.5h14M11 11.5v9.5a3 3 0 003 3M21 11.5v9.5a3 3 0 01-3 3"
        stroke="url(#tgGate)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="16" cy="24" r="1.3" fill="url(#tgGate)" />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}
function IconDoc() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 3h7l4 4v10a1.5 1.5 0 01-1.5 1.5H4.5A1.5 1.5 0 013 17V4.5A1.5 1.5 0 014.5 3z" />
      <path d="M11.5 3v4h4M6.5 11h7M6.5 14h5" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 2.5l6 2v5.5c0 3.5-2.5 6.5-6 7.5-3.5-1-6-4-6-7.5V4.5l6-2z" />
      <path d="M7.5 10l1.75 1.75L13 8" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      className="h-3 w-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6.5l2 2 4-5" />
    </svg>
  );
}
function IconSearch() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="9" r="5.5" />
      <path d="M13 13l3.5 3.5" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6v4l2.5 2" />
    </svg>
  );
}

// ── Page ──────────────────────────────────────────────────────────────

export default function IntroPage() {
  const locale = getLocale();
  return (
    <main className="tg-page-dark relative min-h-dvh overflow-x-hidden">
      <ScrollReveal />
      {/* Background grid + drifting beams */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-0 tg-grid" />
        <div className="absolute -top-40 start-1/2 h-[420px] w-[80%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(120,140,170,0.10),transparent_70%)] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px tg-edge-top" />
      </div>

      {/* Floating glass navigation — animated: stretches in from both sides on
          arrival, slides up + fades when leaving home (see LandingTopNav). */}
      <LandingTopNav>
        <div className="tg-glass flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <MobileNav locale={locale} />
            <Link href="/" className="flex items-center gap-2.5 focus-visible:outline-none">
              <TGLogo />
              <div className="leading-tight">
                <div className="text-[14px] font-semibold tracking-tight text-white">
                  Trust Gate
                </div>
                <div className="hidden text-[10.5px] font-medium uppercase tracking-[0.16em] text-slate-300 md:block">
                  {t(locale, "landing.nav.commandCenter", "Compliance command center")}
                </div>
              </div>
            </Link>
          </div>
          <div className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg px-3.5 py-2 text-[15px] font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                {t(locale, l.tKey, l.label)}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle locale={locale} />
            <Link
              href="/dashboard"
              className="hidden rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              {t(locale, "landing.nav.openDashboard", "Open dashboard")}
            </Link>
            <Link
              href="/review"
              className="tg-btn-primary hidden items-center gap-2 rounded-lg px-4 py-2 text-[14px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:inline-flex"
            >
              {t(locale, "landing.nav.startReview", "Start review")}
              <IconArrow />
            </Link>
          </div>
        </div>
      </LandingTopNav>

      {/* ─── HERO ────────────────────────────────────────────────── */}
      <section className="relative z-10 mx-auto max-w-[1600px] px-6 pt-14 pb-12 sm:pt-20 sm:pb-16 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="tg-fade-up flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-300">
                <span aria-hidden="true" className="relative inline-flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-slate-300/40 tg-pulse-soft" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-slate-300" />
                </span>
                {t(locale, "landing.hero.badge1", "Advisory · pending human review")}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                {t(locale, "landing.hero.badge2", "Review-support · human decision required")}
              </span>
            </div>

            <h1 className="tg-fade-up tg-delay-1 mt-7 text-[44px] font-semibold tracking-[-0.02em] leading-[1.05] text-white sm:text-[56px] lg:text-[64px]">
              {t(locale, "landing.hero.h1", "Source-backed review before risky content goes out.")}
            </h1>

            <p className="tg-fade-up tg-delay-2 mt-6 max-w-[36rem] text-[17px] leading-relaxed text-slate-300">
              {t(
                locale,
                "landing.hero.p",
                "Trust Gate detects risky wording, creates advisory findings, and links them to approved source units. It is designed to keep the final decision with a human reviewer — the final internal decision.",
              )}
            </p>

            <p className="tg-fade-up tg-delay-2 mt-3 max-w-[32rem] text-[13px] italic leading-relaxed text-slate-500">
              {t(
                locale,
                "landing.hero.quote",
                '"Review risky wording before it becomes a commitment."',
              )}
            </p>

            <div className="tg-fade-up tg-delay-3 mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/review"
                className="tg-btn-primary group inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t(locale, "landing.nav.startReview", "Start review")}
                <span className="transition-transform group-hover:translate-x-0.5">
                  <IconArrow />
                </span>
              </Link>
              <Link
                href="/dashboard"
                className="tg-btn-ghost inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t(locale, "landing.nav.openDashboard", "Open dashboard")}
              </Link>
              <span aria-hidden="true" className="h-6 w-px bg-white/10" />
              <Link
                href="/queue"
                className="text-sm font-medium text-slate-400 transition-colors hover:text-white"
              >
                {t(locale, "landing.hero.reviewQueue", "Review queue")}
              </Link>
              <Link
                href="/sources"
                className="text-sm font-medium text-slate-400 transition-colors hover:text-white"
              >
                {t(locale, "landing.hero.sourceLibrary", "Source library")}
              </Link>
            </div>

            <HeroMetrics locale={locale} />
          </div>

          {/* Cockpit preview */}
          <div className="lg:col-span-5">
            <div className="tg-fade-up tg-delay-2 relative">
              <div
                aria-hidden="true"
                className="absolute -inset-2 rounded-[28px] bg-[radial-gradient(70%_60%_at_50%_0%,rgba(120,140,170,0.10),transparent_70%)] blur-2xl"
              />
              <div className="tg-glass relative overflow-hidden rounded-3xl p-5">
                {/* Window header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <TGLogo size={22} />
                    <div className="text-[12px] font-medium text-white">
                      {t(locale, "landing.cockpit.title", "Review · proposal draft")}
                    </div>
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 tg-tabular">
                      REV-4821
                    </span>
                  </div>
                  <span className="tg-chip-pending inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-current opacity-70"
                    />
                    {t(locale, "landing.cockpit.pendingHuman", "Pending human")}
                  </span>
                </div>

                {/* Search/filter bar */}
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="text-slate-500">
                    <IconSearch />
                  </span>
                  <span className="text-[12px] text-slate-500">
                    {t(
                      locale,
                      "landing.cockpit.filter",
                      "Filter findings · category, severity, status",
                    )}
                  </span>
                </div>

                {/* Advisory findings */}
                <div className="mt-4 space-y-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {t(locale, "landing.cockpit.advisoryFindings", "Advisory findings")}
                  </div>
                  <div className="tg-hover-lift rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="tg-sev-red rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                        {t(locale, "landing.cockpit.sevRed", "Red")}
                      </span>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {t(locale, "landing.cockpit.catCommercial", "Commercial commitment")}
                      </span>
                    </div>
                    <div
                      className="mt-2 text-[13.5px] font-medium leading-snug text-white"
                      dir="auto"
                    >
                      {t(locale, "landing.cockpit.finding1", "Open-ended free support implied.")}
                    </div>
                    <div className="mt-2 flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-400">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-slate-500"
                      />
                      <span dir="auto">
                        <span className="font-medium text-slate-200">
                          {t(locale, "landing.cockpit.finding1policy", "Internal Proposal Policy")}
                        </span>
                        <span className="text-slate-500"> · </span>
                        <span>
                          {t(
                            locale,
                            "landing.cockpit.finding1src",
                            "Section 3 — Indefinite support",
                          )}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="tg-hover-lift rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="tg-sev-yellow rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                        {t(locale, "landing.cockpit.sevYellow", "Yellow")}
                      </span>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {t(locale, "landing.cockpit.catPrivacy", "Privacy / confidentiality")}
                      </span>
                    </div>
                    <div
                      className="mt-2 text-[13.5px] font-medium leading-snug text-white"
                      dir="auto"
                    >
                      {t(
                        locale,
                        "landing.cockpit.finding2",
                        "Personal data disclosure not bounded.",
                      )}
                    </div>
                    <div className="mt-2 flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-400">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-slate-500"
                      />
                      <span dir="auto">
                        <span className="font-medium text-slate-200">
                          {t(
                            locale,
                            "landing.cockpit.finding2policy",
                            "Personal Data Protection Law",
                          )}
                        </span>
                        <span className="text-slate-500"> · </span>
                        <span>
                          {t(locale, "landing.cockpit.finding2src", "Article 15 — Disclosure")}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Audit trail mini */}
                <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      {t(locale, "landing.cockpit.auditTrail", "Audit trail")}
                    </div>
                    <span className="text-[10px] text-slate-500 tg-tabular">today · 14:32</span>
                  </div>
                  <ol className="mt-2 space-y-1.5 text-[11.5px] text-slate-400">
                    <li className="flex items-center gap-2">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                      <span className="text-slate-200" dir="auto">
                        {t(locale, "landing.cockpit.audit1", "Review submitted")}
                      </span>
                      <span className="ms-auto tg-tabular">14:28</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                      <span className="text-slate-200" dir="auto">
                        {t(locale, "landing.cockpit.audit2", "Findings generated · 2 advisory")}
                      </span>
                      <span className="ms-auto tg-tabular">14:29</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-slate-300 tg-pulse-soft"
                      />
                      <span className="text-slate-200" dir="auto">
                        {t(locale, "landing.cockpit.audit3", "Awaiting reviewer")}
                      </span>
                      <span className="ms-auto tg-tabular">14:32</span>
                    </li>
                  </ol>
                </div>

                {/* Human decision footer */}
                <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-gradient-to-r from-white/[0.05] to-transparent px-3.5 py-3">
                  <div className="flex items-center gap-2 text-[12px] text-slate-300">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-900">
                      <IconShield />
                    </span>
                    <span dir="auto">
                      <span className="font-semibold text-white">
                        {t(locale, "landing.cockpit.finalDecision", "Final internal decision")}
                      </span>
                      <span className="text-slate-500">
                        {t(locale, "landing.cockpit.pendingReviewer", " · pending reviewer")}
                      </span>
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    {t(locale, "landing.cockpit.citationTransparency", "Citation transparency")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── WORKFLOW ─────────────────────────────────────────────── */}
      <section
        id="workflow"
        className="relative z-10 mx-auto max-w-[1600px] px-6 py-12 sm:py-14 lg:px-10"
      >
        <div className="tg-fade-up max-w-3xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {t(locale, "landing.workflow.kicker", "Workflow")}
          </div>
          <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
            {t(
              locale,
              "landing.workflow.h2",
              "Submit text → advisory findings → source units → final internal decision.",
            )}
          </h2>
        </div>

        <div className="tg-glass mt-6 rounded-3xl p-5 sm:p-6">
          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 12"
              preserveAspectRatio="none"
              className="absolute inset-x-0 top-[44px] hidden h-3 lg:block"
            >
              <line
                x1="0"
                y1="6"
                x2="1000"
                y2="6"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="1.5"
                strokeDasharray="2 6"
              />
              <line
                x1="0"
                y1="6"
                x2="1000"
                y2="6"
                stroke="url(#tgRail)"
                strokeWidth="1.5"
                className="tg-rail-draw"
              />
              <defs>
                <linearGradient id="tgRail" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#cbd5e1" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#cbd5e1" stopOpacity="0.45" />
                  <stop offset="1" stopColor="#cbd5e1" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
            {/* Horizontal scroll-snap rail of larger, vivid step cards */}
            <ol className="tg-scroll-rail relative flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 pt-2">
              {WORKFLOW.map((s, i) => (
                <li
                  key={s.n}
                  className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass-soft tg-hover-lift relative w-[230px] shrink-0 snap-start rounded-2xl p-5 sm:w-[244px]`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-[13px] font-semibold text-emerald-200 tg-tabular">
                      {s.n}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      {t(locale, "landing.workflow.step", "Step")}
                    </span>
                  </div>
                  <div
                    className="mt-4 text-[15.5px] font-semibold leading-snug text-white"
                    dir="auto"
                  >
                    {t(locale, s.lKey, s.label)}
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400" dir="auto">
                    {t(locale, s.sKey, s.sub)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ─── COVERAGE ─────────────────────────────────────────────── */}
      <section
        id="coverage"
        className="relative z-10 mx-auto max-w-[1600px] px-6 py-12 sm:py-14 lg:px-10"
      >
        <div className="tg-fade-up flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              {t(locale, "landing.coverage.kicker", "Coverage")}
            </div>
            <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
              {t(locale, "landing.coverage.h2", "Findings link to approved source units.")}
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-slate-400">
              {t(
                locale,
                "landing.coverage.p",
                "The approved source documents currently live for retrieval. Source approval controls retrieval and citation eligibility only — not content approval.",
              )}
            </p>
          </div>
          <Link
            href="/sources"
            className="group inline-flex items-center gap-1.5 text-[13.5px] font-medium text-slate-300 transition-colors hover:text-white"
          >
            {t(locale, "landing.hero.sourceLibrary", "Source library")}
            <span className="transition-transform group-hover:translate-x-0.5">
              <IconArrow />
            </span>
          </Link>
        </div>

        <CoverageRail locale={locale} />
      </section>

      {/* ─── TRUST BOUNDARY ──────────────────────────────────────── */}
      <section
        id="boundary"
        className="relative z-10 mx-auto max-w-[1600px] px-6 py-12 sm:py-14 lg:px-10"
      >
        <div className="tg-fade-up max-w-3xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {t(locale, "landing.boundary.kicker", "Trust boundary")}
          </div>
          <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
            {t(
              locale,
              "landing.boundary.h2",
              "Designed for advisory review, not a decision engine.",
            )}
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-slate-400">
            {t(
              locale,
              "landing.boundary.p",
              "Trust Gate does not provide legal advice. Trust Gate does not publish, send, file, or authorize external use. Trust Gate does not let AI or rules make the final decision.",
            )}
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BOUNDARIES.map((b, i) => (
            <div
              key={b.title}
              className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass tg-hover-lift relative overflow-hidden rounded-2xl p-5`}
            >
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px tg-edge-top" />
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900"
                >
                  <IconCheck />
                </span>
                <div className="text-[14px] font-semibold text-white" dir="auto">
                  {t(locale, b.tKey, b.title)}
                </div>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-slate-400" dir="auto">
                {t(locale, b.bKey, b.body)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── PILOT SCENARIOS ─────────────────────────────────────── */}
      <section
        id="pilots"
        className="relative z-10 mx-auto max-w-[1600px] px-6 py-12 sm:py-14 lg:px-10"
      >
        <div className="tg-fade-up max-w-3xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {t(locale, "landing.pilots.kicker", "Pilot scenarios")}
          </div>
          <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
            {t(locale, "landing.pilots.h2", "Tested against curated review scenarios.")}
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-slate-400">
            {t(
              locale,
              "landing.pilots.p",
              "A regression suite exercises representative review scenarios so advisory behavior stays consistent.",
            )}
          </p>
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PILOTS.map((p, i) => (
            <li
              key={p.title}
              className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass-soft tg-hover-lift flex items-start gap-3 rounded-xl p-4`}
            >
              <span
                aria-hidden="true"
                className="tg-chip-active mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full"
              >
                <IconCheck />
              </span>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium leading-snug text-white" dir="auto">
                  {t(locale, p.tKey, p.title)}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  <IconClock />
                  <span dir="auto">{t(locale, p.tagKey, p.tag)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ─── FINAL CTA ───────────────────────────────────────────── */}
      <section className="relative z-10 mx-auto max-w-[1600px] px-6 py-12 sm:py-14 lg:px-10">
        <div className="tg-glass tg-fade-up relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgba(148,163,184,0.08),transparent_70%)]"
          />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px tg-edge-top" />
          <div className="relative flex flex-wrap items-start justify-between gap-8">
            <div className="max-w-xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                {t(locale, "landing.cta.kicker", "Ready when you are")}
              </div>
              <h2 className="mt-3 text-[32px] font-semibold tracking-tight text-white sm:text-[40px]">
                {t(locale, "landing.cta.h2", "Try a review.")}
              </h2>
              <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-slate-300">
                {t(
                  locale,
                  "landing.cta.p",
                  "Submit a draft. See advisory findings linked to approved source units. The final internal decision stays with a human reviewer.",
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/review"
                className="tg-btn-primary group inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t(locale, "landing.nav.startReview", "Start review")}
                <span className="transition-transform group-hover:translate-x-0.5">
                  <IconArrow />
                </span>
              </Link>
              <Link
                href="/dashboard"
                className="tg-btn-ghost inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t(locale, "landing.nav.openDashboard", "Open dashboard")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Boundary notice */}
      <section className="relative z-10 mx-auto max-w-[1600px] px-6 pb-12 lg:px-10">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-1">
          <BoundaryNotice />
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 bg-slate-950/40">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-6 py-6 text-[12px] text-slate-500 lg:px-10">
          <div className="flex items-center gap-2.5">
            <TGLogo size={20} />
            <span className="font-medium text-slate-300">Trust Gate</span>
            <span className="text-slate-600">·</span>
            <span>{t(locale, "landing.nav.commandCenter", "Compliance command center")}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-slate-300">
              {t(locale, "landing.footer.dashboard", "Dashboard")}
            </Link>
            <Link href="/queue" className="hover:text-slate-300">
              {t(locale, "landing.footer.queue", "Queue")}
            </Link>
            <Link href="/sources" className="hover:text-slate-300">
              {t(locale, "landing.footer.sources", "Sources")}
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
