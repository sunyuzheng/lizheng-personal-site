import { describe, expect, it } from "vitest";
import type { Community } from "../client/community-app/data";
import { pairHash, resolvePair } from "../client/community-app/pair-link";
import plans from "../client/src/components/home/harbour-paths.json";

const graph = {
  names: ["Anne", "Tao", "Mina"],
  linked: ["aaaa", "bbbb", "cccc"],
  joined: [0, 2, 3],
  staff: new Set<number>(),
  offsets: [0, 1, 2, 2],
  adjacency: [0, 0],
  pairA: [0],
  pairB: [1],
  pairFirst: [2],
  pairComments: [3],
} as unknown as Community;
const link = pairHash("aaaa", "bbbb");

describe("Passing a connection to the city", () => {
  it("keeps the same public member when the homepage changes width", () => {
    const links = plans.wide.scenes.map(scene => scene.link);
    expect(plans.narrow.scenes.map(scene => scene.link)).toEqual(links);
    expect(new Set(links).size).toBe(links.length);
    for (const hash of links) expect(hash).toMatch(/^#person\/[a-z0-9]{1,7}$/);
  });

  it("resolves in either direction and survives the next snapshot's ordering", () => {
    expect(pairHash("bbbb", "aaaa")).toBe(link);
    expect(resolvePair(graph, link)?.pair).toBe(0);
    const next = {
      ...graph,
      linked: ["cccc", "bbbb", "aaaa"],
      offsets: new Uint32Array([0, 0, 1, 2]),
      pairA: new Uint32Array([2]),
      pairFirst: new Uint8Array([3]),
    };
    const result = resolvePair(next, link)!;
    expect([result.a, result.b].sort()).toEqual([1, 2]);
  });

  it("falls back for missing, ambiguous, withdrawn, or invalid pairs", () => {
    for (const hash of [
      "",
      "#projects",
      "#people/posts",
      "#bbbb",
      pairHash("aaaa", "cccc"),
    ])
      expect(resolvePair(graph, hash)).toBeNull();
    for (const changed of [
      { pairComments: [0] },
      { staff: new Set([1]) },
      { linked: ["", "bbbb", "cccc"] },
      { linked: ["aaaa", "bbbb", "aaaa"] },
      { names: ["Anne", "", "Mina"] },
      { pairFirst: [1] },
    ])
      expect(
        resolvePair({ ...graph, ...changed } as Community, link)
      ).toBeNull();
  });
});
