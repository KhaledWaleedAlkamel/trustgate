// Server-side current-locale reader. Reads the locale cookie; guarded so this
// module stays importable in plain unit tests (no request scope → default "en").
import { LOCALE_COOKIE, type Locale } from "./strings";

export function getLocale(): Locale {
  try {
    // Lazy require so importing this module doesn't pull next/headers into tests.
    const { cookies } = require("next/headers") as typeof import("next/headers");
    return cookies().get(LOCALE_COOKIE)?.value === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

export function dirFor(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
