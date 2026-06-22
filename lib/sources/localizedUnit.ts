// Citation language selection.
//
// A source unit always has English title/text (the corpus is curated in English)
// and MAY carry a parallel Arabic title/text (textAr/titleAr) for the same
// article. The citation a reviewer sees follows the LANGUAGE OF THE AD under
// review — an Arabic ad cites the binding Arabic article text, an English ad
// cites English — independent of the UI chrome language.
//
// Falls back to English whenever the Arabic is missing, so a partially-backfilled
// corpus never shows a blank citation. Pure + deterministic.

import type { ContentLanguage } from "./detectContentLanguage";

export interface LocalizableUnit {
  title: string;
  text: string;
  titleAr?: string | null;
  textAr?: string | null;
}

export function unitText(unit: LocalizableUnit, lang: ContentLanguage): string {
  if (lang === "ar" && unit.textAr && unit.textAr.trim()) return unit.textAr;
  return unit.text;
}

export function unitTitle(unit: LocalizableUnit, lang: ContentLanguage): string {
  if (lang === "ar" && unit.titleAr && unit.titleAr.trim()) return unit.titleAr;
  return unit.title;
}
