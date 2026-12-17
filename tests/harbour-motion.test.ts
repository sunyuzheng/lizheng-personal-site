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
    it("places distinct members and every destination above the river", () => {
      expect(scenes.length).toBeGreaterThanOrEqual(16);
      const seen = new Set<string>();
      for (const { arc } of scenes) {
        expect(arc).toHaveLength(8);
        const key = windowKey(arc);
        expect(seen.has(key)).toBe(false);
        seen.add(key);
        expect(arc[1]).toBeLessThanOrEqual(shore - 33);
        windowKey(arc.slice(-2));
      }
    });
    it("uses measured interaction strengths for leads and branches", () => {
      const seen = new Set<number>();
      for (const { arc, strength, branches } of scenes) {
        const source = windowKey(arc);
        expect(branches.length).toBeGreaterThanOrEqual(2);
        expect(branches.length).toBeLessThanOrEqual(name === "narrow" ? 3 : 4);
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
      // The mobile crop need not contain any saturated links.
      expect(Math.max(...seen)).toBeGreaterThanOrEqual(strength(8));
      expect(seen.size).toBeGreaterThan(4);
    });
    it("keeps headroom and the right shoreline in every projection", () => {
      expect(shore / height).toBeCloseTo(name === "narrow" ? 0.61 : 0.625, 2);
      for (const { arc, branches } of scenes)
        for (const p of [arc, ...branches.map(b => b.slice(1))]) {
          for (let i = 0; i <= 20; i++) {
            const t = i / 20,
              u = 1 - t;
            const y =
              u ** 3 * p[1] +
              3 * u * u * t * p[3] +
              3 * u * t * t * p[5] +
              t ** 3 * p[7];
            expect(y).toBeGreaterThan(30);
            expect(y).toBeLessThan(shore);
          }
        }
    });
  });
}
