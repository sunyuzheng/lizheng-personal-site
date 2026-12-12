import { describe, expect, it } from "vitest";
import type { Community } from "../client/community-app/data";
import {
  busyPairs,
  neighboursForPair,
  FOCUS,
  TINT,
  shaderColour,
} from "../client/community-app/relationships";

// 0 only knows 1. Of 1's four other contacts, 5 is staff and two
// neighbours are in nearly the same place. Both pair orientations occur.
const c = {
  months: 12,
  staff: new Set([5]),
  pairCount: 5,
  pairA: [0, 1, 3, 1, 5],
  pairB: [1, 2, 1, 4, 1],
  offsets: [0, 1, 6, 7, 8, 9, 10],
  adjacency: [0, 0, 1, 2, 3, 4, 1, 2, 3, 4],
  likes: [1, 1, 1, 2, 6],
  pairComments: [4, 5, 1, 0, 10],
  pairLast: [11, 10, 4, 11, 11],
  tie: [3, 3, 2, 1, 3],
} as unknown as Community;
const x = [10, 70, 30, 31, 95, 35];
describe("A pair and its contacts", () => {
  it("does not invent lines, repeat the main pair, or include staff", () => {
    const links = neighboursForPair(c, 0, x, 100, 8);
    expect(links).toHaveLength(3);
    expect(links.every(l => l.from === 1)).toBe(true);
    expect(links.map(l => l.to).sort()).toEqual([2, 3, 4]);
    for (const link of links) expect(link.tie).toBe(c.tie[link.pair]);
  });
  it("uses a spatial sample and keeps each member's own limit", () => {
    expect(neighboursForPair(c, 0, x, 100, 2).map(l => l.to)).toEqual([2, 4]);
    const additional = {
      ...c,
      adjacency: new Uint32Array([0, 0, 1, 2, 3, 4, 1, 2, 3, 4]),
    };
    expect(
      neighboursForPair(additional, 0, x, 100, 1).map(l => l.pair)
    ).toEqual([1]);
  });
  it("can leave the gold line alone when no other public ties exist", () => {
    expect(
      neighboursForPair({ ...c, staff: new Set([2, 3, 4, 5]) }, 0, x, 100, 8)
    ).toEqual([]);
  });
  it("uses recent conversations between non-team members for ambient paths", () => {
    expect(busyPairs(c)).toEqual([0, 1]);
  });
  it("keeps the focus accent distinct from every tie in both renderers", () => {
    expect(new Set([...TINT.slice(1), FOCUS]).size).toBe(4);
    for (const tie of [1, 2, 3] as const) {
      const rgb = shaderColour(tie)
        .slice(5, -1)
        .split(",")
        .map(v => Math.round(Number(v) * 255));
      expect(rgb.join(", ")).toBe(TINT[tie]);
    }
  });
});
