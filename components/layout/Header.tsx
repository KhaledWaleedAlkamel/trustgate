import Link from "next/link";
import { BoundaryNotice } from "@/components/ui/BoundaryNotice";
import { getCurrentUser } from "@/lib/auth/session";
import { logoutAction } from "@/features/auth/actions";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { t, type Locale } from "@/lib/i18n/strings";

export async function Header({ locale }: { locale: Locale }) {
  const user = await getCurrentUser();
  return (
    <header className="flex items-center justify-between gap-4 border-b border-white/10 bg-slate-950/30 px-6 py-3 backdrop-blur-xl">
      <div className="md:hidden">
        <Link href="/" className="font-semibold tracking-tight text-white">
          Trust Gate
        </Link>
      </div>
      <div className="hidden text-xs text-slate-400 md:block">
        {t(locale, "header.tagline", "Pre-publication & pre-commitment review")}
      </div>
      <div className="flex items-center gap-3">
        <BoundaryNotice variant="inline" />
        <LanguageToggle locale={locale} />
        {user ? (
          <div className="flex items-center gap-2.5">
            <span
              className="hidden text-[11px] text-slate-400 sm:inline"
              dir="auto"
            >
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
