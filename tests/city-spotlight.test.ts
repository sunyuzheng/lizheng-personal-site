import { describe, it, expect } from "vitest";
import type { Community } from "../client/community-app/data";
import type { SkylineLayout } from "../client/community-app/embed";
import { fanFor, featuredMembers } from "../client/community-app/spotlight";
import { personHash, resolvePerson } from "../client/community-app/pair-link";
const c = {
  count: 5,
  names: ["A", "B", "C", "D", "E"],
  linked: ["aaaa", "bbbb", "cccc", "dddd", "eeee"],
  staff: new Set([3]),
  degree: [3, 1, 1, 1, 0],
  offsets: [0, 3, 4, 5, 6, 6],
  adjacency: [0, 1, 2, 0, 1, 2],
  pairA: [1, 0, 3],
  pairB: [0, 2, 0],
  likes: [12, 11, 1],
  pairComments: [0, 9, 4],
  pairFirst: [1, 1, 1],
  pairLast: [5, 1, 3],
  tie: [1, 3, 3],
} as unknown as Community;
const map = {
  width: 100,
  ground: 100,
  winX: [60, 20, 24, 83, 8],
  winY: [92, 85, 76, 82, 80],
} as unknown as SkylineLayout;
describe("One person's connections", () => {
  it("draws only real contacts of the selected window with real interaction totals", () => {
    expect(fanFor(c, 1, map, 10).map(l => [l.member, l.level])).toEqual([
      [0, 4],
    ]);
    expect(fanFor(c, 4, map, 10)).toEqual([]);
    expect(fanFor(c, 0, map, 1)[0]).toMatchObject({
      member: 2,
      level: 4,
      count: 20,
    });
    expect(
      fanFor(c, 0, map, 8)
        .map(l => l.member)
        .sort()
    ).toEqual([1, 2, 3]);
  });
  it("keeps staff in counts but never promotes a staff or unlisted window", () => {
    const options = featuredMembers(
      {
        ...c,
        degree: new Uint32Array([8, 9, 12, 8, 0]),
        linked: ["aaaa", "", "cccc", "dddd", "eeee"],
      },
      map
    );
    expect(options.sort()).toEqual([0, 2]);
  });
  it("keeps member anchors stable and rejects ambiguous links", () => {
    expect(resolvePerson(c, personHash("aaaa"))).toBe(0);
    expect(resolvePerson(c, personHash("dddd"))).toBe(-1);
    expect(resolvePerson(c, personHash("missing"))).toBe(-1);
    expect(
      resolvePerson({ ...c, linked: ["aaaa", "aaaa"] }, personHash("aaaa"))
    ).toBe(-1);
  });
});
