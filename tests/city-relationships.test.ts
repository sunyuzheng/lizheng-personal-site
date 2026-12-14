import { describe, expect, it } from "vitest";
import type { Community } from "../client/community-app/data";
import {
  busyPairs,
  lampLevel,
  strength,
  strengthOf,
  beam,
  SATURATION,
  levelOf,
  tally,
  sampledFirst,
  FOCUS,
  GOLD,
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
  it("keeps a visible floor, equal steps for each doubling and a fixed ceiling", () => {
    expect([1, 2, 4, 8, 16, 645].map(strength)).toEqual([
      0, 0.25, 0.5, 0.75, 1, 1,
    ]);
    expect(SATURATION).toBe(16);
    expect(strengthOf(c, 4)).toBe(1);
    expect(strengthOf(c, 0)).toBe(strength(5));
    const styles = Array.from({ length: 16 }, (_, i) => beam(strength(i + 1)));
    expect(styles[0].alpha).toBeGreaterThan(0.3);
    for (let i = 1; i < styles.length; i++) {
      expect(styles[i].width).toBeGreaterThan(styles[i - 1].width);
      expect(styles[i].alpha).toBeGreaterThan(styles[i - 1].alpha);
    }
    expect(styles.at(-1)?.rgb).toBe(GOLD);
  });
  it("counts both orientations, including staff, once in the correct frequency band", () => {
    expect(tally(c, 1)).toEqual([5, 0, 2, 2, 1]);
    expect(tally(c, 2)).toEqual([1, 0, 0, 1, 0]);
    expect(levelOf(c, 0)).toBe(3);
    expect(tally(c, 0)).toEqual([1, 0, 0, 1, 0]);
  });
  it("preserves the mix when a member has more frequent contacts than fit", () => {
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
  it("spreads a dense sample while preserving the strongest and the full frequency mix", () => {
    const contacts = [0.04, 0.045, 0.05, 0.06, 0.51, 0.9].map((x, i) => ({
      x,
      level: 4,
      id: i,
    }));
    const sample = sampledFirst(contacts, 3, v => v.x);
    expect(sample.slice(0, 3).map(v => v.id)).toEqual([0, 4, 5]);
    expect(new Set(sample).size).toBe(contacts.length);
    expect(contacts.map(v => v.id)).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it("does not exhaust small quotas on early months in a time-sorted graph", () => {
    const items = [1, 2, 3, 4].flatMap(level =>
      Array.from({ length: 100 }, (_, i) => ({ level, x: i / 100 }))
    );
    const first = sampledFirst(items, 12, v => v.x).slice(0, 12);
    for (const level of [1, 2, 3, 4]) {
      expect(
        first.filter(v => v.level === level).map(v => Math.floor(v.x * 3))
      ).toEqual([0, 1, 2]);
    }
  });
  it("uses recent conversations between non-team members for ambient paths", () => {
    expect(busyPairs(c)).toEqual([0, 1]);
  });
  it("keeps the focus accent distinct from every tie in both renderers", () => {
    for (const tie of [0, 0.25, 0.5, 0.75, 1]) {
      const rgb = shaderColour(tie)
        .slice(5, -1)
        .split(",")
        .map(v => Math.round(Number(v) * 255));
      expect(rgb.join(", ")).toBe(beam(tie).rgb);
      expect(beam(tie).rgb).not.toBe(FOCUS);
    }
  });
});
