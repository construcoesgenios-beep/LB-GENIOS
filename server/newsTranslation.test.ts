import { describe, expect, it } from "vitest";
import { containsEnglishMarkers, isUsableTranslation, removePublisherMentions, splitTranslationSegments } from "./newsTranslation";

describe("news translation helpers", () => {
  it("splits long text into segments below the MyMemory byte limit", () => {
    const text = `A construção e a engenharia civil são importantes. ${"infraestrutura ".repeat(80)}`;
    const segments = splitTranslationSegments(text, 100);

    expect(segments.length).toBeGreaterThan(1);
    expect(segments.every((segment) => new TextEncoder().encode(segment).length <= 100)).toBe(true);
  });

  it("splits a single oversized token without cutting UTF-8 code points", () => {
    const segments = splitTranslationSegments("á".repeat(260), 100);

    expect(segments.length).toBeGreaterThan(1);
    expect(segments.every((segment) => new TextEncoder().encode(segment).length <= 100)).toBe(true);
    expect(segments.join("")).toBe("á".repeat(260));
  });

  it("keeps decimal figures together when splitting sentences", () => {
    expect(splitTranslationSegments("Output rose by 0.1%. A second sentence follows.")).toEqual([
      "Output rose by 0.1%.",
      "A second sentence follows.",
    ]);
  });

  it("rejects clearly English text and translations identical to the original", () => {
    const untranslated = "Construction output increased according to the latest figures.";

    expect(containsEnglishMarkers(untranslated)).toBe(true);
    expect(isUsableTranslation(untranslated, untranslated)).toBe(false);
    expect(isUsableTranslation(untranslated, "A produção na construção aumentou segundo os dados mais recentes.")).toBe(true);
    expect(isUsableTranslation(untranslated, "Construction output increased according to the figures.")).toBe(false);
    expect(isUsableTranslation(untranslated, null)).toBe(false);
  });

  it("removes publisher names and attached institutional wording without leaving a dangling preposition", () => {
    const sanitized = removePublisherMentions("De acordo com as primeiras estimativas do Eurostat, o serviço de estatística da União Europeia.");

    expect(sanitized).toBe("De acordo com as primeiras estimativas.");
    expect(sanitized).not.toMatch(/Eurostat|Comissão Europeia|BBC|CNN|Euronews/i);
  });
});
