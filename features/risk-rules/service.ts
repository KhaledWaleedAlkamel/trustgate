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

const SEVERITY_RANK: Record<RiskSeverity, number> = {
  GREEN: 0,
  YELLOW: 1,
  RED: 2,
  BLACK: 3,
};

// Smallest safe dedupe: collapse hits that share the same matched span at the
// same position, category, and finding title. Two overlapping rules can match
// the same phrase and emit identical findings; we keep the highest-severity
// one in that case. Different positions (a phrase repeated later in the
// text), different titles, or different categories all remain separate
// findings.
function dedupeHits(hits: RuleHit[]): RuleHit[] {
  const byKey = new Map<string, RuleHit>();
  for (const h of hits) {
    const key = `${h.startIndex}|${h.endIndex}|${h.matchedText.toLowerCase()}|${h.category}|${h.title}`;
    const existing = byKey.get(key);
    if (!existing || SEVERITY_RANK[h.severity] > SEVERITY_RANK[existing.severity]) {
      byKey.set(key, h);
    }
  }
  return suppressOverlappingGenericPrivacyFindings(
    suppressOverlappingGenericComplianceFindings(
      dedupeNcaCybersecurityComplianceFindings(
        dedupePartnerDisclosureFindings(Array.from(byKey.values())),
      ),
    ),
  );
}

function spansOverlap(a: RuleHit, b: RuleHit): boolean {
  return a.startIndex < b.endIndex && b.startIndex < a.endIndex;
}

function suppressOverlappingGenericPrivacyFindings(hits: RuleHit[]): RuleHit[] {
  const specificPrivacyHits = hits.filter(
    (h) =>
      h.category === "PRIVACY_CONFIDENTIALITY" &&
      h.ruleId === "PC.PARTNER_DATA_DISCLOSURE",
  );
  if (specificPrivacyHits.length === 0) return hits;

  return hits.filter((h) => {
    if (h.ruleId !== "PC.PERSONAL_DATA") return true;
    return !specificPrivacyHits.some((specific) => spansOverlap(h, specific));
  });
}

function disclosureSpecificityScore(hit: RuleHit): number {
  const text = hit.matchedText.toLowerCase();
  let score = hit.matchedText.length;
  if (/\b(customer\s+)?personal\s+data\b/.test(text)) score += 1000;
  if (/\b(share|disclose|provide)\b/.test(text)) score += 100;
  if (/\b(selected\s+partners?|partners?|third[-\s]?part(?:y|ies)|vendors?)\b/.test(text)) {
    score += 50;
  }
  return score;
}

function dedupePartnerDisclosureFindings(hits: RuleHit[]): RuleHit[] {
  const disclosureHits = hits.filter((h) => h.ruleId === "PC.PARTNER_DATA_DISCLOSURE");
  if (disclosureHits.length <= 1) return hits;

  let best = disclosureHits[0];
  for (const h of disclosureHits.slice(1)) {
    const hScore = disclosureSpecificityScore(h);
    const bestScore = disclosureSpecificityScore(best);
    if (hScore > bestScore || (hScore === bestScore && h.startIndex < best.startIndex)) {
      best = h;
    }
  }

  return hits.filter((h) => h.ruleId !== "PC.PARTNER_DATA_DISCLOSURE" || h === best);
}

function complianceSpecificityScore(hit: RuleHit): number {
  const text = hit.matchedText.toLowerCase();
  let score = hit.matchedText.length;
  if (/\b(nca|essential cybersecurity controls?|ecc)\b/.test(text)) score += 1000;
  if (/\b(saudi cybersecurity requirements?|cybersecurity controls?)\b/.test(text)) {
    score += 500;
  }
  if (/\b(fully compliant|meets? all|nca[-\s]?compliant)\b/.test(text)) {
    score += 100;
  }
  return score;
}

function dedupeNcaCybersecurityComplianceFindings(hits: RuleHit[]): RuleHit[] {
  const ncaHits = hits.filter(
    (h) => h.ruleId === "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM",
  );
  if (ncaHits.length <= 1) return hits;

  let best = ncaHits[0];
  for (const h of ncaHits.slice(1)) {
    const hScore = complianceSpecificityScore(h);
    const bestScore = complianceSpecificityScore(best);
    if (hScore > bestScore || (hScore === bestScore && h.startIndex < best.startIndex)) {
      best = h;
    }
  }

  return hits.filter(
    (h) => h.ruleId !== "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM" || h === best,
  );
}

function suppressOverlappingGenericComplianceFindings(hits: RuleHit[]): RuleHit[] {
  const ncaComplianceHits = hits.filter(
    (h) => h.ruleId === "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM",
  );
  if (ncaComplianceHits.length === 0) return hits;

  return hits.filter((h) => {
    if (
      h.ruleId !== "MC.100_PERCENT_COMPLIANT" &&
      h.ruleId !== "MC.FULLY_COMPLIANT" &&
      h.ruleId !== "MC.GUARANTEED_COMPLIANCE"
    ) {
      return true;
    }
    return !ncaComplianceHits.some((specific) => spansOverlap(h, specific));
  });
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
    return dedupeHits(hits);
  },
};
