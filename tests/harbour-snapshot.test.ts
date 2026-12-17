import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { verifySnapshot } from "../scripts/harbour-snapshot";
import plans from "../client/src/components/home/harbour-paths.json";
import {
  addressBook,
  projectBuildings,
} from "../client/community-app/elevation";
import { placeLabel } from "../client/community-app/place-label";
import { flightPath } from "../client/community-app/skyline-motion";
import { personHash, resolvePerson } from "../client/community-app/pair-link";
import type { Community } from "../client/community-app/data";

describe("A single city print", () => {
  it("checks every file before accepting a new snapshot", async () => {
    const images: Record<string, string> = {};
    for (const name of [
      "public/home/harbour",
      "public/home/harbour-mobile",
      "community-app/poster",
      "community-app/poster-mobile",
    ]) {
      images[name] =
        "data:image/webp;base64," +
        (await readFile("client/" + name + ".webp", "base64"));
    }
    const raw = () => JSON.stringify({ plans, images });
    expect((await verifySnapshot(raw())).buffers.size).toBe(4);
    images["public/home/harbour"] = images["public/home/harbour-mobile"];
    await expect(verifySnapshot(raw())).rejects.toThrow(/dimensions/);
    const copy = structuredClone(plans);
    copy.narrow.scenes.reverse();
    await expect(
      verifySnapshot(JSON.stringify({ plans: copy, images }))
    ).rejects.toThrow(/handoff/);
    copy.narrow.generatedAt = "bad";
    await expect(
      verifySnapshot(JSON.stringify({ plans: copy, images }))
    ).rejects.toThrow(/Mismatched view/);
  });
  it("can recover a paused person after the data is reordered", () => {
    const data = {
      names: ["Ana", "Wen"],
      staff: new Set(),
      linked: ["a", "b"],
    } as unknown as Community;
    const hash = personHash("b") + "?paused=1";
    expect(resolvePerson(data, hash)).toBe(1);
    expect(resolvePerson({ ...data, linked: ["b", "a"] }, hash)).toBe(0);
    expect(resolvePerson({ ...data, linked: ["b", "b"] }, hash)).toBe(-1);
  });
  for (const counts of [[125], [125, 23], [125, 23, 1], [125, 23, 12000, 7]]) {
    it("keeps addresses with " + counts.join(",") + " members by month", () => {
      const joined = Int16Array.from(
          counts.flatMap((n, i) => Array(n).fill(i))
        ),
        count = joined.length;
      const runs = addressBook({ count, joined, months: counts.length });
      function layout(total: number) {
        const init = () => new Float32Array(count).fill(NaN);
        const data = {
          winX: init(),
          winY: init(),
          roofY: init(),
          towerOf: new Uint16Array(count),
          floorOf: new Uint16Array(count),
        };
        const { towers } = projectBuildings(runs, total, 12, 600, 390, data);
        expect(towers.map(t => t.count)).toEqual(counts);
        expect(data.towerOf.every((t, i) => t === joined[i])).toBe(true);
        expect(data.winX.every(x => x >= 12 && x < total - 12)).toBe(true);
        expect(data.winY.every(y => y > 0 && y < 600)).toBe(true);
        return data.floorOf;
      }
      expect(layout(780)).toEqual(layout(2880));
    });
  }
  it("positions a long label inside the shore without covering the window", () => {
    for (const x of [18, 72, 290])
      for (const y of [90, 154, 200]) {
        const { left, top } = placeLabel(x, y, 320, 52, 220, 256, 39, [
          flightPath(x, y, 270, 184, 55),
        ]);
        expect(left).toBeGreaterThan(0);
        expect(left + 256).toBeLessThan(320);
        expect(top).toBeGreaterThanOrEqual(52);
        expect(top + 39).toBeLessThan(220);
        expect(
          y < top - 12 || y > top + 51 || x < left - 12 || x > left + 268
        ).toBe(true);
      }
  });
});
