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
    suppressOverlappingSafeguardsForBreachFindings(
      suppressOverlappingGenericComplianceFindings(
        dedupeNcaCybersecurityComplianceFindings(
          dedupePersonalDataSafeguardsFindings(
            dedupePartnerDisclosureFindings(Array.from(byKey.values())),
          ),
        ),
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
      (h.ruleId === "PC.PARTNER_DATA_DISCLOSURE" ||
        h.ruleId === "PC.PERSONAL_DATA_SAFEGUARDS" ||
        h.ruleId === "PC.PERSONAL_DATA_PURPOSE_CHANGE" ||
        h.ruleId === "PC.PERSONAL_DATA_COLLECTION_SOURCE" ||
        h.ruleId === "PC.PERSONAL_DATA_COLLECTION_NOTICE" ||
        h.ruleId === "PC.PERSONAL_DATA_COLLECTION_NOTICE_SENSITIVE" ||
        h.ruleId === "PC.PERSONAL_DATA_BREACH_NOTIFICATION_RED" ||
        h.ruleId === "PC.PERSONAL_DATA_BREACH_NOTIFICATION_YELLOW"),
  );
  if (specificPrivacyHits.length === 0) return hits;

  return hits.filter((h) => {
    if (h.ruleId !== "PC.PERSONAL_DATA") return true;
    return !specificPrivacyHits.some((specific) => spansOverlap(h, specific));
  });
}

