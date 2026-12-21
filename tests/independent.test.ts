import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { background } = vi.hoisted(() => ({
  background: [] as Promise<unknown>[],
}));
vi.mock("@vercel/functions", () => ({
  waitUntil: (task: Promise<unknown>) => void background.push(task),
}));
import handler from "../api/independent.js";
import { exportEntries } from "../scripts/independent-waitlist.js";
import {
  manageEntry,
  readEntries,
  REMOVE_SCRIPT,
  SIGNUP_SCRIPT,
} from "../shared/independent-storage.js";

const address = "independent-test-0123456789abcdef0123456789abcdef@example.com";
const data = { email: address, source: "home", website: "" };
const rows = new Map<string, string>(),
  suppressed = new Set<string>(),
  counts = new Map<string, number>();
let marker: string | undefined, mailed: string | null;
let mailStatus = 200;
const mails: { to: string[]; subject: string; text: string }[] = [];
function execute(command: (string | number)[]) {
  const [name, script] = command;
  if (name === "HGET") return rows.get(String(command[2])) ?? null;
  if (name === "HLEN") return rows.size;
  if (name === "GET" && String(command[1]).endsWith("milestone-mailed"))
    return mailed;
  if (name === "SET" && String(command[1]).endsWith("milestone-mailed"))
    return (mailed = String(command[2])) && "OK";
  if (name === "SCARD") return suppressed.size;
  if (name === "HSCAN") return ["0", [...rows].flat()];
  if (name === "EVAL" && script === SIGNUP_SCRIPT) {
    const [, , , , , rate, global, , id, sealed, limit, cap, , key] =
      command.map(String);
    if (marker && marker !== key) return -1;
    for (const [bucket, max] of [
      [rate, limit],
      [global, cap],
    ]) {
      const n = (counts.get(bucket) ?? 0) + 1;
      counts.set(bucket, n);
      if (n > Number(max)) return 0;
    }
    marker = key;
    if (!rows.has(id) && !suppressed.has(id)) rows.set(id, sealed);
    return 1;
  }
  if (name === "EVAL" && script === REMOVE_SCRIPT) {
    const [id, value, action] = command.slice(5).map(String);
    if (rows.get(id) !== value) return 0;
    if (action === "suppress") suppressed.add(id);
    return Number(rows.delete(id));
  }
  throw new Error("unexpected command");
}

beforeEach(() => {
  rows.clear();
  counts.clear();
  suppressed.clear();
  marker = undefined;
  mailed = "0";
  mailStatus = 200;
  mails.length = background.length = 0;
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T12:00:00Z"));
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("ASK_AUTH_SECRET", "test-only-32-byte-or-longer-root-secret");
  vi.stubEnv("ASK_AUTH_REDIS_REST_URL", "https://mock.upstash.io");
  vi.stubEnv("ASK_AUTH_REDIS_REST_TOKEN", "fake");
  vi.stubEnv("ASK_AUTH_EMAIL_API_KEY", "fake");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, init) => {
      if (String(url) === "https://api.resend.com/emails") {
        if (mailStatus === 200) mails.push(JSON.parse(String(init.body)));
        return new Response("{}", { status: mailStatus });
      }
      if (String(url) !== "https://mock.upstash.io/")
        throw new Error("no external requests");
      return Response.json({ result: execute(JSON.parse(String(init.body))) });
    })
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function submit(
  body: unknown = data,
  headers: Record<string, unknown> = {},
  method = "POST",
  url = "/api/independent"
) {
  const res = {
    statusCode: 0,
    text: "",
    headers: new Map<string, string>(),
    setHeader(key: string, value: string) {
      this.headers.set(key, value);
    },
    end(text: string) {
      this.text = text;
    },
  };
  const req = Object.assign(
    Readable.from([Buffer.from(JSON.stringify(data))]),
    {
      body: body === "stream" ? undefined : body,
      url,
      method,
      headers: {
        host: "www.lizheng.ai",
        origin: "https://www.lizheng.ai",
        "content-type": "application/json",
        "x-vercel-forwarded-for": "192.0.2.1",
        ...headers,
      },
    }
  );
  await handler(
    req as unknown as IncomingMessage,
    res as unknown as ServerResponse
  );
  return res;
}

