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
  neutral: "bg-slate-50 text-slate-500 ring-slate-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
  icon,
}: StatCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-[1px] hover:border-slate-300 hover:shadow-[0_2px_4px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.12)]">
      <span
        aria-hidden="true"
        className={`absolute left-0 top-0 h-full w-[3px] ${ACCENT[tone]}`}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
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
        className="mt-3 text-[28px] font-semibold leading-none tracking-tight text-slate-900"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {value}
      </div>
      {hint ? (
        <div className="mt-2 text-[12px] leading-relaxed text-slate-500">{hint}</div>
      ) : null}
    </div>
  );
}
