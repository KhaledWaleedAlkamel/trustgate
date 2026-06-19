"use client";

import { useEffect, useState } from "react";

/**
 * Dev-only floating control to flip the document between LTR and RTL so RTL
 * readiness can be eyeballed before Arabic input lands. Not rendered in
 * production (see app/layout.tsx). It mutates document.documentElement.dir
 * directly — the same attribute a future locale switch would set.
 */
export function DirToggle() {
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");

  useEffect(() => {
    document.documentElement.dir = dir;
  }, [dir]);

  return (
    <button
      type="button"
      onClick={() => setDir((d) => (d === "ltr" ? "rtl" : "ltr"))}
      aria-label={`Switch to ${dir === "ltr" ? "RTL" : "LTR"} (dev)`}
      className="tg-glass fixed bottom-4 end-4 z-[100] inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200 shadow-lg transition-colors hover:text-white"
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      dir · {dir}
    </button>
  );
}
