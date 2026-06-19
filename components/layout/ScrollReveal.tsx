"use client";

import { useEffect } from "react";

/**
 * Scroll-reveal for the landing's animated elements.
 *
 * The page ships its animated blocks with `.tg-fade-up`. The root layout adds
 * `sr-on` to <html> before paint, which (via globals.css) hides those blocks
 * and swaps the one-shot mount animation for a transition. This observer then
 * toggles `tg-reveal-in` as each block enters/leaves the viewport — so blocks
 * animate in on the way down AND re-animate when scrolled back into view ("load
 * / refresh" feel). Honors prefers-reduced-motion and degrades gracefully.
 */
export function ScrollReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".tg-fade-up"));
    if (els.length === 0) return;

    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce || !("IntersectionObserver" in window)) {
      // No animation: just make sure everything is visible.
      els.forEach((el) => el.classList.add("tg-reveal-in"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("tg-reveal-in", entry.isIntersecting);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -10% 0px" },
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return null;
}
