import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { get } from "@vercel/blob";
vi.mock("@vercel/blob", () => ({ get: vi.fn(), put: vi.fn() }));
import { AccessError } from "../shared/ask-access";
import {
  fileReader, forgetHeartbeat, PUBLIC_FILES, publicFileFor, publicJson, readShareCopy, saveShareCopy, shareFile, type FileReader,
} from "../shared/ask-public-files";
import type { SharedAnswer } from "../shared/ask-share-link";

// The files Ops writes for readers (and the copies of shared answers), read through stand-ins for
// the store and for Ops. Synthetic questions only.
const NOW = Date.parse("2026-10-04T20:00:00.000Z");
const ID = "00000000-0000-4000-8000-000000000001";
const LISTS = "/api/discovery?action=lists", DAYS = "/api/discovery?action=days";
const DETAIL = `/api/discovery?action=detail&public_id=${ID}`;
const beat = (ago: number) => JSON.stringify({ v: 1, epoch: 7, checked_at: new Date(NOW - ago).toISOString() });
function store(files: Record<string, string | Error>) {
  const reads: string[] = [];
  const read: FileReader = async path => {
    reads.push(path);
    const value = files[path];
    if (value instanceof Error) throw value;
    return value ?? null;
  };
  return { read, reads };
}
const fromOps = (value: Record<string, unknown> | AccessError) => vi.fn(async () => {
  if (value instanceof AccessError) throw value;
  return value;
});
beforeEach(() => forgetHeartbeat());
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("what readers see, from files", () => {
  const current = JSON.stringify({ ...JSON.parse(beat(0)), recent_v: 1 });
  const recent = { v: 1, epoch: 7, recent: [{ public_id: ID }] };
  const full = { v: 1, recent: recent.recent, frequent: [{ similar: [ID] }] };

  it("uses only the matching recent projection on detail pages and keeps both lists for the app", async () => {
    const { read, reads } = store({ [PUBLIC_FILES.state]: current, [PUBLIC_FILES.recent]: JSON.stringify(recent),
      [PUBLIC_FILES.lists]: JSON.stringify(full) });
    const ops = fromOps(new AccessError("ops_gateway_unavailable"));
    expect(await publicJson(LISTS, { read, ops, now: NOW, recentOnly: true })).toEqual(recent);
    expect(reads).toEqual([PUBLIC_FILES.state, PUBLIC_FILES.recent]);
    expect(await publicJson(LISTS, { read, ops, now: NOW })).toEqual(full);
    expect(ops).not.toHaveBeenCalled();
  });

  it("shares heartbeat and related links across renders only while confirmed, never answers", async () => {
    const files = { [PUBLIC_FILES.state]: current, [PUBLIC_FILES.recent]: JSON.stringify(recent),
      [PUBLIC_FILES.detail(ID)]: '{"v":1}' };
    const { read, reads } = store(files);
    const links = (when: number) => publicJson(LISTS, { read, now: NOW + when, recentOnly: true });
    const batch = await Promise.all(Array.from({ length: 20 }, () => links(0)));
    expect(reads).toEqual([PUBLIC_FILES.state, PUBLIC_FILES.recent]);
    batch[0].recent = [];
    expect(await links(10_000)).toEqual(recent);
    await publicJson(DETAIL, { read, now: NOW + 10_000 });
    delete (files as Record<string, string>)[PUBLIC_FILES.detail(ID)];
    await expect(publicJson(DETAIL, { read, now: NOW + 10_001 })).rejects.toMatchObject({ status: 404 });
    files[PUBLIC_FILES.state] = JSON.stringify({ ...JSON.parse(beat(-55_000)), recent_v: 1 });
    await Promise.all([links(60_000), links(60_000)]);
    expect(reads.filter(path => path === PUBLIC_FILES.state)).toHaveLength(2);
    expect(reads.filter(path => path === PUBLIC_FILES.recent)).toHaveLength(1);
    // No new completed export at the next check. Revalidate even when the epoch is identical.
    await links(75_000);
    expect(reads.filter(path => path === PUBLIC_FILES.recent)).toHaveLength(2);
    const withdrawn = { v: 1, epoch: 8, recent: [] };
    files[PUBLIC_FILES.state] = JSON.stringify({ ...JSON.parse(beat(-89_000)), recent_v: 1, epoch: 8 });
    files[PUBLIC_FILES.recent] = JSON.stringify(withdrawn);
    expect(await links(90_000)).toEqual(withdrawn);
    expect(reads.filter(path => path === PUBLIC_FILES.recent)).toHaveLength(3);
  });

  it("isolates stores and expires a heartbeat during the 15-second window", async () => {
    const first = store({ [PUBLIC_FILES.state]: JSON.stringify({ ...JSON.parse(beat(179_000)), recent_v: 1 }),
      [PUBLIC_FILES.recent]: JSON.stringify(recent) });
    const old = store({ [PUBLIC_FILES.state]: beat(0), [PUBLIC_FILES.lists]: JSON.stringify(full) });
    const opts = { now: NOW, recentOnly: true, ops: fromOps({ recent: [] }) };
    expect(await publicJson(LISTS, { ...opts, read: first.read })).toEqual(recent);
    expect(await publicJson(LISTS, { ...opts, read: old.read })).toEqual(full);
    expect(await publicJson(LISTS, { ...opts, read: first.read, now: NOW + 1000 })).toEqual({ recent: [] });
    expect(opts.ops).toHaveBeenCalledOnce();
  });

  it("retries a broken recent file and discards links on exporter rollback", async () => {
    const files = { [PUBLIC_FILES.state]: current, [PUBLIC_FILES.recent]: "{", [PUBLIC_FILES.lists]: JSON.stringify(full) };
    const { read } = store(files);
    const links = (when: number) => publicJson(LISTS, { read, now: NOW + when, recentOnly: true });
    expect(await links(0)).toEqual(full);
    files[PUBLIC_FILES.recent] = JSON.stringify(recent);
    expect(await links(10)).toEqual(recent);
    files[PUBLIC_FILES.state] = beat(-16_000);
    expect(await links(16_000)).toEqual(full);
  });

  it("falls back to full lists on old exporters, version skew, missing or broken projections", async () => {
    for (const value of [null, new Error("missing"), "{", { ...recent, epoch: 6 }, { ...recent, epoch: 8 }, { ...recent, recent: null }]) {
      const { read } = store({ [PUBLIC_FILES.state]: current, [PUBLIC_FILES.lists]: JSON.stringify(full),
        [PUBLIC_FILES.recent]: value instanceof Error ? value : JSON.stringify(value) });
      expect(await publicJson(LISTS, { read, now: NOW, recentOnly: true })).toEqual(full);
    }
    forgetHeartbeat();
    const { read, reads } = store({ [PUBLIC_FILES.state]: beat(0), [PUBLIC_FILES.lists]: JSON.stringify(full) });
    expect(await publicJson(LISTS, { read, now: NOW, recentOnly: true })).toEqual(full);
    expect(reads).not.toContain(PUBLIC_FILES.recent);
  });

  it("never trusts a projection after a stale heartbeat, even on fallback", async () => {
    const { read, reads } = store({ [PUBLIC_FILES.state]: current, [PUBLIC_FILES.recent]: JSON.stringify(recent),
      [PUBLIC_FILES.lists]: '{"recent":[],"frequent":[]}' });
    const opts = { read, now: NOW + 181_000, recentOnly: true };
    expect(await publicJson(LISTS, { ...opts, ops: fromOps({ recent: [] }) })).toEqual({ recent: [] });
    expect((await publicJson(LISTS, { ...opts, ops: fromOps(new AccessError("ops_gateway_unavailable")) })).recent).toEqual([]);
    expect(reads).not.toContain(PUBLIC_FILES.recent);
  });

  it("reuses the real reader between requests but never across credential rotations", async () => {
    const ok = (text: string) => ({ statusCode: 200, stream: new Response(text).body, blob: { etag: "tag", size: text.length } });
    const getBlob = vi.mocked(get);
    getBlob.mockResolvedValueOnce(ok(current)).mockResolvedValueOnce(ok(JSON.stringify(recent)))
      .mockResolvedValueOnce(ok(current)).mockResolvedValueOnce(ok(JSON.stringify({ ...recent, recent: [] })));
    vi.stubEnv("ASK_FILES_BLOB_TOKEN", "vercel_blob_rw_synthetic_first");
    const links = () => publicJson(LISTS, { now: NOW, recentOnly: true });
    expect(await links()).toEqual(recent);
    expect(await links()).toEqual(recent);
    expect(getBlob).toHaveBeenCalledTimes(2);
    vi.stubEnv("ASK_FILES_BLOB_TOKEN", "vercel_blob_rw_synthetic_second");
    expect((await links()).recent).toEqual([]);
    expect(getBlob).toHaveBeenCalledTimes(4);
    expect(getBlob.mock.calls[3][1].ifNoneMatch).toBeUndefined();
  });

  it("revalidates before reuse, observes edits and removals, and never memoizes answer bodies", async () => {
    vi.stubEnv("ASK_FILES_BLOB_TOKEN", "vercel_blob_rw_synthetic_notlive");
    const fetchBlob = vi.mocked(get);
    const read = fileReader()!, path = PUBLIC_FILES.recent;
    const ok = (text: string, etag: string) => ({ statusCode: 200, stream: new Response(text).body, blob: { etag, size: text.length } });
    fetchBlob.mockResolvedValueOnce(ok("old", "one")).mockResolvedValueOnce({ statusCode: 304, stream: null })
      .mockResolvedValueOnce(ok("edited", "two")).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null).mockResolvedValueOnce(ok("answer", "three")).mockResolvedValueOnce(null);
    expect(await read(path)).toBe("old");
    expect(await read(path)).toBe("old");
    expect(fetchBlob.mock.calls[1][1]).toMatchObject({ useCache: false, ifNoneMatch: "one" });
    expect(await read(path)).toBe("edited");
    await expect(read(path)).rejects.toThrow("offline");
    expect(await read(path)).toBeNull();
    expect(fetchBlob.mock.calls[4][1].ifNoneMatch).toBe("two");
    expect(await read(path)).toBeNull();
    expect(fetchBlob.mock.calls[5][1].ifNoneMatch).toBeUndefined();
    await read(PUBLIC_FILES.detail(ID));
    await read(PUBLIC_FILES.detail(ID));
    expect(fetchBlob.mock.calls[7][1].ifNoneMatch).toBeUndefined();
  });

  it("knows which file holds each public read, and that the paged list has none", () => {
    expect(publicFileFor(LISTS)).toBe(PUBLIC_FILES.lists);
    expect(publicFileFor(DAYS)).toBe("public/days.json");
    expect(publicFileFor(DETAIL)).toBe(`public/detail/${ID}.json`);
    // Since 2026-10-15 each piece by itself: a question by its address, a topic's newest, one day.
    expect(publicFileFor("/api/discovery?action=page&day=2026-10-14&slug=career-choice")).toBe("public/page/2026-10-14/career-choice.json");
    expect(publicFileFor(`/api/discovery?action=topic&topic_key=${"a".repeat(32)}`)).toBe(`public/topic/${"a".repeat(32)}.json`);
    expect(publicFileFor("/api/discovery?action=day&day=2026-10-14")).toBe("public/days/2026-10-14.json");
    expect(publicFileFor("/api/discovery?action=page&day=2026-10-14&slug=../state")).toBeNull();
    expect(publicFileFor("/api/discovery?action=topic&topic_key=../../state")).toBeNull();
    expect(publicFileFor("/api/discovery?action=day&day=latest")).toBeNull();
    // Every question in one file is no longer read.
    expect(publicFileFor("/api/discovery?action=index")).toBeNull();
    expect(publicFileFor("/api/discovery?action=list&window=all&sort=recent&limit=10")).toBeNull();
    expect(publicFileFor("/api/discovery?action=detail&public_id=../state")).toBeNull();
    expect(publicFileFor("/api/discovery?action=lists&extra=1")).toBeNull();
    expect(publicFileFor("/api/ops")).toBeNull();
  });

  it("says where each answer came from", async () => {
    const heard: string[] = [];
    const onSource = (source: string) => heard.push(source);
    const fresh = store({ [PUBLIC_FILES.state]: beat(0), [PUBLIC_FILES.lists]: '{"from":"file"}' }).read;
    await publicJson(LISTS, { read: fresh, ops: fromOps({ from: "ops" }), now: NOW, onSource });
    forgetHeartbeat();
    const stale = store({ [PUBLIC_FILES.state]: beat(600_000), [PUBLIC_FILES.lists]: '{"from":"file"}' }).read;
    await publicJson(LISTS, { read: stale, ops: fromOps({ from: "ops" }), now: NOW, onSource });
    await publicJson(LISTS, { read: stale, ops: fromOps(new AccessError("ops_gateway_unavailable")), now: NOW, onSource });
    expect(heard).toEqual(["files", "ops", "last-files"]);
  });

  it("asks Ops when there is no store", async () => {
    const ops = fromOps({ from: "ops" });
    expect(await publicJson(LISTS, { read: null, ops, now: NOW })).toEqual({ from: "ops" });
    expect(ops).toHaveBeenCalledWith(LISTS, { method: "GET" });
  });

  it("serves the files while the heartbeat is fresh, without asking Ops", async () => {
    const { read } = store({ [PUBLIC_FILES.state]: beat(60_000), [PUBLIC_FILES.lists]: '{"from":"file"}' });
    const ops = fromOps({ from: "ops" });
    expect(await publicJson(LISTS, { read, ops, now: NOW })).toEqual({ from: "file" });
    expect(ops).not.toHaveBeenCalled();
  });

  it("treats a question the fresh files do not have as gone", async () => {
    const { read } = store({ [PUBLIC_FILES.state]: beat(0) });
    const ops = fromOps({ from: "ops" });
    await expect(publicJson(DETAIL, { read, ops, now: NOW })).rejects.toMatchObject({ code: "public_item_unavailable", status: 404 });
    expect(ops).not.toHaveBeenCalled();
    // So is a page, a topic or a day they do not have.
    for (const path of ["/api/discovery?action=page&day=2026-10-14&slug=gone", `/api/discovery?action=topic&topic_key=${"b".repeat(32)}`, "/api/discovery?action=day&day=2026-01-01"])
      await expect(publicJson(path, { read, ops, now: NOW })).rejects.toMatchObject({ status: 404 });
    expect(ops).not.toHaveBeenCalled();
    // A missing list is not "gone": Ops answers. Nor is the list of days.
    expect(await publicJson(LISTS, { read, ops, now: NOW })).toEqual({ from: "ops" });
    expect(await publicJson(DAYS, { read, ops, now: NOW })).toEqual({ from: "ops" });
  });

  it("asks Ops once the heartbeat is stale, so a broken export cannot keep anything up", async () => {
    const { read } = store({ [PUBLIC_FILES.state]: beat(181_000), [PUBLIC_FILES.lists]: '{"from":"file"}', [PUBLIC_FILES.detail(ID)]: '{"from":"file"}' });
    expect(await publicJson(LISTS, { read, ops: fromOps({ from: "ops" }), now: NOW })).toEqual({ from: "ops" });
    // Ops says it is withdrawn: that stands, whatever the old file says.
    await expect(publicJson(DETAIL, { read, ops: fromOps(new AccessError("public_item_unavailable", 404)), now: NOW }))
      .rejects.toMatchObject({ status: 404 });
  });

  it("falls back to the last files only when Ops cannot answer either", async () => {
    const { read } = store({ [PUBLIC_FILES.state]: beat(3_600_000), [PUBLIC_FILES.days]: '{"from":"file"}' });
    const down = new AccessError("ops_gateway_unavailable");
    expect(await publicJson(DAYS, { read, ops: fromOps(down), now: NOW })).toEqual({ from: "file" });
    await expect(publicJson(LISTS, { read, ops: fromOps(down), now: NOW })).rejects.toBe(down);
  });

  it("asks Ops when a file cannot be read or parsed", async () => {
    const { read } = store({ [PUBLIC_FILES.state]: beat(0), [PUBLIC_FILES.lists]: new Error("store down"), [PUBLIC_FILES.days]: "[1,2]" });
    expect(await publicJson(LISTS, { read, ops: fromOps({ from: "ops" }), now: NOW })).toEqual({ from: "ops" });
    expect(await publicJson(DAYS, { read, ops: fromOps({ from: "ops" }), now: NOW })).toEqual({ from: "ops" });
  });

  it("does not trust a heartbeat it cannot read, or one from the future", async () => {
    for (const state of [new Error("store down"), "not json", JSON.stringify({ v: 1, epoch: 7, checked_at: new Date(NOW + 120_000).toISOString() })]) {
      forgetHeartbeat();
      const { read } = store({ [PUBLIC_FILES.state]: state, [PUBLIC_FILES.lists]: '{"from":"file"}' });
      expect(await publicJson(LISTS, { read, ops: fromOps({ from: "ops" }), now: NOW })).toEqual({ from: "ops" });
    }
  });

  it("reads the heartbeat at most every 15 seconds in a warm function", async () => {
    const { read, reads } = store({ [PUBLIC_FILES.state]: beat(0), [PUBLIC_FILES.lists]: "{}" });
    await publicJson(LISTS, { read, now: NOW });
    await publicJson(LISTS, { read, now: NOW + 10_000 });
    await publicJson(LISTS, { read, now: NOW + 20_000 });
    expect(reads.filter(path => path === PUBLIC_FILES.state)).toHaveLength(2);
  });
});

