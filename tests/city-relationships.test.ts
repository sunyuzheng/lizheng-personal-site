import { describe, expect, it } from "vitest";
import type { Community } from "../client/community-app/data";
import {
  busyPairs,
  lampLevel,
  lineLevel,
  levelOf,
  tally,
  sampledFirst,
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
  degree: [1, 5, 1, 1, 1, 1],
  pairFirst: [9, 10, 4, 11, 9],
  pairLast: [11, 10, 4, 11, 11],
  tie: [3, 3, 2, 1, 3],
} as unknown as Community;
describe("One scale for the whole city", () => {
  it("measures breadth independently from frequency", () => {
    expect([0, 1, 2, 3, 7, 8, 19, 20, 49, 50, 5000].map(lampLevel)).toEqual([
      0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
  });
  it("requires a regular mutual tie, four comments and a two-month gap", () => {
    expect(lineLevel(3, 4, 0, 2)).toBe(4);
    expect(lineLevel(3, 3, 0, 9)).toBe(3);
    expect(lineLevel(3, 120, 3, 4)).toBe(3);
    expect(lineLevel(2, 15, 1, 8)).toBe(2);
  });
  it("counts both orientations, including staff, each once. Allows zero or multiple gold edges", () => {
    expect(tally(c, 1)).toEqual([5, 1, 1, 1, 2]);
    expect(tally(c, 2)).toEqual([1, 0, 0, 1, 0]);
    expect(levelOf(c, 0)).toBe(4);
    expect(tally(c, 0)).toEqual([1, 0, 0, 0, 1]);
  });
  it("preserves the mix when a member has more gold contacts than fit", () => {
    const all = [4, 3, 2, 1].flatMap((level, i) =>
      Array.from({ length: [367, 215, 2076, 1516][i] }, (_, id) => ({
        id,
        level,
      }))
    );
    const sample = sampledFirst(all, 24);
    expect(new Set(sample).size).toBe(all.length);
    expect(
      [4, 3, 2, 1].map(
        level => sample.slice(0, 24).filter(x => x.level === level).length
      )
    ).toEqual([2, 1, 12, 9]);
  });
  it("uses recent conversations between non-team members for ambient paths", () => {
    expect(busyPairs(c)).toEqual([0, 1]);
  });
  it("keeps the focus accent distinct from every tie in both renderers", () => {
    expect(new Set([...TINT.slice(1), FOCUS]).size).toBe(5);
    for (const tie of [1, 2, 3, 4] as const) {
      const rgb = shaderColour(tie)
        .slice(5, -1)
        .split(",")
        .map(v => Math.round(Number(v) * 255));
      expect(rgb.join(", ")).toBe(TINT[tie]);
    }
  });
});
