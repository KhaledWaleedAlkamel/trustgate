import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getLocale } from "@/lib/i18n/locale";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Single auth gate for every dashboard route. In dev this returns the demo
  // user (unless DEMO_AUTH_ENABLED=false); in production an anonymous visitor
  // gets null and is sent to the login page.
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = getLocale();

  return (
    <div className="relative flex min-h-dvh">
      <Sidebar locale={locale} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header locale={locale} />
        <main className="flex-1 px-6 py-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
