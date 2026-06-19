import type { Metadata } from "next";
import "./globals.css";
import { DirToggle } from "@/components/dev/DirToggle";

export const metadata: Metadata = {
  title: "LeenAI Trust Gate",
  description:
    "Pre-publication and pre-commitment review gate. Advisory only — human reviewers make final decisions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // dir defaults to ltr; the UI chrome is English. The layout is built with
  // logical CSS so flipping to rtl (Arabic) mirrors with no rework. Pasted
  // Arabic *content* mirrors per-element via dir="auto", regardless of this.
  return (
    <html lang="en" dir="ltr">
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
