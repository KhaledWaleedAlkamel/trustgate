import type { Metadata } from "next";
import "./globals.css";
import { DirToggle } from "@/components/dev/DirToggle";
import { getLocale, dirFor } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  title: "LeenAI Trust Gate",
  description:
    "Pre-publication and pre-commitment review gate. Advisory only — human reviewers make final decisions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Locale comes from the tg_locale cookie (set by the language toggle). The
  // layout is built with logical CSS, so switching to Arabic flips dir="rtl"
  // and the whole UI mirrors with no rework. Pasted Arabic *content* also
  // mirrors per-element via dir="auto", independent of the chosen UI language.
  const locale = getLocale();
  return (
    <html lang={locale} dir={dirFor(locale)}>
      <body>
        {/* Set the scroll-reveal flag before paint so reveal blocks start
            hidden (no flash). Runs only with JS; without it, content shows
            normally. See ScrollReveal + globals.css `.sr-on`. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('sr-on')",
          }}
        />
        {children}
        {process.env.NODE_ENV !== "production" ? <DirToggle /> : null}
      </body>
    </html>
  );
}
