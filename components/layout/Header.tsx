import Link from "next/link";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { getCurrentUser } from "@/lib/auth/session";
import { logoutAction } from "@/features/auth/actions";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { MobileNav } from "@/components/layout/MobileNav";
import { t, type Locale } from "@/lib/i18n/strings";

export async function Header({ locale }: { locale: Locale }) {
  const user = await getCurrentUser();
  return (
    <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-950/30 px-4 py-3 backdrop-blur-xl sm:gap-4 sm:px-6">
      <div className="flex items-center gap-2.5 md:hidden">
        <MobileNav locale={locale} />
        <Link href="/" className="whitespace-nowrap font-semibold tracking-tight text-white">
          Trust Gate
        </Link>
      </div>
      <div className="hidden text-xs text-slate-400 md:block">
        {t(locale, "header.tagline", "Pre-publication & pre-commitment review")}
      </div>
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* The advisory chip is redundant on phones (the drawer carries the
            same badge); hide it below sm so the mobile header stays one line. */}
        <span className="hidden sm:inline-flex">
          <BoundaryNotice variant="inline" />
        </span>
        <LanguageToggle locale={locale} />
        {user ? (
          <div className="flex items-center gap-2.5">
            <span className="hidden text-[11px] text-slate-400 sm:inline" dir="auto">
              {user.email}
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-slate-200 transition-colors hover:border-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
              >
                {t(locale, "header.signOut", "Sign out")}
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </header>
  );
}
