import { describe, it, expect } from "vitest";
import { unitText, unitTitle } from "@/lib/sources/localizedUnit";

const bilingual = {
  title: "Definitions",
  text: "For the purpose of implementing this Law…",
  titleAr: "التعريفات",
  textAr: "لغرض تطبيق هذا النظام…",
};

describe("localized unit citation text", () => {
  it("shows Arabic for an Arabic ad when textAr exists", () => {
    expect(unitText(bilingual, "ar")).toBe("لغرض تطبيق هذا النظام…");
    expect(unitTitle(bilingual, "ar")).toBe("التعريفات");
  });

  it("shows English for an English ad even when Arabic exists", () => {
    expect(unitText(bilingual, "en")).toBe(bilingual.text);
    expect(unitTitle(bilingual, "en")).toBe("Definitions");
  });

  it("falls back to English for an Arabic ad when Arabic is missing", () => {
    const enOnly = { title: "Scope", text: "The Law applies…" };
    expect(unitText(enOnly, "ar")).toBe("The Law applies…");
    expect(unitTitle(enOnly, "ar")).toBe("Scope");
  });

  it("treats empty/whitespace Arabic as missing (still falls back)", () => {
    const blankAr = { title: "X", text: "english", titleAr: "   ", textAr: "" };
    expect(unitText(blankAr, "ar")).toBe("english");
    expect(unitTitle(blankAr, "ar")).toBe("X");
  });
});
