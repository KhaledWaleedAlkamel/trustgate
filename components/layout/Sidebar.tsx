"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
}

const SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Introduction" },
      { href: "/dashboard", label: "Dashboard" },
      { href: "/reviews", label: "Reviews" },
      { href: "/reviews/new", label: "New review" },
      { href: "/queue", label: "Approval queue" },
    ],
  },
  {
    label: "Knowledge",
    items: [
      { href: "/sources", label: "Source units" },
      { href: "/audit", label: "Audit log" },
    ],
  },
];

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
      <div className="border-b border-slate-200 px-5 py-4">
        <Link href="/" className="block">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            LeenAI
          </div>
          <div className="text-base font-semibold tracking-tight text-slate-900">
            Trust Gate
          </div>
        </Link>
        <div className="mt-2 inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-700">
          Advisory · pending human review
        </div>
      </div>

      <nav className="flex-1 px-3 py-4">
        {SECTIONS.map((section) => (
          <div key={section.label} className="mb-5">
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {section.label}
            </div>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={
                        "block rounded px-2 py-1.5 text-sm " +
                        (active
                          ? "bg-slate-900 text-white"
                          : "text-slate-700 hover:bg-slate-100")
                      }
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500">
        Source-grounded review · Approved units only · Audit trail enabled
      </div>
    </aside>
  );
}
