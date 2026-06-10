import Link from "next/link";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";

export function Header() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3">
      <div className="md:hidden">
        <Link href="/" className="font-semibold tracking-tight">
          Trust Gate
        </Link>
      </div>
      <div className="hidden text-xs text-slate-500 md:block">
        Pre-publication &amp; pre-commitment review
      </div>
      <div className="flex items-center gap-3">
        <BoundaryNotice variant="inline" />
      </div>
    </header>
  );
}
