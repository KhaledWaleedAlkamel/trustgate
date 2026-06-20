"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t, type Locale } from "@/lib/i18n/strings";
import { SECTIONS, isActive } from "@/components/layout/Sidebar";

// ── Tiny icons (match the sidebar's 24px stroke grid) ─────────────────
function IconMenu() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
function IconClose() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
function IconPlus() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/**
 * Mobile-only navigation. Below `md` the desktop sidebar is hidden, so this
 * renders a hamburger in the top bar that opens the same nav as a slide-in
 * drawer. The overlay is portaled to <body> because the top bars use
 * backdrop-filter (which would otherwise become the containing block for a
 * fixed child and trap the drawer inside the bar).
 *
 * RTL: the panel docks on the start edge (left in LTR, right in RTL) and slides
 * in from there. Honors prefers-reduced-motion, locks body scroll while open,
 * closes on route change / Escape / scrim tap, and restores focus to the
 * trigger on close.
 */
export function MobileNav({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Close whenever the route changes (a nav item was followed).
  useEffect(() => setOpen(false), [pathname]);

  // While open: lock body scroll, close on Escape, move focus into the drawer.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const overlay = (
    <div
      className={"fixed inset-0 z-[60] md:hidden " + (open ? "" : "pointer-events-none")}
      aria-hidden={!open}
    >
      {/* Scrim — tap to dismiss */}
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label={t(locale, "nav.closeMenu", "Close navigation menu")}
        onClick={close}
        className={
          "absolute inset-0 h-full w-full cursor-default bg-slate-950/70 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none " +
          (open ? "opacity-100" : "opacity-0")
        }
      />
      {/* Panel — docks on the start edge, slides in from there */}
      <div
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        className={
          "absolute inset-y-0 start-0 flex w-72 max-w-[82vw] flex-col border-e border-white/10 bg-slate-950/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 motion-reduce:transition-none " +
          (open ? "translate-x-0" : "-translate-x-full rtl:translate-x-full")
        }
      >
        {/* Brand + close */}
        <div className="flex items-start justify-between border-b border-white/10 px-5 py-4">
          <div>
            <Link href="/" onClick={close} className="block focus-visible:outline-none">
              <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                LeenAI
              </div>
              <div className="bg-gradient-to-r from-indigo-300 via-sky-300 to-cyan-200 bg-clip-text text-base font-semibold tracking-tight text-transparent">
                Trust Gate
              </div>
            </Link>
            <div className="mt-2 inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-300">
              {t(locale, "brand.advisory", "Advisory · pending human review")}
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={t(locale, "nav.closeMenu", "Close navigation menu")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
          >
            <IconClose />
          </button>
        </div>

        {/* Nav — same SECTIONS as the desktop sidebar */}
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
                        onClick={close}
                        aria-current={active ? "page" : undefined}
                        className={
                          "group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all " +
                          (active
                            ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-[0_6px_22px_-6px_rgba(34,211,238,0.55)]"
                            : "text-slate-300 hover:bg-white/5 hover:text-white")
                        }
                      >
                        <Icon
                          className={
                            "h-[18px] w-[18px] shrink-0 " +
                            (active
                              ? "text-slate-950"
                              : "text-slate-400 group-hover:text-slate-200")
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

        {/* CTA */}
        <div className="border-t border-white/10 p-3">
          <Link
            href="/review"
            onClick={close}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-400 px-4 py-3 text-[13.5px] font-semibold text-white shadow-[0_8px_24px_-8px_rgba(37,99,235,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <IconPlus />
            {t(locale, "nav.newReview", "New review")}
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t(locale, "nav.openMenu", "Open navigation menu")}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-200 transition-colors hover:border-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
      >
        <IconMenu />
      </button>
      {mounted ? createPortal(overlay, document.body) : null}
    </div>
  );
}
