import { loginAction } from "@/features/auth/actions";

export const dynamic = "force-dynamic";

const INPUT =
  "block w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[14px] text-slate-100 placeholder:text-slate-500 transition-colors hover:border-white/20 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/15";
const LABEL =
  "mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400";

export default function LoginPage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const hasError = searchParams?.error === "1";
  return (
    <main className="tg-page-dark flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-[0_20px_60px_-20px_rgba(2,6,23,0.8)]">
        <div className="mb-5 text-center">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Trust Gate
          </div>
          <h1 className="mt-1 text-[20px] font-semibold tracking-tight text-white">
            Sign in
          </h1>
        </div>

        {hasError ? (
          <div className="mb-4 rounded-md border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-[12.5px] text-rose-300">
            Invalid email or password.
          </div>
        ) : null}

        <form action={loginAction} className="space-y-4">
          <div>
            <label htmlFor="email" className={LABEL}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              autoFocus
              className={INPUT}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className={LABEL}>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={INPUT}
            />
          </div>
          <button
            type="submit"
            className="tg-btn-primary w-full rounded-md px-4 py-2.5 text-[14px] font-semibold"
          >
            Sign in
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500">
          Accounts are provisioned by an administrator. There is no public sign-up.
        </p>
      </div>
    </main>
  );
}
