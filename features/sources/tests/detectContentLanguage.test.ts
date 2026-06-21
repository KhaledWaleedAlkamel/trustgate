import { describe, it, expect } from "vitest";
import { detectContentLanguage } from "@/lib/sources/detectContentLanguage";

describe("detectContentLanguage", () => {
  it("classifies pure English as 'en'", () => {
    expect(
      detectContentLanguage("We will automatically enroll every customer and sell your data."),
    ).toBe("en");
  });

  it("classifies pure Arabic as 'ar'", () => {
    expect(
      detectContentLanguage("سنقوم بتسجيل كل عميل تلقائيًا وبيع بياناتك الشخصية لشركائنا."),
    ).toBe("ar");
  });

  it("treats a mostly-Arabic ad with an English brand name as 'ar'", () => {
    // Real ads mix in Latin brand names, product names, numbers, URLs — the
    // dominant script still decides. Misreading this as English would feed raw
    // Arabic to the English embedder (broken retrieval), so we bias to 'ar'.
    expect(detectContentLanguage("احصل على هاتف iPhone 15 من متجرنا بخصم 50% اليوم")).toBe("ar");
  });

  it("treats mostly-English text with one Arabic word as 'en'", () => {
    expect(detectContentLanguage("Visit our store اليوم for great deals")).toBe("en");
  });

  it("defaults to 'en' for text with no letters (digits, URLs, empty)", () => {
    expect(detectContentLanguage("")).toBe("en");
    expect(detectContentLanguage("   ")).toBe("en");
    expect(detectContentLanguage("12345 https://example.com/path?x=1")).toBe("en");
  });

  it("ignores digits and punctuation when weighing scripts", () => {
    // "نعم!!! 100%" — the only letters are Arabic, so it is 'ar' despite digits.
    expect(detectContentLanguage("نعم!!! 100%")).toBe("ar");
  });
});
