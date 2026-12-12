import { describe, expect, it } from "vitest";
import type { Community } from "../client/community-app/data";
import type { SkylineLayout } from "../client/community-app/embed";
import { featuredPairs, pairPosition } from "../client/community-app/spotlight";

const city = {
  pairCount: 5,
  pairA: [1, 0, 2, 3, 0],
  pairB: [0, 2, 3, 1, 4],
  names: ["Anne", "Min", "Cathy", "Tao", "Alex"],
  linked: ["aaaa", "bbbb", "cccc", "dddd", "eeee"],
  staff: new Set([4]),
  joined: [1, 7, 8, 2, 7],
  pairFirst: [7, 8, 8, 9, 9],
  likes: [1, 6, 2, 3, 5],
  pairComments: [6, 2, 3, 3, 2],
  tie: [3, 2, 3, 2, 3],
} as unknown as Community;
const layout = {
  width: 100,
  ground: 100,
  winX: [14, 71, 80, 19, 72],
  winY: [81, 74, 84, 80, 76],
} as unknown as SkylineLayout;

describe("City's featured connections", () => {
  it("uses actual window order, distinct people and non-staff pairs", () => {
    const picks = featuredPairs(city, layout);
    expect(picks.map(p => [p.a, p.b, p.pair])).toEqual([
      [0, 1, 0],
      [3, 2, 2],
    ]);
  });
  it("does not invent a story when records are incomplete", () => {
    const incomplete = { ...city, linked: ["", "", "", "", "eeee"] };
    expect(featuredPairs(incomplete, layout)).toEqual([]);
  });
  it("skips a relationship dated before the second person's arrival", () => {
    const early = { ...city, pairFirst: new Uint8Array(5) };
    expect(featuredPairs(early, layout)).toEqual([]);
  });
});

describe("City connection placement", () => {
  const shortPhone = {
    w: 393,
    h: 640,
    ground: 468,
    x: 55,
    y: 427,
    r: 258,
    s: 370,
    tabsRight: 373,
    tabsBottom: 201,
    labelWidth: 175,
    labelHeight: 44,
  };

  it.each([186, 201, 222, 248])(
    "clears filters ending at %ipx after wrapping or a font change",
    tabsBottom => {
      const { rowTop, peak } = pairPosition({ ...shortPhone, tabsBottom });
      expect(rowTop).toBeGreaterThanOrEqual(tabsBottom + 12);
      expect(peak).toBeGreaterThanOrEqual(rowTop + shortPhone.labelHeight + 12);
    }
  );

  it("reserves room for a larger caption even when the windows are high", () => {
    const { rowTop, peak } = pairPosition({
      ...shortPhone,
      s: 305,
      labelHeight: 64,
    });
    expect(peak).toBeGreaterThanOrEqual(rowTop + 64 + 12);
  });

  it("moves the interaction to the right of the filters on a tablet", () => {
    const tablet = {
      ...shortPhone,
      w: 768,
      h: 700,
      ground: 560,
      tabsRight: 356,
      tabsBottom: 220,
      labelWidth: 222,
    };
    const { centre } = pairPosition(tablet);
    expect(centre - tablet.labelWidth / 2).toBeGreaterThanOrEqual(
      tablet.tabsRight + 20
    );
    expect(centre + tablet.labelWidth / 2).toBeLessThan(tablet.w);
  });
});
