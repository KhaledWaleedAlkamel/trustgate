import Link from "next/link";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";

export function Header() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-white/10 bg-slate-950/30 px-6 py-3 backdrop-blur-xl">
      <div className="md:hidden">
        <Link href="/" className="font-semibold tracking-tight text-white">
          Trust Gate
        </Link>
      </div>
      <div className="hidden text-xs text-slate-400 md:block">
        Pre-publication &amp; pre-commitment review
      </div>
      <div className="flex items-center gap-3">
        <BoundaryNotice variant="inline" />
      </div>
    </header>
  );
}