describe("a shared answer's copy", () => {
  const share: SharedAnswer = {
    day: "2026-10-04", slug: "career-choice", question: "合成的问题：怎么选方向？", intent: "understand", created_at: "2026-10-04T02:00:00.000Z",
    answer: { status: "answered", summary: "合成的摘要。", followups: [], clarifying_questions: [], limitations: "",
      sections: [{ heading: "合成的小标题", body: "合成的回答段落。", kind: "synthesis", source_ids: [] }], sources: [] } as unknown as SharedAnswer["answer"],
    turns: [],
  };

  it("is written where the share page looks for it, and never fails the share", async () => {
    const written: Record<string, string> = {};
    expect(await saveShareCopy(share, async (path, body) => { written[path] = body; })).toBe(true);
    expect(Object.keys(written)).toEqual([shareFile("2026-10-04", "career-choice")]);
    expect(await saveShareCopy(share, async () => { throw new Error("store down"); })).toBe(false);
    expect(await saveShareCopy(share, null)).toBe(false);
    const { read } = store(written);
    expect(await readShareCopy("2026-10-04", "career-choice", read)).toEqual(share);
    // A conversation's copy is its first question alone: a follow-up deleted in Ops is never kept there.
    const followUp = { question: "合成的追问？", intent: "understand", created_at: "2026-10-04T03:00:00.000Z", answer: share.answer };
    expect(await saveShareCopy({ ...share, turns: [followUp] }, async (path, body) => { written[path] = body; })).toBe(true);
    expect(written[shareFile("2026-10-04", "career-choice")]).not.toContain("合成的追问？");
    expect(await readShareCopy("2026-10-04", "career-choice", read)).toEqual(share);
  });

  it("is used only when it is the same share and a whole answer", async () => {
    const copy = (extra: Record<string, unknown>) => store({ [shareFile("2026-10-04", "career-choice")]: JSON.stringify({ v: 1, ...share, ...extra }) }).read;
    expect(await readShareCopy("2026-10-04", "career-choice", copy({ slug: "another" }))).toBeNull();
    expect(await readShareCopy("2026-10-04", "career-choice", copy({ question: " " }))).toBeNull();
    expect(await readShareCopy("2026-10-04", "career-choice", copy({ answer: { status: "answered" } }))).toBeNull();
    expect(await readShareCopy("2026-10-04", "../career-choice", copy({}))).toBeNull();
    expect(await readShareCopy("2026-10-04", "career-choice", store({}).read)).toBeNull();
    expect(await readShareCopy("2026-10-04", "career-choice", null)).toBeNull();
  });
});

