import { afterEach, expect, it, vi } from "vitest";
import {
  tourClock,
  LINK_MS,
  VISIT_MS,
} from "../client/community-app/member-tour";
import { drawOrder } from "../client/community-app/discovery";

afterEach(() => vi.unstubAllGlobals());

it("counts only active viewing time, never catches up on several members", () => {
  const t = tourClock();
  const changes: number[] = [];
  function view(start: number, ms: number, reading = false) {
    for (let i = 0; i <= ms; i += 100)
      if (t.tick(start + i, reading)) changes.push(start + i);
  }
  view(0, 3000);
  view(3000, 8000, true);
  expect(t.progress).toBeCloseTo(3000 / VISIT_MS);
  view(11000, 1200);
  view(77000, 1400);
  expect(changes).toEqual([78400]);
  expect(t.progress).toBe(0);
});
it("gives an incoming link extra time for the first member only", () => {
  const t = tourClock();
  t.reset(LINK_MS);
  const changes = [];
  for (let i = 0; i <= LINK_MS + VISIT_MS; i += 100)
    if (t.tick(i, false)) changes.push(i);
  expect(changes).toEqual([LINK_MS, LINK_MS + VISIT_MS]);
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
