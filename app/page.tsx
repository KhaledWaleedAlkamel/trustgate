import Link from "next/link";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";

export const dynamic = "force-dynamic";

// ── Content ───────────────────────────────────────────────────────────

const NAV_LINKS: { href: string; label: string }[] = [
  { href: "#workflow", label: "Workflow" },
  { href: "#coverage", label: "Coverage" },
  { href: "#boundary", label: "Boundary" },
  { href: "#pilots", label: "Pilots" },
];

const HERO_METRICS: { k: string; v: string }[] = [
  { k: "Review modes", v: "4" },
  { k: "Source frameworks", v: "3 live" },
  { k: "Pilot scenarios", v: "4 tested" },
  { k: "Final decision", v: "Human" },
];

const WORKFLOW: { n: string; label: string; sub: string }[] = [
  { n: "01", label: "Submit text", sub: "Submit content for review" },
  { n: "02", label: "Advisory findings", sub: "Trust Gate detects risk signals" },
  { n: "03", label: "Source units", sub: "Findings link to approved source units" },
  { n: "04", label: "Reviewer checks", sub: "A reviewer checks findings and sources" },
  { n: "05", label: "Final decision", sub: "The reviewer records an internal decision" },
];

const BOUNDARIES: { title: string; body: string }[] = [
  { title: "Review-support only", body: "Advisory findings. No publish, send, file, or authorize external use." },
  { title: "Human decision required", body: "Every review remains pending a human reviewer's final internal decision." },
  { title: "Not legal advice", body: "Trust Gate does not provide legal advice or let AI or rules make the final decision." },
  { title: "Not a compliance sign-off", body: "Source approval controls retrieval and citation eligibility only." },
];

const COVERAGE: {
  name: string;
  scope: string;
  units: string;
  status: "Active · selective" | "Planned" | "Reference only";
  tone: "active" | "planned" | "reference";
}[] = [
  { name: "PDPL", scope: "Personal Data Protection Law", units: "8 source units", status: "Active · selective", tone: "active" },
  { name: "NCA ECC-2:2024", scope: "Essential Cybersecurity Controls", units: "5 source units", status: "Active · selective", tone: "active" },
  { name: "Saudi E-Commerce Law", scope: "Commercial commitments and consumer claims", units: "Selective coverage", status: "Active · selective", tone: "active" },
  { name: "PDPL Implementing Regulation", scope: "Clarifies PDPL articles", units: "Package ready", status: "Planned", tone: "planned" },
  { name: "NIST AI RMF · OWASP LLM Top 10", scope: "International AI guidance", units: "Package ready", status: "Planned", tone: "planned" },
  { name: "Ministry of Commerce examples", scope: "Illustrative enforcement cases", units: "Not binding law", status: "Reference only", tone: "reference" },
];

const CHIP_TONE: Record<string, string> = {
  active: "tg-chip-active",
  planned: "tg-chip-planned",
  reference: "tg-chip-ref",
};

const PILOTS: { title: string; tag: string }[] = [
  { title: "PDPL purpose limitation", tag: "Privacy" },
  { title: "PDPL breach notification", tag: "Privacy" },
  { title: "NCA incident management", tag: "Cybersecurity" },
  { title: "Open-ended commercial commitment", tag: "Commercial" },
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
          <stop offset="0" stopColor="#7dd3fc" />
          <stop offset="0.5" stopColor="#a5b4fc" />
          <stop offset="1" stopColor="#6ee7b7" />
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
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}
function IconDoc() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 3h7l4 4v10a1.5 1.5 0 01-1.5 1.5H4.5A1.5 1.5 0 013 17V4.5A1.5 1.5 0 014.5 3z" />
      <path d="M11.5 3v4h4M6.5 11h7M6.5 14h5" />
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
function IconCheck() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6.5l2 2 4-5" />
    </svg>
  );
}
function IconSearch() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="9" r="5.5" />
      <path d="M13 13l3.5 3.5" />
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

// ── Page ──────────────────────────────────────────────────────────────

