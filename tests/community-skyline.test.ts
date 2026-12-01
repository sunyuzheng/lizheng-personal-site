import { describe, expect, it } from "vitest";
import { inset, shape } from "../client/community-app/skyline";

// Members who joined in each month, from the community as it was on 2026-11-29, and a few
// edge cases: the first days of a month, and a month far larger than any so far.
const MONTHS = [
  1360, 389, 208, 135, 1395, 1126, 681, 622, 350, 219, 224, 439, 252, 386, 432,
  404, 604, 612, 1089, 2220, 1834, 1284, 1946, 2161, 1936, 2255, 2654, 2808, 1,
  7, 40, 12000,
];

describe("the skyline's buildings", () => {
  it("hold exactly the members of their month, with no empty floor on top", () => {
    MONTHS.forEach((count, month) => {
      for (const aspect of [0.3, 0.52, 0.9]) {
        const tower = shape(month, 0, count, aspect);
        expect(tower.floorStart[tower.rows]).toBeGreaterThanOrEqual(count);
        expect(tower.floorStart[tower.rows - 1]).toBeLessThan(count);
        expect(tower.cols).toBeGreaterThanOrEqual(5);
      }
    });
  });

  it("narrow only towards the top, and never to nothing", () => {
    MONTHS.forEach((count, month) => {
      const tower = shape(month, 0, count, 0.52);
      let last = 0;
      for (let row = tower.rows - 1; row >= 0; row--) {
        const now = inset(tower, row);
        expect(now).toBeLessThanOrEqual(Math.max(last, tower.steps));
        if (row < tower.rows - 1) expect(now).toBeLessThanOrEqual(last);
        expect(tower.cols - 2 * now).toBeGreaterThanOrEqual(3);
        last = now;
      }
      expect(inset(tower, 0)).toBe(0);
    });
  });

  it("start a month as a building site: last month's ground plan, a few floors, everyone in", () => {
    for (const count of [1, 40, 180, 900, 2700, 3200]) {
      const site = shape(28, 0, count, 0.52, 2808);
      const full = shape(28, 0, Math.max(count, 2808), 0.52);
      expect(site.cols).toBe(full.cols);
      expect(site.rows).toBeLessThanOrEqual(full.rows);
      expect(site.floorStart[site.rows]).toBeGreaterThanOrEqual(count);
      expect(site.floorStart[site.rows - 1]).toBeLessThan(count);
    }
    // A finished month is laid out for itself.
    expect(shape(27, 0, 2808, 0.52).plot).toBe(2808);
  });

  it("are the same tomorrow: a month's shape depends on nothing but the month", () => {
    const a = shape(7, 100, 622, 0.52);
    const b = shape(7, 100, 622, 0.52);
    expect([a.cols, a.rows, a.steps, a.stepRows, a.roof]).toEqual([
      b.cols,
      b.rows,
      b.steps,
      b.stepRows,
      b.roof,
    ]);
  });
});
