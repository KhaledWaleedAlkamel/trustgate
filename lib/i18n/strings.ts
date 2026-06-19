/**
 * UI string dictionary (English).
 *
 * Foundation for bilingual support: chrome strings live here instead of being
 * scattered inline, so adding an Arabic locale later is a new file + a locale
 * switch — no page edits. Arabic is currently INPUT-ONLY (users paste Arabic
 * content; the UI chrome stays English), so there is no `ar` map yet.
 *
 * Pages adopt this incrementally; the home/demo page is the reference.
 */
export const strings = {
  demo: {
    title: "Source retrieval",
    badgeSemantic: "On-device retrieval · AI review",
    badgeLexical: "In-memory · TF-IDF",
    intro:
      "Paste an advertisement or announcement. Retrieval finds the relevant articles (hover an article number for the verbatim text); the AI review step then decides which are an actual concern — citing only retrieved articles.",
    introArticle: "article number",
    modeSemantic: "Semantic (BGE)",
    modeLexical: "Lexical (TF-IDF)",
    inputLabel: "Advertisement / announcement text",
    inputPlaceholder: "Paste the wording to check…",
    submit: "Retrieve sources",
    tryLabel: "Try:",
    reviewedText: "Reviewed text",
    runReview: "Run AI review on these articles →",
    reviewUnavailable: "AI review unavailable",
    reviewStillWorks: "(Retrieval still works below.)",
    noViolationTitle: "No likely violation found",
    noViolationBody:
      "Nothing in this text rose above the relevance floor for the source set — it does not appear to touch a personal-data obligation.",
    reviewedAgainstNote:
      "Articles this text is reviewed against — not confirmed violations. The AI review above decides which are an actual concern.",
    groupPrimary: "Relevant articles to review",
    groupContext: "Required context",
    groupRelated: "Related",
    advisoryHeading: "AI advisory review · pending human decision",
    questionsHeading: "Questions for the reviewer",
    saferWording: "Safer wording",
    definitions: "Definitions",
    verbatim: "verbatim text",
    escalate: "Escalate",
    relevance: "relevance",
  },
  roles: {
    PRIMARY: "Primary",
    CONTEXT: "Required context",
    RELATED: "Related",
  },
} as const;

export type Strings = typeof strings;