function suppressOverlappingSafeguardsForBreachFindings(hits: RuleHit[]): RuleHit[] {
  const breachHits = hits.filter(
    (h) =>
      h.ruleId === "PC.PERSONAL_DATA_BREACH_NOTIFICATION_RED" ||
      h.ruleId === "PC.PERSONAL_DATA_BREACH_NOTIFICATION_YELLOW",
  );
  if (breachHits.length === 0) return hits;

  return hits.filter((h) => {
    if (h.ruleId !== "PC.PERSONAL_DATA_SAFEGUARDS") return true;
    return !breachHits.some((breach) => spansOverlap(h, breach));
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

function safeguardsSpecificityScore(hit: RuleHit): number {
  const text = hit.matchedText.toLowerCase();
  let score = hit.matchedText.length;
  if (/\b(customer\s+)?personal\s+data\b/.test(text)) score += 1000;
  if (/\b(organizational|administrative|technical|safeguards?)\b/.test(text)) {
    score += 200;
  }
  if (/\b(storage|processing|transfer)\b/.test(text)) score += 100;
  return score;
}

function dedupePersonalDataSafeguardsFindings(hits: RuleHit[]): RuleHit[] {
  const safeguardHits = hits.filter((h) => h.ruleId === "PC.PERSONAL_DATA_SAFEGUARDS");
  if (safeguardHits.length <= 1) return hits;

  const deduped: RuleHit[] = [];
  for (const h of [...safeguardHits].sort((a, b) => a.startIndex - b.startIndex)) {
    const overlappingIndex = deduped.findIndex((existing) =>
      spansOverlap(existing, h),
    );
    if (overlappingIndex === -1) {
      deduped.push(h);
      continue;
    }
    const existing = deduped[overlappingIndex];
    const hScore = safeguardsSpecificityScore(h);
    const existingScore = safeguardsSpecificityScore(existing);
    if (
      hScore > existingScore ||
      (hScore === existingScore && h.startIndex < existing.startIndex)
    ) {
      deduped[overlappingIndex] = h;
    }
  }

  const keep = new Set(deduped);
  return hits.filter((h) => {
    if (h.ruleId !== "PC.PERSONAL_DATA_SAFEGUARDS") return true;
    return keep.has(h);
  });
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

  const deduped: RuleHit[] = [];
  for (const h of [...ncaHits].sort((a, b) => a.startIndex - b.startIndex)) {
    const overlappingIndex = deduped.findIndex((existing) =>
      spansOverlap(existing, h),
    );
    if (overlappingIndex === -1) {
      deduped.push(h);
      continue;
    }
    const existing = deduped[overlappingIndex];
    const hScore = complianceSpecificityScore(h);
    const existingScore = complianceSpecificityScore(existing);
    if (
      hScore > existingScore ||
      (hScore === existingScore && h.startIndex < existing.startIndex)
    ) {
      deduped[overlappingIndex] = h;
    }
  }

  const keep = new Set(deduped);
  return hits.filter((h) => {
    if (h.ruleId !== "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM") return true;
    return keep.has(h);
  });
}

function sentenceStart(text: string, index: number): number {
  const before = text.slice(0, index);
  const boundary = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf("\n"),
  );
  return boundary === -1 ? 0 : boundary + 1;
}

function sentenceEnd(text: string, index: number): number {
  const after = text.slice(index);
  const matches = [".", "!", "?", "\n"]
    .map((token) => after.indexOf(token))
    .filter((pos) => pos >= 0);
  if (matches.length === 0) return text.length;
  return index + Math.min(...matches) + 1;
}

function hasConcreteNcaContext(text: string): boolean {
  return /\b(least privilege|privileged access|multi[-\s]?factor authentication|remote access|periodic access reviews?|third[-\s]?party|vendors?|vendor contracts?|non[-\s]?disclosure|incident communication|secure removal|data protection|access requirements?)\b/i.test(
    text,
  );
}

function ncaContextKind(text: string): "access" | "vendor" | "data" | "generic" {
  if (/\b(third[-\s]?party|vendors?|vendor contracts?|non[-\s]?disclosure|incident communication|secure removal|end of service)\b/i.test(text)) {
    return "vendor";
  }
  if (/\b(least privilege|privileged access|multi[-\s]?factor authentication|remote access|periodic access reviews?|access requirements?|access management)\b/i.test(text)) {
    return "access";
  }
  if (/\b(data protection|information protection|customer information|customer data|security requirements)\b/i.test(text)) {
    return "data";
  }
  return "generic";
}

function expandNcaCybersecurityComplianceMatch(
  text: string,
  match: RegExpExecArray,
): { matchedText: string; startIndex: number; endIndex: number } {
  const rawStart = match.index;
  const rawEnd = match.index + match[0].length;
  let startIndex = sentenceStart(text, rawStart);
  let endIndex = sentenceEnd(text, rawEnd);

  const nextEnd = sentenceEnd(text, endIndex + 1);
  const currentSentence = text.slice(startIndex, endIndex);
  const nextSentence = text.slice(endIndex, nextEnd);
  const currentKind = ncaContextKind(currentSentence);
  const nextKind = ncaContextKind(nextSentence);
  if (
    hasConcreteNcaContext(nextSentence) &&
    (currentKind === "generic" || currentKind === nextKind)
  ) {
    endIndex = nextEnd;
  }

  const expanded = text.slice(startIndex, endIndex).trim();
  const leadingWhitespace = text.slice(startIndex, endIndex).search(/\S/);
  if (leadingWhitespace > 0) startIndex += leadingWhitespace;
  return {
    matchedText: expanded.length > 360 ? expanded.slice(0, 360).trimEnd() : expanded,
    startIndex,
    endIndex: expanded.length > 360 ? startIndex + 360 : endIndex,
  };
}

function expandSentenceMatch(
  text: string,
  match: RegExpExecArray,
): { matchedText: string; startIndex: number; endIndex: number } {
  let startIndex = sentenceStart(text, match.index);
  let endIndex = sentenceEnd(text, match.index + match[0].length);
  const expanded = text.slice(startIndex, endIndex).trim();
  const leadingWhitespace = text.slice(startIndex, endIndex).search(/\S/);
  if (leadingWhitespace > 0) startIndex += leadingWhitespace;
  return {
    matchedText: expanded.length > 360 ? expanded.slice(0, 360).trimEnd() : expanded,
    startIndex,
    endIndex: expanded.length > 360 ? startIndex + 360 : endIndex,
  };
}

function buildRuleHit(rule: (typeof RULES)[number], text: string, m: RegExpExecArray): RuleHit {
  let match: { matchedText: string; startIndex: number; endIndex: number };
  if (rule.id === "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM") {
    match = expandNcaCybersecurityComplianceMatch(text, m);
  } else if (
    rule.id === "RC.NCA_INCIDENT_THREAT_MANAGEMENT_RED" ||
    rule.id === "RC.NCA_INCIDENT_THREAT_MANAGEMENT_YELLOW"
  ) {
    match = expandSentenceMatch(text, m);
  } else if (
    rule.id === "PC.PERSONAL_DATA_SAFEGUARDS" ||
    rule.id === "PC.PERSONAL_DATA_PURPOSE_CHANGE" ||
    rule.id === "PC.PERSONAL_DATA_COLLECTION_SOURCE" ||
    rule.id === "PC.PERSONAL_DATA_COLLECTION_NOTICE" ||
    rule.id === "PC.PERSONAL_DATA_COLLECTION_NOTICE_SENSITIVE" ||
    rule.id === "PC.PERSONAL_DATA_BREACH_NOTIFICATION_RED" ||
    rule.id === "PC.PERSONAL_DATA_BREACH_NOTIFICATION_YELLOW"
  ) {
    match = expandSentenceMatch(text, m);
  } else {
    match = {
      matchedText: m[0],
      startIndex: m.index,
      endIndex: m.index + m[0].length,
    };
  }
  return {
    ruleId: rule.id,
    category: rule.category,
    severity: rule.severity,
    title: rule.title,
    explanation: rule.explanation,
    matchedText: match.matchedText,
    startIndex: match.startIndex,
    endIndex: match.endIndex,
    escalationRequired: shouldEscalate(rule.severity),
  };
}

function suppressOverlappingGenericComplianceFindings(hits: RuleHit[]): RuleHit[] {
  const incidentThreatHits = hits.filter(
    (h) =>
      h.ruleId === "RC.NCA_INCIDENT_THREAT_MANAGEMENT_RED" ||
      h.ruleId === "RC.NCA_INCIDENT_THREAT_MANAGEMENT_YELLOW",
  );
  const ncaComplianceHits = hits.filter(
    (h) => h.ruleId === "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM",
  );
  const specificComplianceHits = [...ncaComplianceHits, ...incidentThreatHits];
  if (specificComplianceHits.length === 0) return hits;

  return hits.filter((h) => {
    if (h.ruleId === "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM") {
      return !incidentThreatHits.some((specific) => spansOverlap(h, specific));
    }
    if (
      h.ruleId !== "MC.100_PERCENT_COMPLIANT" &&
      h.ruleId !== "MC.FULLY_COMPLIANT" &&
      h.ruleId !== "MC.GUARANTEED_COMPLIANCE"
    ) {
      return true;
    }
    return !specificComplianceHits.some((specific) => spansOverlap(h, specific));
  });
}

export const riskRulesService: RiskAnalyzer = {
  analyze({ text }) {
    const hits: RuleHit[] = [];
    for (const rule of RULES) {
      for (const m of matchAll(text, rule.pattern)) {
        hits.push(buildRuleHit(rule, text, m));
      }
    }
    return dedupeHits(hits);
  },
};
