import { afterEach, expect, it, vi } from "vitest";
import { tourClock, VISIT_MS } from "../client/community-app/member-tour";
import { drawOrder } from "../client/community-app/discovery";

afterEach(() => vi.unstubAllGlobals());

it("counts only active viewing time, never catches up on several members", () => {
  const t = tourClock();
  const changes: number[] = [];
  function view(start: number, ms: number, reading = false) {
    for (let i = 0; i <= ms; i += 100)
      if (t.tick(start + i, reading)) changes.push(start + i);
  }
  view(0, 1100);
  view(1100, 9900, true);
  expect(t.progress).toBeCloseTo(1100 / VISIT_MS);
  view(11000, 1200);
  view(77000, 700);
  expect(changes).toEqual([77700]);
  expect(t.progress).toBe(0);
});
it("introduces a new person every three seconds, including after a deep link", () => {
  const t = tourClock();
  t.tick(0, false);
  t.tick(200, false);
  t.reset();
  const changes = [];
  for (let i = 0; i <= 9000; i += 100)
    if (t.tick(i + 200, false)) changes.push(i);
  expect(changes).toEqual([3000, 6000, 9000]);
});
it("allows manual next while paused and waits for play with reduced motion", () => {
  const t = tourClock(true);
  for (let i = 0; i <= 8000; i += 100) expect(t.tick(i, false)).toBe(false);
  expect(t.progress).toBe(0);
  t.setPaused(false);
  t.tick(8001, false);
  t.tick(8401, false);
  expect(t.progress).toBeGreaterThan(0);
  t.setPaused(true);
  t.reset();
  expect(t.paused).toBe(true);
  expect(t.progress).toBe(0);
});
it("prefers a fresh window on the left without repeating the previous start", () => {
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(["1", "2"]) });
  const pick = drawOrder(
    [1, 2, 8, 3, 9],
    String,
    "window",
    () => 0.999,
    n => n < 5
  );
  expect(pick).toEqual([3, 8, 9, 2, 1]);
});
