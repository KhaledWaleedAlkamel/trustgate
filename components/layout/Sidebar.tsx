"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, ReactNode } from "react";
import { t, type Locale } from "@/lib/i18n/strings";

// ── Icons (stroke style, 24px grid) ───────────────────────────────────
type IconProps = { className?: string };

function Svg({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const IconHome = (p: IconProps) => (
  <Svg {...p}>
    <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z" />
  </Svg>
);
const IconSearch = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </Svg>
);
const IconGrid = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
  </Svg>
);
const IconQueue = (p: IconProps) => (
  <Svg {...p}>
    <rect x="8" y="3" width="8" height="4" rx="1" />
    <path d="M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3" />
    <path d="m9 14 2 2 4-4" />
  </Svg>
);
const IconBook = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
    <path d="M19 19H6a2 2 0 0 0-2 2" />
  </Svg>
);
const IconClock = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
);
const IconPlus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

// ── Nav data ──────────────────────────────────────────────────────────
// SECTIONS lives here (not a shared module) so nav.test can pin the routes to
// the sidebar. It's exported so the mobile drawer (MobileNav) renders the exact
// same items — one source of truth, no drift as nav grows.
export interface NavItem {
  href: string;
  label: string;
  tKey: string;
  Icon: ComponentType<IconProps>;
}

export const SECTIONS: { label: string; tKey: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    tKey: "nav.workspace",
    items: [
      { href: "/", label: "Home", tKey: "nav.home", Icon: IconHome },
      { href: "/review", label: "Review", tKey: "nav.review", Icon: IconSearch },
      { href: "/dashboard", label: "Dashboard", tKey: "nav.dashboard", Icon: IconGrid },
      { href: "/queue", label: "Approval queue", tKey: "nav.queue", Icon: IconQueue },
    ],
  },
  {
    label: "Knowledge",
    tKey: "nav.knowledge",
    items: [
      { href: "/sources", label: "Source units", tKey: "nav.sources", Icon: IconBook },
      { href: "/audit", label: "Audit log", tKey: "nav.audit", Icon: IconClock },
    ],
  },
];

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col self-start border-e border-white/10 bg-slate-950/40 backdrop-blur-xl md:flex">
      {/* Brand */}
      <div className="border-b border-white/10 px-5 py-4">
        <Link href="/" className="block">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">LeenAI</div>
          <div className="bg-gradient-to-r from-indigo-300 via-sky-300 to-cyan-200 bg-clip-text text-base font-semibold tracking-tight text-transparent">
            Trust Gate
          </div>
        </Link>
        <div className="mt-2 inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-300">
          {t(locale, "brand.advisory", "Advisory · pending human review")}
        </div>
      </div>

      {/* Nav */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {SECTIONS.map((section) => (
          <div key={section.label} className="mb-5">
            <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {t(locale, section.tKey, section.label)}
            </div>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href);
                const { Icon } = item;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={
                        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all " +
                        (active
                          ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-[0_6px_22px_-6px_rgba(34,211,238,0.55)]"
                          : "text-slate-400 hover:bg-white/5 hover:text-white")
                      }
                    >
                      <Icon
                        className={
                          "h-[18px] w-[18px] shrink-0 transition-colors " +
                          (active ? "text-slate-950" : "text-slate-500 group-hover:text-slate-200")
                        }
                      />
                      <span>{t(locale, item.tKey, item.label)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom CTA */}
      <div className="border-t border-white/10 p-3">
        <Link
          href="/review"
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-400 px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_24px_-8px_rgba(37,99,235,0.6)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          <IconPlus className="h-4 w-4" />
          {t(locale, "nav.newReview", "New review")}
        </Link>
      </div>
    </aside>
  );
}
