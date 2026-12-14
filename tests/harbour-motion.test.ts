import { describe, expect, it } from "vitest";
import { holdHarbourLink } from "../client/src/components/home/harbour-motion";
import plans from "../client/src/components/home/harbour-paths.json";
import { SATURATION, strength } from "../client/community-app/relationships";

const values = Array.from({ length: SATURATION }, (_, i) => strength(i + 1));

describe("Opening skyline autoplay", () => {
  const element = (...states: string[]) => ({
    matches: (query: string) =>
      query.split(",").some(selector => states.includes(selector.trim())),
  });

  it("keeps rotating under an idle cursor or after mouse focus", () => {
    expect(holdHarbourLink(element(":hover"), element(), true)).toBe(false);
    expect(holdHarbourLink(element(":focus", ":hover"), element(), true)).toBe(
      false
    );
  });

  it("holds the label on hover with a fine pointer, ignoring sticky touch hover", () => {
    const city = element(":hover");
    const label = element(":hover");
    expect(holdHarbourLink(city, label, true)).toBe(true);
    expect(holdHarbourLink(city, label, false)).toBe(false);
  });

  it("holds the whole link during keyboard focus or an active press", () => {
    expect(holdHarbourLink(element(":focus-visible"), element(), false)).toBe(
      true
    );
    expect(holdHarbourLink(element(":active"), element(), false)).toBe(true);
  });
});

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
      expect(scenes.length).toBeGreaterThanOrEqual(16);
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
    it("uses measured interaction strengths for leads and branches", () => {
      const seen = new Set<number>();
      for (const { arc, strength, branches } of scenes) {
        const source = windowKey(arc);
        expect(branches.length).toBeGreaterThanOrEqual(6);
        const targets = new Set<string>();
        for (const [weight, ...path] of [[strength, ...arc], ...branches]) {
          expect(path).toHaveLength(8);
          expect(values).toContain(weight);
          seen.add(weight);
          expect(windowKey(path)).toBe(source);
          const target = windowKey(path.slice(-2));
          expect(target).not.toBe(source);
          expect(targets.has(target)).toBe(false);
          targets.add(target);
        }
      }
      expect(seen.has(0)).toBe(true);
      expect(seen.has(1)).toBe(true);
      expect(seen.size).toBeGreaterThan(4);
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
