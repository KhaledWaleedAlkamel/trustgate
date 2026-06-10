import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeenAI Trust Gate",
  description:
    "Pre-publication and pre-commitment review gate. Advisory only — human reviewers make final decisions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
