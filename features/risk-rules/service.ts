// Pure deterministic analyzer. No DB, no network, no AI.

import { RULES } from "./rules";
import type { RiskAnalyzer, RuleHit, RiskSeverity } from "./types";

function shouldEscalate(severity: RiskSeverity): boolean {
  return severity === "RED" || severity === "BLACK";
}

function matchAll(text: string, pattern: RegExp): RegExpExecArray[] {
  const flags = pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g";
  const re = new RegExp(pattern.source, flags);
  const out: RegExpExecArray[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    out.push(m);
    if (m[0].length === 0) re.lastIndex += 1;
  }
  return out;
}

export const riskRulesService: RiskAnalyzer = {
  analyze({ text }) {
    const hits: RuleHit[] = [];
    for (const rule of RULES) {
      for (const m of matchAll(text, rule.pattern)) {
        hits.push({
          ruleId: rule.id,
          category: rule.category,
          severity: rule.severity,
          title: rule.title,
          explanation: rule.explanation,
          matchedText: m[0],
          startIndex: m.index,
          endIndex: m.index + m[0].length,
          escalationRequired: shouldEscalate(rule.severity),
        });
      }
    }
    return hits;
  },
};
