"use client";

import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/strings";

// One-click EN ⇄ AR switch. Persists the choice in a cookie, flips the document
// direction/lang immediately (no flash), then refreshes so server components
// re-render their translated strings. Only the UI language changes — retrieval
// and AI content are unaffected.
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
      aria-label={
        next === "ar" ? "التبديل إلى العربية" : "Switch to English"
      }
      className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[12px] font-medium text-slate-200 transition-colors hover:border-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
    >
      {locale === "en" ? "العربية" : "English"}
    </button>
  );
}
