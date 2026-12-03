import { describe, expect, it } from "vitest";
import { searchTitle } from "../scripts/deck-pages.ts";
import { DESCRIPTION_COLUMNS, TITLE_COLUMNS, columns, fitDescription, fitTitle } from "../scripts/search-text.ts";
import { DECK_LIBRARY, deckForLanguage, localized } from "../shared/deck-index.ts";

describe("titles and descriptions as a search result shows them", () => {
  it("counts a CJK character as two columns", () => {
    expect(columns("AI副业")).toBe(6);
    expect(columns("（LinkedIn）")).toBe(12);
  });

  it("takes the fullest title that fits, and the last one when none does", () => {
    expect(fitTitle(["a".repeat(71), "b".repeat(70), "c"])).toBe("b".repeat(70));
    expect(fitTitle(["a".repeat(80), undefined, "b".repeat(75)])).toBe("b".repeat(75));
  });

  it("keeps whole sentences only", () => {
    const zh = "第一句话。".repeat(40);
    const cut = fitDescription(zh);
    expect(columns(cut)).toBeLessThanOrEqual(DESCRIPTION_COLUMNS);
    expect(cut.endsWith("。")).toBe(true);
    expect(zh.startsWith(cut)).toBe(true);
    // A decimal point or an abbreviation is not the end of a sentence.
    const en = `It took 3.5 years, e.g. from 2020. ${"Then more happened here. ".repeat(20)}`;
    expect(fitDescription(en, 60)).toBe("It took 3.5 years, e.g. from 2020. Then more happened here.");
    // One long sentence stays whole rather than being cut inside.
    const one = `${"长".repeat(200)}。后面还有一句。`;
    expect(fitDescription(one)).toBe(`${"长".repeat(200)}。`);
    expect(fitDescription("短的不动。")).toBe("短的不动。");
  });

  it("every deck's title and description fit a result line", () => {
    for (const deck of DECK_LIBRARY) {
      const editions = [
        [deck.page, deck.language],
        [deck.alternateEdition?.page, deck.alternateEdition?.language],
      ] as const;
      for (const [page, lang] of editions) {
        if (!page || !lang) continue;
        const card = deckForLanguage(deck, lang);
        expect(columns(searchTitle({ card, lang })), `${page} title`).toBeLessThanOrEqual(TITLE_COLUMNS);
        expect(columns(fitDescription(localized(card.takeaway, lang))), `${page} description`).toBeLessThanOrEqual(320);
      }
    }
  });
});
