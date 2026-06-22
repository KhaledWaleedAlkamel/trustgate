/**
 * UI string dictionary (English).
 *
 * Foundation for bilingual support: chrome strings live here instead of being
 * scattered inline, so the Arabic UI is a parallel map (AR below) selected by a
 * locale switch — no page edits. Arabic input retrieval (translation bridge) and
 * Arabic citations (textAr) are wired separately from this chrome dictionary.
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
// component source (the string-content tests keep passing). This map is UI chrome
// only; Arabic input retrieval and Arabic citations are handled elsewhere
// (lib/sources/translatingEmbedder, lib/sources/localizedUnit).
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
  "nav.openMenu": "فتح قائمة التنقّل",
  "nav.closeMenu": "إغلاق قائمة التنقّل",
  "brand.advisory": "استشاري · بانتظار مراجعة بشرية",
  // Header
  "header.tagline": "مراجعة ما قبل النشر والالتزام",
  "header.signOut": "تسجيل الخروج",
  "lang.switchToArabic": "العربية",
  "lang.switchToEnglish": "English",
  // Review page
  "review.title": "المراجعة",
  "review.subtitle": "الصق إعلانًا أو بيانًا للتحقق منه مقابل المصادر المعتمدة.",
  "review.badge": "على الجهاز · استشارة الذكاء الاصطناعي",
  "review.button": "مراجعة",
  "review.placeholder": "الصق النص المراد فحصه…",
  "review.samples": "أو جرّب نموذجًا — مرّر واختر واحدًا:",
  "review.tryThis": "جرّب هذا ←",
  "review.langNote": "يُدعم الإدخال بالعربية والإنجليزية.",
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

  // ── Landing / intro page ──
  "landing.nav.workflow": "سير العمل",
  "landing.nav.coverage": "التغطية",
  "landing.nav.boundary": "الحدود",
  "landing.nav.pilots": "التجارب",
  "landing.nav.commandCenter": "مركز قيادة الامتثال",
  "landing.nav.openDashboard": "فتح لوحة المعلومات",
  "landing.nav.startReview": "ابدأ المراجعة",
  "landing.hero.badge1": "استشاري · بانتظار مراجعة بشرية",
  "landing.hero.badge2": "دعم المراجعة · قرار بشري مطلوب",
  "landing.hero.h1": "مراجعة مستندة إلى المصادر قبل نشر المحتوى المحفوف بالمخاطر.",
  "landing.hero.p":
    "يكتشف Trust Gate الصياغة المحفوفة بالمخاطر، وينشئ نتائج استشارية، ويربطها بوحدات مصدر معتمدة. وهو مصمَّم لإبقاء القرار النهائي بيد مراجع بشري — القرار الداخلي النهائي.",
  "landing.hero.quote": "«راجع الصياغة المحفوفة بالمخاطر قبل أن تصبح التزامًا.»",
  "landing.hero.reviewQueue": "قائمة المراجعة",
  "landing.hero.sourceLibrary": "مكتبة المصادر",
  "landing.metric.modes": "أوضاع المراجعة",
  "landing.metric.docs": "مستندات المصدر",
  "landing.metric.docsVal": "5 مباشرة",
  "landing.metric.pilots": "سيناريوهات تجريبية",
  "landing.metric.pilotsVal": "4 مُختبرة",
  "landing.metric.decision": "القرار النهائي",
  "landing.metric.decisionVal": "بشري",
  "landing.cockpit.title": "مراجعة · مسودة عرض",
  "landing.cockpit.pendingHuman": "بانتظار البشر",
  "landing.cockpit.filter": "تصفية النتائج · الفئة، الخطورة، الحالة",
  "landing.cockpit.advisoryFindings": "النتائج الاستشارية",
  "landing.cockpit.sevRed": "أحمر",
  "landing.cockpit.sevYellow": "أصفر",
  "landing.cockpit.catCommercial": "التزام تجاري",
  "landing.cockpit.catPrivacy": "الخصوصية / السرية",
  "landing.cockpit.finding1": "دعم مجاني مفتوح ضمنيًا.",
  "landing.cockpit.finding1policy": "سياسة العرض الداخلية",
  "landing.cockpit.finding1src": "القسم 3 — دعم غير محدد",
  "landing.cockpit.finding2": "الإفصاح عن البيانات الشخصية غير محدود.",
  "landing.cockpit.finding2policy": "نظام حماية البيانات الشخصية",
  "landing.cockpit.finding2src": "المادة 15 — الإفصاح",
  "landing.cockpit.auditTrail": "سجل التدقيق",
  "landing.cockpit.audit1": "تم تقديم المراجعة",
  "landing.cockpit.audit2": "تم إنشاء النتائج · استشاريتان",
  "landing.cockpit.audit3": "بانتظار المراجع",
  "landing.cockpit.finalDecision": "القرار الداخلي النهائي",
  "landing.cockpit.pendingReviewer": "· بانتظار المراجع",
  "landing.cockpit.citationTransparency": "شفافية الاستشهاد",
  "landing.workflow.kicker": "سير العمل",
  "landing.workflow.h2": "أرسل النص ← نتائج استشارية ← وحدات المصدر ← القرار الداخلي النهائي.",
  "landing.workflow.step": "خطوة",
  "landing.workflow.s1": "إرسال النص",
  "landing.workflow.s1sub": "أرسل المحتوى للمراجعة",
  "landing.workflow.s2": "النتائج الاستشارية",
  "landing.workflow.s2sub": "يكتشف Trust Gate إشارات الخطر",
  "landing.workflow.s3": "وحدات المصدر",
  "landing.workflow.s3sub": "ترتبط النتائج بوحدات مصدر معتمدة",
  "landing.workflow.s4": "فحوصات المراجع",
  "landing.workflow.s4sub": "يفحص المراجع النتائج والمصادر",
  "landing.workflow.s5": "القرار النهائي",
  "landing.workflow.s5sub": "يسجّل المراجع قرارًا داخليًا",
  "landing.coverage.kicker": "التغطية",
  "landing.coverage.h2": "ترتبط النتائج بوحدات مصدر معتمدة.",
  "landing.coverage.p":
    "مستندات المصدر المعتمدة المتاحة حاليًا للاسترجاع. تتحكم موافقة المصدر في أهلية الاسترجاع والاستشهاد فقط — وليست موافقة على المحتوى.",
  "landing.coverage.retrievalOnly": "للاسترجاع فقط",
  "landing.coverage.statusActive": "نشط · انتقائي",
  "landing.coverage.unitsSuffix": "وحدة مصدر",
  "landing.coverage.livePrefix": "وحدات مصدر قابلة للاسترجاع عبر",
  "landing.coverage.liveSuffix": "مستند مباشر · مقروءة من سجل المصادر",
  "landing.boundary.kicker": "حدود الثقة",
  "landing.boundary.h2": "مصمَّم للمراجعة الاستشارية، وليس محرك قرارات.",
  "landing.boundary.p":
    "لا يقدّم Trust Gate استشارة قانونية. لا ينشر أو يرسل أو يودع أو يصرّح بالاستخدام الخارجي. ولا يدع الذكاء الاصطناعي أو القواعد تتخذ القرار النهائي.",
  "landing.boundary.b1t": "دعم المراجعة فقط",
  "landing.boundary.b1b": "نتائج استشارية. لا نشر أو إرسال أو إيداع أو تصريح بالاستخدام الخارجي.",
  "landing.boundary.b2t": "قرار بشري مطلوب",
  "landing.boundary.b2b": "تبقى كل مراجعة بانتظار القرار الداخلي النهائي لمراجع بشري.",
  "landing.boundary.b3t": "ليست استشارة قانونية",
  "landing.boundary.b3b":
    "لا يقدّم Trust Gate استشارة قانونية ولا يدع الذكاء الاصطناعي أو القواعد تتخذ القرار النهائي.",
  "landing.boundary.b4t": "ليست موافقة امتثال",
  "landing.boundary.b4b": "تتحكم موافقة المصدر في أهلية الاسترجاع والاستشهاد فقط.",
  "landing.pilots.kicker": "السيناريوهات التجريبية",
  "landing.pilots.h2": "مُختبر مقابل سيناريوهات مراجعة منسقة.",
  "landing.pilots.p":
    "تُشغّل مجموعة اختبارات سيناريوهات مراجعة تمثيلية لإبقاء السلوك الاستشاري متسقًا.",
  "landing.pilots.p1": "تحديد الغرض في PDPL",
  "landing.pilots.p2": "الإخطار بالخرق في PDPL",
  "landing.pilots.p3": "إدارة الحوادث في NCA",
  "landing.pilots.p4": "التزام تجاري مفتوح",
  "landing.pilots.tagPrivacy": "الخصوصية",
  "landing.pilots.tagCyber": "الأمن السيبراني",
  "landing.pilots.tagCommercial": "تجاري",
  "landing.cta.kicker": "جاهز عندما تكون مستعدًا",
  "landing.cta.h2": "جرّب مراجعة.",
  "landing.cta.p":
    "أرسل مسودة. شاهد النتائج الاستشارية مرتبطة بوحدات مصدر معتمدة. يبقى القرار الداخلي النهائي بيد مراجع بشري.",
  "landing.footer.dashboard": "لوحة المعلومات",
  "landing.footer.queue": "القائمة",
  "landing.footer.sources": "المصادر",
};

export function t(locale: Locale, key: string, en: string): string {
  return locale === "ar" ? (AR[key] ?? en) : en;
}
