export function BoundaryNotice({ variant = "default" }: { variant?: "default" | "inline" }) {
  if (variant === "inline") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-white/5 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-300">
        Advisory · pending human review
      </span>
    );
  }
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Advisory boundary
      </div>
      <p className="mt-1">
        Trust Gate produces advisory findings only. It does not publish, send, file,
        or authorize use. Every review remains pending a human reviewer&rsquo;s
        internal decision.
      </p>
    </div>
  );
}
