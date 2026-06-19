import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "neutral" | "amber" | "rose" | "emerald";
  icon?: ReactNode;
}

const ACCENT: Record<NonNullable<StatCardProps["tone"]>, string> = {
  neutral: "bg-slate-300",
  amber: "bg-amber-400",
  rose: "bg-rose-400",
  emerald: "bg-emerald-400",
};

const ICON_BG: Record<NonNullable<StatCardProps["tone"]>, string> = {
  neutral: "bg-white/5 text-slate-300 ring-white/10",
  amber: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  rose: "bg-rose-400/10 text-rose-300 ring-rose-400/20",
  emerald: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
};

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
  icon,
}: StatCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-[2px] hover:scale-[1.01] hover:border-white/20 hover:shadow-[0_2px_4px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.12)]">
      <span
        aria-hidden="true"
        className={`absolute start-0 top-0 h-full w-[3px] ${ACCENT[tone]}`}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          {label}
        </div>
        {icon ? (
          <div
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ${ICON_BG[tone]}`}
          >
            {icon}
          </div>
        ) : null}
      </div>
      <div
        className="mt-3 text-[28px] font-semibold leading-none tracking-tight text-white"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {value}
      </div>
      {hint ? (
        <div className="mt-2 text-[12px] leading-relaxed text-slate-400">{hint}</div>
      ) : null}
    </div>
  );
}
