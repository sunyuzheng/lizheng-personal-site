import { afterEach, expect, it, vi } from "vitest";
import type { Community } from "../client/community-app/data";
import {
  activeMembers,
  drawOrder,
  rememberIntro,
  visitOrder,
} from "../client/community-app/discovery";

afterEach(() => vi.unstubAllGlobals());

it("ranks by unique neighbours and excludes staff, empty names and missing links before selecting", () => {
  const count = 301;
  const c = {
    count,
    degree: Array.from({ length: count }, (_, i) => count - i),
    staff: new Set([0]),
    names: Array.from({ length: count }, (_, i) =>
      i === 2 ? "  " : "visitor"
    ),
    linked: Array.from({ length: count }, (_, i) =>
      i === 1 ? "" : "link" + i
    ),
  } as unknown as Community;
  expect(activeMembers(c)).toEqual([3, 4, 5, 6]);
});
it("defers remembering until a viable member is shown and avoids the last dozen in each surface", () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key),
    setItem: (k: string, v: string) => values.set(k, v),
  });
  const ids = Array.from({ length: 18 }, (_, i) => String(i));
  const draw = (surface: string) =>
    visitOrder(ids, String, surface, () => 0.999)[0];
  const first = drawOrder(ids, String, "window", () => 0.999);
  expect(values.size).toBe(0);
  rememberIntro("window", first[1]);
  expect(draw("window")).toBe("0");
  expect(draw("window")).toBe("2");
  const visits = Array.from({ length: 26 }, () => draw("city"));
  expect(visits[0]).toBe("0");
  for (let i = 1; i < visits.length; i++)
    expect(visits.slice(Math.max(0, i - 12), i)).not.toContain(visits[i]);
  expect(ids[0]).toBe("0");
  expect(visitOrder(["a", "b"], String, "small", () => 0.999)).toEqual([
    "a",
    "b",
  ]);
  expect(visitOrder(["a", "b"], String, "small", () => 0.999)).toEqual([
    "b",
    "a",
  ]);
  expect(visitOrder(["a", "b"], String, "small", () => 0.999)).toEqual([
    "a",
    "b",
  ]);
});
it("draws a permutation with storage disabled", () => {
  vi.stubGlobal("localStorage", {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  expect(visitOrder([0, 1, 2], String, "blocked", () => 0)).toEqual([1, 2, 0]);
  expect(visitOrder([], String, "blocked")).toEqual([]);
});
