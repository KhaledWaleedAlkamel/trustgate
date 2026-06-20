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

// ── Bilingual chrome (Phase 1: UI language toggle) ──────────────────────
// Arabic UI translations keyed by a stable id. English is passed inline at each
// call site as the fallback via `t(locale, key, "English")`, so (a) untranslated
// keys gracefully render English, and (b) the English literals stay in the
// component source (the string-content tests keep passing). Only the UI chrome
// is translated; retrieval/AI content is unaffected (retrieval is English-only).
export type Locale = "en" | "ar";
export const LOCALE_COOKIE = "tg_locale";

export const AR: Record<string, string> = {
  // Sidebar
  "nav.workspace": "مساحة العمل",
  "nav.knowledge": "المعرفة",
  "nav.home": "الرئيسية",
  "nav.review": "المراجعة",
  "nav.dashboard": "لوحة المعلومات",
  "nav.queue": "قائمة الموافقات",
  "nav.sources": "وحدات المصدر",
  "nav.audit": "سجل التدقيق",
  "nav.newReview": "مراجعة جديدة",
  "brand.advisory": "استشاري · بانتظار مراجعة بشرية",
  // Header
  "header.tagline": "مراجعة ما قبل النشر والالتزام",
  "header.signOut": "تسجيل الخروج",
  "lang.switchToArabic": "العربية",
  "lang.switchToEnglish": "English",
  // Review page
  "review.title": "المراجعة",
  "review.subtitle":
    "الصق إعلانًا أو بيانًا للتحقق منه مقابل المصادر المعتمدة.",
  "review.badge": "على الجهاز · استشارة الذكاء الاصطناعي",
  "review.button": "مراجعة",
  "review.placeholder": "الصق النص المراد فحصه…",
  "review.samples": "أو جرّب نموذجًا — مرّر واختر واحدًا:",
  "review.tryThis": "جرّب هذا ←",
  "review.englishOnly":
    "ملاحظة: يطابق الاسترجاع النص الإنجليزي فقط في الوقت الحالي.",
  "review.reviewedEmpty": "لم يُعثر على مخاوف محتملة",
  "review.save.title": "حفظ كسجل مراجعة",
  "review.save.desc":
    "ينشئ سجلاً مرتبطًا — يظهر في قائمة الموافقات ولوحة المعلومات وسجل التدقيق لاتخاذ قرار بشري.",
  "review.save.titlePlaceholder": "العنوان (اختياري)…",
  "review.save.submit": "إرسال للمراجعة",
  "review.advisory": "استشارة الذكاء الاصطناعي",
  "review.pendingHuman": "· بانتظار قرار بشري",
  "review.outcome.none": "لا مخاوف محددة",
  "review.outcome.weigh": "نقاط للموازنة",
  "review.outcome.concerns": "مخاوف للمراجعة",
  "review.findings": "النتائج",
  "review.reviewerQuestions": "أسئلة للمراجع",
  "review.citedSources": "المصادر المستشهد بها",
  "coverage.relevant": "المواد ذات الصلة",
  "coverage.context": "السياق المطلوب",
  "coverage.related": "ذات صلة",
};

export function t(locale: Locale, key: string, en: string): string {
  return locale === "ar" ? (AR[key] ?? en) : en;
}
