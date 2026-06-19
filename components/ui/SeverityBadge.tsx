type Severity = "GREEN" | "YELLOW" | "RED" | "BLACK" | null;

const CLASS: Record<NonNullable<Severity>, string> = {
  GREEN: "tg-sev-green",
  YELLOW: "tg-sev-yellow",
  RED: "tg-sev-red",
  BLACK: "border border-white/15 bg-slate-900 text-white",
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
