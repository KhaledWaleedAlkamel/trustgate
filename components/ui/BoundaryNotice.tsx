export function BoundaryNotice({ variant = "default" }: { variant?: "default" | "inline" }) {
  if (variant === "inline") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-700">
        Advisory · pending human review
      </span>
    );
  }
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Advisory boundary
      </div>
      <p className="mt-1">
        Trust Gate produces advisory findings only. It does not publish, send, file,
        certify compliance, or provide a legal opinion. Every finding is pending a human
        reviewer&rsquo;s internal review decision.
      </p>
    </div>
  );
}