describe("independent waitlist", () => {
  it("verifies a persisted probe and removes only the exact reserved test address", async () => {
    const header = { "x-independent-check": "roundtrip" };
    expect(
      (await submit({ ...data, email: "person@example.org" }, header))
        .statusCode
    ).toBe(200);
    await submit();
    expect(rows.size).toBe(2);
    const check = await submit(data, header);
    expect(check.headers.get("X-Independent-Check")).toBe(
      "verified-and-removed"
    );
    expect((await readEntries()).map(e => e.email)).toEqual([
      "person@example.org",
    ]);
  });
  it("rejects bad bodies, origin, host, preview and read attempts without storage", async () => {
    for (const email of [
      "a@b",
      ".a@b.com",
      "a..b@example.com",
      "a\n@b.com",
      "a@b-.com",
      1,
      null,
      "x".repeat(65) + "@b.co",
    ])
      expect((await submit({ ...data, email })).statusCode).toBe(400);
    for (const body of [
      null,
      "{}",
      "{",
      Buffer.from([0xff]),
      { ...data, website: "bot" },
      { ...data, source: "foreign" },
      { ...data, key: "extra" },
      { ...data, website: "a".repeat(2049) },
    ])
      expect((await submit(body)).statusCode).toBe(400);
    for (const headers of [
      { host: "ask.lizheng.ai" },
      { origin: undefined },
      { origin: "https://evil.example" },
      { "sec-fetch-site": "same-site" },
    ])
      expect((await submit(data, headers)).statusCode).toBe(403);
    expect((await submit(data, {}, "GET")).statusCode).toBe(405);
    expect(
      (await submit(data, {}, "POST", "/api/independent?export=1")).statusCode
    ).toBe(400);
    expect(
      (await submit(data, { "content-type": "text/plain" })).statusCode
    ).toBe(400);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await submit()).statusCode).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps the first encrypted row, returns the same response on retries and authenticates each ID", async () => {
    const first = await submit("stream");
    const duplicate = await submit(
      JSON.stringify({
        ...data,
        email: " " + address.toUpperCase() + " ",
        source: "deck",
      })
    );
    for (const result of [first, duplicate]) {
      expect(result.statusCode).toBe(200);
      expect(result.text).toBe('{"ok":true}');
      expect(result.headers.get("Cache-Control")).toContain("no-store");
    }
    expect(await readEntries()).toEqual([
      { email: address, source: "home", submittedAt: new Date().toISOString() },
    ]);
    const commands = JSON.stringify(vi.mocked(fetch).mock.calls);
    expect(commands).not.toContain(address);
    expect(commands).not.toContain("192.0.2.1");
    const [[id, value]] = rows;
    rows.set("changed-id", value);
    rows.delete(id);
    await expect(readEntries()).rejects.toThrow();
  });

  it("limits duplicates and new signups equally per network and resets after the window", async () => {
    for (let i = 0; i < 20; i++) expect((await submit()).statusCode).toBe(200);
    const next = { ...data, email: "other@example.com", source: "video" };
    expect((await submit(next)).statusCode).toBe(429);
    expect((await submit()).statusCode).toBe(429);
    expect(rows.size).toBe(1);
    expect(
      (await submit(next, { "x-vercel-forwarded-for": "192.0.2.2" })).statusCode
    ).toBe(200);
    vi.setSystemTime(Date.now() + 600000);
    expect((await submit()).statusCode).toBe(200);
  });

  it("fails closed on missing or changed secrets and generic provider failures", async () => {
    await submit();
    vi.stubEnv("ASK_AUTH_SECRET", "another-test-only-key-longer-than-32");
    expect((await submit()).statusCode).toBe(503);
    await expect(readEntries()).rejects.toThrow();
    vi.stubEnv("ASK_AUTH_SECRET", "");
    expect((await submit()).statusCode).toBe(503);
    vi.stubEnv("ASK_AUTH_SECRET", "test-only-32-byte-or-longer-root-secret");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetch).mockRejectedValueOnce(new Error("mock provider failure"));
    const result = await submit();
    expect(result.statusCode).toBe(503);
    expect(result.text).toBe('{"ok":false}');
  });

  const fill = (total: number) => {
    while (rows.size < total) rows.set("row-" + rows.size, "sealed");
  };
  const join = async (n: number) => {
    const result = await submit({ ...data, email: `person${n}@example.org` });
    await Promise.all(background);
    return result;
  };

  it("mails the owner once at 50, 100 and 300, with a total and no address", async () => {
    for (const total of [50, 100, 300]) {
      mails.length = 0;
      fill(total - 2);
      await join(total);
      expect(mails).toHaveLength(0);
      await join(total + 1);
      await join(total + 2);
      expect(mails).toHaveLength(1);
      expect(mails[0].subject).toBe(`自媒体挑战满${total}人登记了`);
      expect(mails[0].to).toHaveLength(1);
      expect(JSON.stringify(mails)).not.toContain("example.org");
      vi.setSystemTime(Date.now() + 600000);
    }
    expect(mails[0].text).toContain("之后不再提醒");
    // A cancellation that crosses the total again does not repeat it.
    rows.delete("row-0");
    rows.delete("row-1");
    rows.delete("row-2");
    await join(900);
    expect(mails).toHaveLength(1);
  });

  it("starts by mailing the current total, and never counts a leftover test address", async () => {
    mailed = null;
    fill(62);
    await submit();
    expect(background).toHaveLength(0);
    await submit(data, { "x-independent-check": "roundtrip" });
    await Promise.all(background);
    expect(mails.map(mail => mail.subject)).toEqual([
      "自媒体挑战：现在62人登记，人数提醒已开启",
    ]);
    expect(mails[0].text).toContain("下一封在满100人时发");
    expect(mailed).toBe("50");
  });

  it("keeps the signup when the mail fails and tries again on the next one", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fill(49);
    mailStatus = 500;
    expect((await join(1)).statusCode).toBe(200);
    expect(rows.size).toBe(50);
    expect(mailed).toBe("0");
    expect(log).toHaveBeenCalledWith("independent_milestone_mail_failed");
    mailStatus = 200;
    await join(2);
    expect(mails).toHaveLength(1);
    expect(mails[0].text).toContain("满50人了，现在是51人");
  });

  it("aborts export on an opt-out even if signup volume keeps the count identical", async () => {
    await submit();
    const original = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementationOnce(async (url, init) => {
      const result = await original(url, init);
      suppressed.add("concurrent-opt-out");
      return result;
    });
    await expect(readEntries()).rejects.toThrow("list changed during export");
  });

  it("removes only exact synthetic rows, suppresses verified opt-outs and exports a private new file", async () => {
    const other = { ...data, email: "other@example.org", source: "direct" };
    await submit();
    await submit(other);
    await expect(manageEntry("remove-test", other.email)).rejects.toThrow();
    await manageEntry("check-test", address);
    await manageEntry("remove-test", address);
    await expect(manageEntry("check-test", address)).rejects.toThrow();
    const dir = await mkdtemp(path.join(tmpdir(), "independent-test-"));
    const file = path.join(dir, "list.json");
    try {
      expect(await exportEntries(file)).toBe(1);
      expect((await stat(file)).mode & 0o777).toBe(0o600);
      expect(JSON.parse(await readFile(file, "utf8"))[0].email).toBe(
        other.email
      );
      await expect(exportEntries(file)).rejects.toThrow();
      await expect(exportEntries(path.resolve("list.json"))).rejects.toThrow();
    } finally {
      await rm(dir, { recursive: true });
    }
    await manageEntry("suppress", other.email);
    expect((await submit(other)).statusCode).toBe(200);
    expect(rows.size).toBe(0);
    expect((await submit()).statusCode).toBe(200);
    expect(rows.size).toBe(1);
  });
});
