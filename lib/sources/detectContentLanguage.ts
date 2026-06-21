// Content-language detection for the retrieval bridge.
//
// The on-device embedder (bge-small-en) is English-only, so an Arabic ad must be
// translated to English before it can be matched. This is the single signal that
// decides whether to translate (retrieval) and — later — which language to show
// citations in (display). It is pure, deterministic, and runs locally: no model,
// no network, instantly unit-testable.
//
// Method: dominant Unicode script. Count Arabic-script letters vs Latin letters
// (ignoring digits, punctuation, whitespace, symbols) and pick the majority.
// This correctly catches a real Arabic ad that carries English brand names,
// numbers, or a URL, while a mostly-English ad with a stray Arabic word stays
// English. The asymmetry matters: misreading Arabic as English feeds raw Arabic
// to the English model (broken retrieval), so the tie/threshold leans toward
// detecting Arabic.

export type ContentLanguage = "ar" | "en";

// Arabic script blocks: Arabic, Arabic Supplement, Arabic Extended-A, and the
// Presentation Forms A/B. Covers Arabic plus Persian/Urdu letters — all of which
// should route through the translate path, not the English embedder.
function isArabicLetter(cp: number): boolean {
  return (
    (cp >= 0x0600 && cp <= 0x06ff) ||
    (cp >= 0x0750 && cp <= 0x077f) ||
    (cp >= 0x08a0 && cp <= 0x08ff) ||
    (cp >= 0xfb50 && cp <= 0xfdff) ||
    (cp >= 0xfe70 && cp <= 0xfeff)
  );
}

function isLatinLetter(cp: number): boolean {
  return (
    (cp >= 0x41 && cp <= 0x5a) || // A–Z
    (cp >= 0x61 && cp <= 0x7a) // a–z
  );
}

// Share of Arabic letters at or above which the text is treated as Arabic. 0.5 =
// dominant script. Lower it to bias even harder toward the translate path.
const ARABIC_THRESHOLD = 0.5;

export function detectContentLanguage(text: string): ContentLanguage {
  let arabic = 0;
  let latin = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (isArabicLetter(cp)) arabic++;
    else if (isLatinLetter(cp)) latin++;
  }
  const letters = arabic + latin;
  if (letters === 0) return "en"; // no alphabetic signal → corpus default
  return arabic / letters >= ARABIC_THRESHOLD ? "ar" : "en";
}
