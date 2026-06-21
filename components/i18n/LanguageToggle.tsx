"use client";

import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/strings";

// One-click EN ⇄ AR switch. Persists the choice in a cookie, flips the document
// direction/lang immediately (no flash), then refreshes so server components
// re-render their translated strings. Only the UI language changes — retrieval
// and AI content are unaffected.
//
// The label names the *other* language in the *current* page language (EN page →
// "Arabic", AR page → "الإنجليزية") rather than in its own script, so a single
// foreign word never sits inside an otherwise one-language bar.
export function LanguageToggle({ locale }: { locale: Locale }) {
  const router = useRouter();
  const next: Locale = locale === "en" ? "ar" : "en";

  function switchTo() {
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
    const html = document.documentElement;
    html.lang = next;
    html.dir = next === "ar" ? "rtl" : "ltr";
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={switchTo}
      aria-label={locale === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}
      className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[13px] font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 text-slate-400"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 9h17M3.5 15h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      {locale === "en" ? "Arabic" : "الإنجليزية"}
    </button>
  );
}
