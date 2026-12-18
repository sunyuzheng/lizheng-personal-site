import { describe, expect, it } from "vitest";
import type { Community } from "../client/community-app/data";
import {
  selectCrossing,
  LIGHT_UP,
  lightFromWindow,
  skyArc,
  type WindowPoint,
} from "../client/community-app/skyline-motion";

describe("Academy opening", () => {
  it.each([
    [390, 350, 68, 171],
    [1440, 531, 1180, 284],
  ])(
    "reveals a %ipx field from the named window and leaves no permanent tint",
    (width, height, x, y) => {
      const frames: number[][] = [];
      const brush = {
        canvas: { width, height },
        createRadialGradient(...points: number[]) {
          frames.push(points);
          return { addColorStop() {} };
        },
        save() {},
        restore() {},
        fillRect() {},
      } as unknown as CanvasRenderingContext2D;
      for (const age of [
        0,
        LIGHT_UP.lines,
        LIGHT_UP.name,
        LIGHT_UP.full - 1,
        LIGHT_UP.full,
      ])
        lightFromWindow(brush, [x, y], age);
      expect(frames).toHaveLength(4);
      for (const frame of frames)
        expect(frame.slice(0, 5)).toEqual([x, y, 0, x, y]);
      const radii = frames.map(frame => frame[5]);
      expect(radii[0]).toBeGreaterThan(0);
      expect(radii[0]).toBeLessThan(radii[1]);
      expect(radii[1]).toBeLessThan(radii[2]);
      expect(radii[2]).toBeLessThan(radii[3]);
      expect(radii[3]).toBeGreaterThan(Math.hypot(width, height) / 2);
    }
  );
});

// The focus member is at both ends of the adjacency records. Some links
// lie outside the viewport, behind the name, or go to team members.
const coordinates: WindowPoint[] = [
  [95, 215],
  [310, 138],
  [165, 245],
  [500, 147],
  [271, 120],
  [198, 135],
  [201, 158],
  [320, 60],
  [355, 183],
];
const c = {
  months: 24,
  names: coordinates.map((_, i) => String(i)),
  linked: coordinates.map((_, i) => "link" + i),
  joined: new Int16Array(coordinates.length),
  pairFirst: new Uint8Array(8),
  pairA: [1, 0, 3, 4, 0, 0, 7, 0],
  pairB: [0, 2, 0, 0, 5, 6, 0, 8],
  offsets: [0, 8],
  adjacency: [0, 1, 2, 3, 4, 5, 6, 7],
  staff: new Set([4]),
  pairComments: [3, 2, 10, 88, 4, 1, 2, 0],
  likes: [4, 0, 1, 1, 6, 1, 0, 40],
  tie: [3, 2, 3, 3, 3, 2, 2, 1],
  pairLast: [23, 23, 23, 23, 23, 23, 23, 23],
} as unknown as Community;
const shot = (graph: Community, positions = coordinates) =>
  selectCrossing(graph, 0, i => positions[i], 390, 86, 300, 4, 1);
describe("Interactive homepage skyline", () => {
  it("keeps one genuine pair in view with one branch per landing area", () => {
    const result = shot(c)!;
    expect(result.main.member).toBe(1);
    expect(result.main.pair).toBe(0);
    // The 40 likes outrank ten interactions. Tie bands do not set the order.
    expect(result.branches.map(b => b.member)).toEqual([8, 5]);
    expect(result.branches.map(b => c.tie[b.pair])).toEqual([1, 3]);
  });
  it("does not promote a like, an obscured contact or a staff connection", () => {
    expect(shot({ ...c, pairComments: new Uint32Array(8) })).toBeNull();
    expect(shot({ ...c, staff: new Set([0]) })).toBeNull();
    const moved = coordinates.slice();
    moved[1] = [310, 256];
    expect(shot(c, moved)).toBeNull();
  });
  it("keeps the opening member when the next canvas has less headroom", () => {
    const low = { ...c, staff: new Set([4, 5, 6]) };
    const compact = coordinates.slice();
    compact[1] = [310, 194];
    const arrive = (data: Community) =>
      selectCrossing(data, 0, i => compact[i], 390, 86, 233, 4, 1, "handoff");
    expect(
      selectCrossing(low, 0, i => compact[i], 390, 86, 233, 4, 1)
    ).toBeNull();
    expect(arrive(low)).toMatchObject({
      source: 0,
      main: { member: 1, pair: 0 },
    });
    compact[1] = [376, 150];
    expect(arrive(low)?.main.member).toBe(1);
    compact[1] = [382, 150];
    expect(arrive(low)).toBeNull();
    compact[1] = [310, 194];
    expect(arrive({ ...low, pairComments: new Uint32Array(8) })).toBeNull();
    expect(arrive({ ...low, staff: new Set([1, 4, 5, 6]) })).toBeNull();
  });
  it("leaves sparse connections sparse", () => {
    const result = shot({ ...c, staff: new Set([4, 5, 6, 8]) })!;
    expect(result.main.member).toBe(1);
    expect(result.branches).toEqual([]);
  });
  it("hits the actual windows and clears the controls at any height difference", () => {
    const a: WindowPoint = [330, 257],
      b: WindowPoint = [58, 96];
    const curve = skyArc(a, b, 74);
    expect(curve(0)).toEqual(a);
    expect(curve(1)).toEqual(b);
    const highest = Math.min(
      ...Array.from({ length: 501 }, (_, i) => curve(i / 500)[1])
    );
    expect(highest).toBeGreaterThanOrEqual(74);
    expect(highest).toBeCloseTo(74, 2);
  });
});
