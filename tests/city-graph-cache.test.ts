import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cachedGraph,
  downloadGraph,
} from "../client/community-app/graph-cache";

const backup = "/community/graph.json";
const primary =
  "https://kwicxc1px65aokwa.public.blob.vercel-storage.com" + backup;
const graph = {
  version: 1,
  generatedAt: "2026-12-14",
  start: "2026-12",
  months: 1,
  count: 1,
  linked: ["test"],
  names: ["Test"],
  joined: [0],
  angle: [0],
  heat: "0",
  activity: [],
  staff: [],
  pairs: {
    a: [],
    b: [],
    likes: [],
    comments: [],
    tie: "",
    first: [],
    last: [],
  },
};

const request = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", request.mockReset());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("loads once even when private browsing denies storage", async () => {
  vi.stubGlobal("indexedDB", {
    open() {
      throw new DOMException("Storage blocked", "SecurityError");
    },
  });
  request.mockResolvedValueOnce(Response.json(graph));
  expect((await cachedGraph(primary))?.names).toEqual(graph.names);
  await vi.advanceTimersByTimeAsync(8000);
  expect(request).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenCalledWith(
    primary,
    expect.objectContaining({ credentials: "omit" })
  );
});

it("uses the same-origin path when the first response stalls", async () => {
  vi.stubGlobal("indexedDB", undefined);
  request
    .mockImplementationOnce(() => new Promise(() => {}))
    .mockResolvedValueOnce(Response.json(graph));
  const result = cachedGraph(primary);
  await vi.advanceTimersByTimeAsync(2199);
  expect(request).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect((await result)?.count).toBe(1);
  expect(request).toHaveBeenNthCalledWith(
    2,
    backup,
    expect.objectContaining({ credentials: "omit" })
  );
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
});

it("bounds both paths even if HTTP 200 arrives but the body stalls", async () => {
  request
    .mockResolvedValueOnce(new Response(new ReadableStream()))
    .mockImplementationOnce(() => new Promise(() => {}));
  const result = downloadGraph(primary, backup);
  await vi.advanceTimersByTimeAsync(8000);
  expect(await result).toBeNull();
  expect(request).toHaveBeenCalledTimes(2);
  for (const [, options] of request.mock.calls)
    expect(options?.signal?.aborted).toBe(true);
});

it("tries the backup immediately on rejection and rejects invalid data", async () => {
  request.mockRejectedValueOnce(new TypeError("offline"));
  request.mockResolvedValueOnce(Response.json({ ...graph, count: 2 }));
  expect(await downloadGraph(primary, backup)).toBeNull();
  expect(request.mock.calls.map(([url]) => url)).toEqual([primary, backup]);
});

it.each([
  new Response("not JSON"),
  Response.json({ ...graph, generatedAt: "invalid" }),
  Response.json(graph, { status: 503 }),
])("recovers from an unusable primary response %#", async response => {
  request
    .mockResolvedValueOnce(response)
    .mockResolvedValueOnce(Response.json(graph));
  expect((await downloadGraph(primary, backup))?.community.count).toBe(1);
  expect(request).toHaveBeenCalledTimes(2);
});

it("routes the backup on both sites to the same public graph", () => {
  const { routes } = JSON.parse(
    readFileSync(new URL("../vercel.json", import.meta.url), "utf8")
  );
  const route = routes.find(
    (r: { src?: string; dest?: string }) =>
      r.src && r.dest === primary && new RegExp(r.src).test(backup)
  );
  expect(route).toMatchObject({ respectOriginCacheControl: true });
  expect(route.methods).toContain("GET");
  const host = new RegExp("^" + route.has[0].value + "$");
  expect("city.lizheng.ai").toMatch(host);
  expect("www.lizheng.ai").toMatch(host);
  expect("/community/other.json").not.toMatch(new RegExp(route.src));
});