describe("share copies during owner redaction", () => {
  it("does not read or write an old answer while Ops holds the address lock", async () => {
    const { copySharedAnswer } = await import("../shared/ask-public-files");
    const send = vi.fn(async () => null);
    const write = vi.fn();
    expect(await copySharedAnswer("2026-10-04", "career-choice", write, send)).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
    expect(write).not.toHaveBeenCalled();
  });

  it("holds the address lock until the old copy finishes, and releases it after a write failure", async () => {
    const { copySharedAnswer } = await import("../shared/ask-public-files");
    const { SHARE_PAGE_SCRIPT } = await import("../shared/ask-share-link");
    const locks = new Map<string, string>();
    const answer = { status: "answered", summary: "合成摘要", sections: [{ heading: "标题", body: "合成正文", kind: "synthesis", source_ids: [] }], sources: [], followups: [], clarifying_questions: [], limitations: "" };
    const send = vi.fn(async (command: (string | number)[]) => {
      if (command[0] === "SET") {
        const key = String(command[1]);
        if (locks.has(key)) return null;
        locks.set(key, String(command[2])); return "OK";
      }
      if (command[1] === SHARE_PAGE_SCRIPT) return ["OK", "合成提问", JSON.stringify(answer), "understand", "2026-10-04T02:00:00.000Z"];
      const key = String(command[3]);
      if (locks.get(key) === command[4]) locks.delete(key);
      return 1;
    });
    let release!: () => void, started!: () => void;
    const began = new Promise<void>(resolve => { started = resolve; });
    const pending = copySharedAnswer("2026-10-04", "career-choice", async () => {
      started(); await new Promise<void>(resolve => { release = resolve; }); throw Error("store unavailable");
    }, send);
    await began;
    expect(locks.size).toBe(1);
    const newerWrite = vi.fn();
    expect(await copySharedAnswer("2026-10-04", "career-choice", newerWrite, send)).toBe(false);
    expect(newerWrite).not.toHaveBeenCalled();
    release();
    expect(await pending).toBe(false);
    expect(locks.size).toBe(0);
  });
});
