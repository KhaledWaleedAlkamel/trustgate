import { Sidebar } from "@/components/layout/Sidebar";

// The home (Introduction) renders WITH the app sidebar so it reads as part of
// the product, not a standalone marketing page — but full-bleed (no header /
// content padding) so the landing keeps its own top nav panel and hero design.
export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh">
      <Sidebar />
      <div className="relative min-w-0 flex-1">{children}</div>
    </div>
  );
}
