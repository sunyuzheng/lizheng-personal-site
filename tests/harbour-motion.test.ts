import { describe, expect, it } from "vitest";
import plans from "../client/src/components/home/harbour-paths.json";
import { TINT } from "../client/community-app/relationships";

for (const [name, plan] of Object.entries(plans)) {
  const { width, height, shore, scenes } = plan;
  const windowKey = ([x, y]: number[]) => {
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(width);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(shore);
    return [x, y].join();
  };
  describe("Opening skyline / " + name, () => {
    it("rotates through distinct windows outside the map label", () => {
      expect(scenes).toHaveLength(4);
      const seen = new Set<string>();
      for (const { arc } of scenes) {
        expect(arc).toHaveLength(8);
        for (const point of [arc.slice(0, 2), arc.slice(-2)]) {
          const [x, y] = point;
          const key = windowKey(point);
          expect(seen.has(key)).toBe(false);
          seen.add(key);
          const [left, right, top] =
            name === "narrow" ? [0.13, 0.89, 0.62] : [0.56, 0.94, 0.615];
          expect(
            x < left * width || x > right * width || y < top * height
          ).toBe(true);
        }
      }
    });
    it("expands only from the selected member with a City tier on every edge", () => {
      for (const { arc, level, branches } of scenes) {
        const source = windowKey(arc);
        expect(TINT[level]).toBeTruthy();
        expect(branches.length).toBeGreaterThan(0);
        const targets = new Set([windowKey(arc.slice(-2))]);
        for (const [tier, ...path] of branches) {
          expect(path).toHaveLength(8);
          expect(TINT[tier]).toBeTruthy();
          expect(windowKey(path)).toBe(source);
          const target = windowKey(path.slice(-2));
          expect(target).not.toBe(source);
          expect(targets.has(target)).toBe(false);
          targets.add(target);
        }
      }
    });
    it("positions glints above the waterfront", () => {
      expect(shore).toBeLessThan(height);
      expect(plan.lamps.length % 2).toBe(0);
      for (const crown of plan.crowns) windowKey(crown);
      for (let i = 0; i < plan.lamps.length; i += 2)
        windowKey(plan.lamps.slice(i, i + 2));
    });
  });
}
