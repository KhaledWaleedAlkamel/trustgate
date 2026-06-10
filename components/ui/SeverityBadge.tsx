type Severity = "GREEN" | "YELLOW" | "RED" | "BLACK" | null;

const CLASS: Record<NonNullable<Severity>, string> = {
  GREEN: "bg-emerald-100 text-emerald-800",
  YELLOW: "bg-amber-100 text-amber-900",
  RED: "bg-rose-100 text-rose-800",
  BLACK: "bg-slate-900 text-white",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  if (!severity) return null;
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium uppercase tracking-wide ${CLASS[severity]}`}
    >
      {severity}
    </span>
  );
}
