import { createHash, createHmac } from "node:crypto";
import { Readable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// No external calls, real credentials or course content.
const read = vi.hoisted(() => vi.fn());
vi.mock("@vercel/blob", () => ({ get: read }));
import handler from "../api/ask-lizheng-course";

const secret = "b7".repeat(32);
const revision = "e1".repeat(32);
const token = "synthetic-private-course-store";
const now = 1_800_000_000;
const part = 2 * 1024 * 1024;
const manifest = { version: 1, bytes: part + 1, revision, parts: ["a".repeat(64), "b".repeat(64)] };
function proof(body: Buffer | string, expiry = now + 60, key = secret) {
  const digest = createHash("sha256").update(body).digest("hex");
  const mac = createHmac("sha256", key).update(`ask-course:v1:${expiry}:${digest}`).digest("hex");
  return `v1.${expiry}.${mac}`;
}
function blob(value: Buffer | string, size = Buffer.byteLength(value)) {
  return { statusCode: 200, stream: new Response(value).body, blob: { size, url: "https://private.invalid/never" } };
}
async function call(body: Buffer | string, options: {
  method?: string; signature?: string; media?: string; stream?: boolean; length?: string;
} = {}) {
  const req = Readable.from(options.stream ? [body.slice(0, 4), body.slice(4)] : []);
  Object.assign(req, {
    method: options.method ?? "POST", ...(options.stream ? {} : { body }),
    headers: { "x-ask-course-proof": options.signature ?? proof(body),
      "content-type": options.media ?? "application/octet-stream", "content-length": options.length ?? String(Buffer.byteLength(body)) },
  });
  const headers: Record<string, string> = {};
  let bytes = Buffer.alloc(0);
  const res = {
    statusCode: 0,
    setHeader(k: string, v: string) { headers[k.toLowerCase()] = v; },
    end(chunk?: Buffer) { if (chunk) bytes = Buffer.from(chunk); },
  };
  await handler(req as IncomingMessage, res as unknown as ServerResponse);
  expect(headers["cache-control"]).toBe("private, no-store");
  return { status: res.statusCode, headers, bytes };
}
beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(now * 1000);
  vi.stubEnv("ASK_COURSE_READ_WRITE_TOKEN", token);
  vi.stubEnv("ASK_COURSE_REVISION", revision);
  vi.stubEnv("ASK_COURSE_READ_SECRET", secret);
  vi.stubGlobal("fetch", vi.fn(() => { throw Error("no network in tests"); }));
});
afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  read.mockReset(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks();
});

describe("revision-bound course snapshot", () => {
  it("returns the strict manifest unchanged, bypassing the cache on the separate private store", async () => {
    const text = JSON.stringify(manifest, null, 2);
    read.mockResolvedValueOnce(blob(text));
    // Python hashlib/hmac with the synthetic UTF-8 secret above and body b"manifest".
    const signature = "v1.1800000060.73af6d8c3116341824f922fe9f72a8e3e8e3593231ae3f8090b7caf5972bde0a";
    const out = await call(Buffer.from("manifest"), { stream: true, signature });
    expect(out.status).toBe(200);
    expect(out.headers["content-type"]).toBe("application/json");
    expect(out.bytes.toString()).toBe(text);
    expect(read).toHaveBeenCalledWith(`courses/${revision}/manifest.json`,
      expect.objectContaining({ access: "private", token, useCache: false, headers: { "accept-encoding": "identity" } }));
  });
  it.each([0, 15])("transfers exact bytes for allowed index %i", async index => {
    const body = `${revision}/${index}`;
    const bytes = index ? Buffer.from([0, 255, 128, 1]) : Buffer.alloc(part, 255);
    read.mockResolvedValueOnce(blob(bytes));
    const out = await call(body, { signature: proof(body, now + 1) });
    expect(out.status).toBe(200);
    expect(out.headers["content-type"]).toBe("application/octet-stream");
    expect(out.bytes.equals(bytes)).toBe(true);
    expect(read).toHaveBeenCalledWith(`courses/${revision}/${index}.bin`, expect.objectContaining({ token }));
  });
  it.each(["ASK_COURSE_READ_WRITE_TOKEN", "ASK_COURSE_REVISION", "ASK_COURSE_READ_SECRET"])("stays off without %s", async name => {
    vi.stubEnv(name, "");
    expect((await call("manifest")).status).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });
  it("rejects expired, excessively long, mismatched, malformed or unsigned requests before storage", async () => {
    for (const options of [{ method: "GET" }, { signature: "" }, { media: "text/plain" }, { length: "68" },
      { signature: proof("manifest", now) }, { signature: proof("manifest", now - 1) },
      { signature: proof("manifest", now + 61) }, { signature: proof(`${revision}/0`) },
      { signature: proof("manifest", now + 10, "c".repeat(64)) }]) {
      const out = await call("manifest", options);
      expect([out.status, out.bytes.length]).toEqual([404, 0]);
    }
    expect(read).not.toHaveBeenCalled();
  });
  it("a valid proof never opens other paths, ambiguous encodings or another revision", async () => {
    for (const body of [`${"0".repeat(64)}/0`, `${revision}/16`, `${revision}/00`, `${revision}/-1`, `${revision}/0.bin`,
      "manifest\n", "manifest.json", "../manifest", Buffer.from([0xed, ...Buffer.from("anifest")])]) {
      expect((await call(body)).status).toBe(404);
    }
    expect(read).not.toHaveBeenCalled();
  });
  it("does not return an inconsistent manifest, additional fields, invalid hash or out-of-bounds length", async () => {
    for (const extra of [{ version: 2 }, { revision: "0".repeat(64) }, { bytes: 0 }, { bytes: 32 * 1024 * 1024 + 1 },
      { parts: [] }, { parts: ["x", "x"] }, { bytes: part }, { url: "https://private.invalid/" }]) {
      read.mockResolvedValueOnce(blob(JSON.stringify({ ...manifest, ...extra })));
      expect((await call("manifest")).status).toBe(404);
    }
  });
  it("keeps missing, truncated, oversized and failed reads indistinguishable and does not forward Blob errors", async () => {
    read.mockRejectedValueOnce(Error("https://private.invalid/never"))
      .mockResolvedValueOnce(null).mockResolvedValueOnce(blob("a", 2)).mockResolvedValueOnce(blob(Buffer.alloc(part + 1), part));
    for (let i = 0; i < 4; i++) {
      const out = await call(`${revision}/0`);
      expect([out.status, out.bytes.length]).toEqual([404, 0]);
      expect(JSON.stringify(out.headers)).not.toMatch(/private\.invalid|courses\/|synthetic/);
    }
  });
});
