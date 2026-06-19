"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// Animated wrapper for the landing/home top nav panel.
// - Entrance: the panel "stretches in from both sides" (clip-path reveal) when
//   the home page mounts.
// - Exit: when the user navigates away from home (via this nav OR the sidebar),
//   the panel slides up and fades just before the route changes.
// Honors prefers-reduced-motion (no delay, no animation).
export function LandingTopNav({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) return; // navigate normally; no exit animation

    function onClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        leavingRef.current
      ) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      // Only intercept internal route navigations that LEAVE home. In-page
      // anchors ("#workflow") don't start with "/"; the home link itself is "/".
      if (
        !href ||
        anchor.getAttribute("target") === "_blank" ||
        !href.startsWith("/") ||
        href === "/"
      ) {
        return;
      }
      e.preventDefault();
      leavingRef.current = true;
      setLeaving(true);
      window.setTimeout(() => router.push(href), 300);
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <nav
      className={`sticky top-4 z-50 mx-auto mt-4 w-full max-w-[1600px] px-4 ${
        leaving ? "tg-nav-leaving" : "tg-nav-reveal"
      }`}
    >
      {children}
    </nav>
  );
}