export default function IntroPage() {
  return (
    <main className="tg-page-dark relative min-h-dvh overflow-x-hidden">
      {/* Background grid + drifting beams */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-0 tg-grid" />
        <div className="absolute -top-40 left-1/2 h-[640px] w-[110%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.25),rgba(99,102,241,0.18)_40%,transparent_70%)] blur-3xl tg-beam-drift" />
        <div className="absolute inset-x-0 top-0 h-px tg-edge-top" />
      </div>

      {/* Floating glass navigation */}
      <nav className="sticky top-4 z-50 mx-auto mt-4 w-full max-w-6xl px-4">
        <div className="tg-glass flex items-center justify-between rounded-2xl px-3 py-2.5 sm:px-4">
          <Link href="/" className="flex items-center gap-2.5 focus-visible:outline-none">
            <TGLogo />
            <div className="leading-tight">
              <div className="text-[13px] font-semibold tracking-tight text-white">
                Trust Gate
              </div>
              <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                Compliance command center
              </div>
            </div>
          </Link>
          <div className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-md px-3 py-1.5 text-[13px] font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="hidden rounded-md px-3 py-1.5 text-[13px] font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white sm:inline-flex"
            >
              Open dashboard
            </Link>
            <Link
              href="/reviews/new"
              className="tg-btn-primary inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-[13px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Start review
              <IconArrow />
            </Link>
          </div>
        </div>
      </nav>

      {/* ─── HERO ────────────────────────────────────────────────── */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-16 pb-24 sm:pt-24 sm:pb-32 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="tg-fade-up flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-300">
                <span aria-hidden="true" className="relative inline-flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/60 tg-pulse-soft" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                Advisory · pending human review
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                Review-support · not auto-approval
              </span>
            </div>

            <h1 className="tg-fade-up tg-delay-1 mt-7 text-[44px] font-semibold tracking-[-0.02em] leading-[1.05] text-white sm:text-[56px] lg:text-[64px]">
              {`Source-backed review before risky content goes out.`}
            </h1>

            <p className="tg-fade-up tg-delay-2 mt-6 max-w-[36rem] text-[17px] leading-relaxed text-slate-300">
              {`Trust Gate detects risky wording, creates advisory findings, and links them to approved source units. It is designed to keep the final decision with a human reviewer — the final internal decision.`}
            </p>

            <p className="tg-fade-up tg-delay-2 mt-3 max-w-[32rem] text-[13px] italic leading-relaxed text-slate-500">
              {`"Review risky wording before it becomes a commitment."`}
            </p>

            <div className="tg-fade-up tg-delay-3 mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/reviews/new"
                className="tg-btn-primary group inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Start review
                <span className="transition-transform group-hover:translate-x-0.5"><IconArrow /></span>
              </Link>
              <Link
                href="/dashboard"
                className="tg-btn-ghost inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Open dashboard
              </Link>
              <span aria-hidden="true" className="h-6 w-px bg-white/10" />
              <Link href="/queue" className="text-sm font-medium text-slate-400 transition-colors hover:text-white">
                Review queue
              </Link>
              <Link href="/sources" className="text-sm font-medium text-slate-400 transition-colors hover:text-white">
                Source library
              </Link>
            </div>

            <div className="tg-fade-up tg-delay-4 mt-12 grid max-w-2xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/5 sm:grid-cols-4">
              {HERO_METRICS.map((m) => (
                <div key={m.k} className="bg-slate-950/40 px-4 py-3.5 backdrop-blur-sm">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {m.k}
                  </div>
                  <div className="mt-1 text-lg font-semibold tracking-tight text-white tg-tabular">
                    {m.v}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cockpit preview */}
          <div className="lg:col-span-5">
            <div className="tg-fade-up tg-delay-2 relative">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-[32px] bg-[radial-gradient(60%_60%_at_20%_20%,rgba(56,189,248,0.28),transparent_60%),radial-gradient(60%_60%_at_80%_80%,rgba(167,139,250,0.24),transparent_60%)] blur-2xl"
              />
              <div className="tg-glass relative overflow-hidden rounded-3xl p-5">
                {/* Window header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <TGLogo size={22} />
                    <div className="text-[12px] font-medium text-white">Review · proposal draft</div>
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 tg-tabular">REV-4821</span>
                  </div>
                  <span className="tg-chip-pending inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-400 tg-pulse-soft" />
                    Pending human
                  </span>
                </div>

                {/* Search/filter bar */}
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="text-slate-500"><IconSearch /></span>
                  <span className="text-[12px] text-slate-500">Filter findings · category, severity, status</span>
                </div>

                {/* Advisory findings */}
                <div className="mt-4 space-y-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Advisory findings
                  </div>
                  <div className="tg-hover-lift rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="tg-sev-red rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">Red</span>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Commercial commitment</span>
                    </div>
                    <div className="mt-2 text-[13.5px] font-medium leading-snug text-white">
                      Open-ended free support implied.
                    </div>
                    <div className="mt-2 flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-400">
                      <span aria-hidden="true" className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-slate-500" />
                      <span>
                        <span className="font-medium text-slate-200">Internal Proposal Policy</span>
                        <span className="text-slate-500"> · </span>
                        <span>Section 3 — Indefinite support</span>
                      </span>
                    </div>
                  </div>
                  <div className="tg-hover-lift rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="tg-sev-yellow rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">Yellow</span>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Privacy / confidentiality</span>
                    </div>
                    <div className="mt-2 text-[13.5px] font-medium leading-snug text-white">
                      Personal data disclosure not bounded.
                    </div>
                    <div className="mt-2 flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-400">
                      <span aria-hidden="true" className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-slate-500" />
                      <span>
                        <span className="font-medium text-slate-200">Personal Data Protection Law</span>
                        <span className="text-slate-500"> · </span>
                        <span>Article 15 — Disclosure</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Audit trail mini */}
                <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Audit trail
                    </div>
                    <span className="text-[10px] text-slate-500 tg-tabular">today · 14:32</span>
                  </div>
                  <ol className="mt-2 space-y-1.5 text-[11.5px] text-slate-400">
                    <li className="flex items-center gap-2">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      <span className="text-slate-200">Review submitted</span>
                      <span className="ml-auto tg-tabular">14:28</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                      <span className="text-slate-200">Findings generated · 2 advisory</span>
                      <span className="ml-auto tg-tabular">14:29</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-400 tg-pulse-soft" />
                      <span className="text-slate-200">Awaiting reviewer</span>
                      <span className="ml-auto tg-tabular">14:32</span>
                    </li>
                  </ol>
                </div>

                {/* Human decision footer */}
                <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-gradient-to-r from-white/[0.05] to-transparent px-3.5 py-3">
                  <div className="flex items-center gap-2 text-[12px] text-slate-300">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-900">
                      <IconShield />
                    </span>
                    <span>
                      <span className="font-semibold text-white">Final internal decision</span>
                      <span className="text-slate-500"> · pending reviewer</span>
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">Citation transparency</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── WORKFLOW ─────────────────────────────────────────────── */}
      <section id="workflow" className="relative z-10 mx-auto max-w-6xl px-6 py-20 sm:py-24 lg:px-10">
        <div className="tg-fade-up max-w-3xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Workflow
          </div>
          <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
            Submit text → advisory findings → source units → final internal decision.
          </h2>
        </div>

        <div className="tg-glass mt-10 rounded-3xl p-6 sm:p-8">
          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 12"
              preserveAspectRatio="none"
              className="absolute left-0 right-0 top-1/2 hidden h-3 -translate-y-1/2 lg:block"
            >
              <line x1="0" y1="6" x2="1000" y2="6" stroke="rgba(148,163,184,0.18)" strokeWidth="1.5" strokeDasharray="2 6" />
              <line x1="0" y1="6" x2="1000" y2="6" stroke="url(#tgRail)" strokeWidth="1.5" className="tg-rail-draw" />
              <defs>
                <linearGradient id="tgRail" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#7dd3fc" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#7dd3fc" stopOpacity="0.7" />
                  <stop offset="1" stopColor="#a5b4fc" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
            <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
              {WORKFLOW.map((s, i) => (
                <li
                  key={s.n}
                  className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass-soft tg-hover-lift relative rounded-2xl p-4`}
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[11px] font-semibold text-white tg-tabular">
                      {s.n}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Step</span>
                  </div>
                  <div className="mt-3 text-[14px] font-semibold leading-snug text-white">
                    {s.label}
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    {s.sub}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ─── COVERAGE ─────────────────────────────────────────────── */}
      <section id="coverage" className="relative z-10 mx-auto max-w-6xl px-6 py-20 sm:py-24 lg:px-10">
        <div className="tg-fade-up flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Coverage</div>
            <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
              Findings link to approved source units.
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-slate-400">
              Source approval controls retrieval and citation eligibility only. International references are non-binding guidance.
            </p>
          </div>
          <Link href="/sources" className="group inline-flex items-center gap-1.5 text-[13.5px] font-medium text-slate-300 transition-colors hover:text-white">
            Source library
            <span className="transition-transform group-hover:translate-x-0.5"><IconArrow /></span>
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COVERAGE.map((c, i) => (
            <div
              key={c.name}
              className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass tg-hover-lift relative overflow-hidden rounded-2xl p-5`}
            >
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px tg-edge-top" />
              <div className="flex items-start justify-between gap-3">
                <div className="text-[15px] font-semibold tracking-tight text-white">{c.name}</div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${CHIP_TONE[c.tone]}`}>
                  {c.status}
                </span>
              </div>
              <div className="mt-2 text-[12.5px] leading-relaxed text-slate-400">{c.scope}</div>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11.5px] text-slate-500">
                <span className="flex items-center gap-1.5"><span className="text-slate-500"><IconDoc /></span><span className="tg-tabular">{c.units}</span></span>
                <span className="text-slate-500">Approved · retrieval-only</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── TRUST BOUNDARY ──────────────────────────────────────── */}
      <section id="boundary" className="relative z-10 mx-auto max-w-6xl px-6 py-20 sm:py-24 lg:px-10">
        <div className="tg-fade-up max-w-3xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Trust boundary</div>
          <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
            Designed for advisory review, not auto-approval.
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-slate-400">
            {`Trust Gate does not provide legal advice. Trust Gate does not publish, send, file, or authorize external use. Trust Gate does not let AI or rules make the final decision.`}
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BOUNDARIES.map((b, i) => (
            <div
              key={b.title}
              className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass tg-hover-lift relative overflow-hidden rounded-2xl p-5`}
            >
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px tg-edge-top" />
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900">
                  <IconCheck />
                </span>
                <div className="text-[14px] font-semibold text-white">{b.title}</div>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-slate-400">{b.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── PILOT SCENARIOS ─────────────────────────────────────── */}
      <section id="pilots" className="relative z-10 mx-auto max-w-6xl px-6 py-20 sm:py-24 lg:px-10">
        <div className="tg-fade-up max-w-3xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Pilot scenarios</div>
          <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
            Tested against curated review scenarios.
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-slate-400">
            A regression suite exercises representative review scenarios so advisory behavior stays consistent.
          </p>
        </div>

        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PILOTS.map((p, i) => (
            <li
              key={p.title}
              className={`tg-fade-up tg-delay-${Math.min(i + 1, 6)} tg-glass-soft tg-hover-lift flex items-start gap-3 rounded-xl p-4`}
            >
              <span aria-hidden="true" className="tg-chip-active mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full">
                <IconCheck />
              </span>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium leading-snug text-white">{p.title}</div>
                <div className="mt-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  <IconClock />
                  <span>{p.tag}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ─── FINAL CTA ───────────────────────────────────────────── */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-20 sm:py-24 lg:px-10">
        <div className="tg-glass tg-fade-up relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_15%_20%,rgba(56,189,248,0.22),transparent_60%),radial-gradient(60%_60%_at_85%_80%,rgba(167,139,250,0.18),transparent_60%)] tg-beam-drift" />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px tg-edge-top" />
          <div className="relative flex flex-wrap items-start justify-between gap-8">
            <div className="max-w-xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Ready when you are</div>
              <h2 className="mt-3 text-[32px] font-semibold tracking-tight text-white sm:text-[40px]">
                Try a review.
              </h2>
              <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-slate-300">
                Submit a draft. See advisory findings linked to approved source units. The final internal decision stays with a human reviewer.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/reviews/new"
                className="tg-btn-primary group inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Start review
                <span className="transition-transform group-hover:translate-x-0.5"><IconArrow /></span>
              </Link>
              <Link
                href="/dashboard"
                className="tg-btn-ghost inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Open dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Boundary notice */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-12 lg:px-10">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-1">
          <BoundaryNotice />
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 bg-slate-950/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-[12px] text-slate-500 lg:px-10">
          <div className="flex items-center gap-2.5">
            <TGLogo size={20} />
            <span className="font-medium text-slate-300">Trust Gate</span>
            <span className="text-slate-600">·</span>
            <span>Compliance command center</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-slate-300">Dashboard</Link>
            <Link href="/queue" className="hover:text-slate-300">Queue</Link>
            <Link href="/sources" className="hover:text-slate-300">Sources</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
