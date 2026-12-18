import type { IncomingMessage, ServerResponse } from "node:http";
import { vi, it, expect, beforeEach, afterEach } from "vitest";
import handler from "../api/independent-ops.js";
import { verifiedSessionEmail } from "../shared/ask-access.js";
import { readEntries, manageEntry } from "../shared/independent-storage.js";
vi.mock("../shared/ask-access.js", () => ({ verifiedSessionEmail: vi.fn() }));
vi.mock("../shared/independent-storage.js", () => ({
  countEntries: () => 1,
  readEntries: vi.fn(async () => [{ email: "reader@example.org" }]),
  manageEntry: vi.fn(),
}));
const owner = "organizer@example.org";
beforeEach(() => {
  vi.stubEnv("INDEPENDENT_OWNER_EMAIL", owner);
  vi.stubEnv("VERCEL_ENV", "production");
  vi.mocked(verifiedSessionEmail).mockResolvedValue({ email: owner });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
async function run(
  body?: Record<string, string>,
  origin = "https://www.lizheng.ai"
) {
  const req = {
    method: body ? "POST" : "GET",
    headers: {
      origin,
      host: "www.lizheng.ai",
      "content-type": "application/x-www-form-urlencoded",
    },
    body,
  };
  const res = {
    headers: new Map(),
    statusCode: 0,
    content: "",
    setHeader(k: string, v: string) {
      this.headers.set(k, v);
    },
    end(s: string) {
      this.content = s;
    },
  };
  await handler(req as IncomingMessage, res as unknown as ServerResponse);
  return res;
}
it("never exposes the list to other sessions", async () => {
  const action = { action: "download" };
  vi.mocked(verifiedSessionEmail).mockResolvedValueOnce(null);
  expect((await run()).statusCode).toBe(401);
  vi.mocked(verifiedSessionEmail).mockResolvedValueOnce({
    email: "member@example.org",
  });
  expect((await run(action)).statusCode).toBe(403);
  expect((await run(action, "https://other.test")).statusCode).toBe(403);
  vi.stubEnv("INDEPENDENT_OWNER_EMAIL", "");
  expect((await run(action)).statusCode).toBe(404);
  expect(readEntries).not.toHaveBeenCalled();
});
it("requires a deliberate private export or verified cancellation", async () => {
  const summary = await run();
  expect(summary.statusCode).toBe(200);
  expect(summary.content).not.toContain("reader@example.org");
  const file = await run({ action: "download" });
  expect(file.headers.get("Cache-Control")).toContain("no-store");
  expect(file.headers.get("Content-Disposition")).toContain("attachment");
  expect(JSON.parse(file.content)).toEqual([{ email: "reader@example.org" }]);
  const cancel = { action: "cancel", address: "reader@example.org" };
  expect((await run(cancel)).statusCode).toBe(400);
  expect(manageEntry).not.toHaveBeenCalled();
  expect((await run({ ...cancel, confirm: "yes" })).statusCode).toBe(200);
  expect(manageEntry).toHaveBeenCalledWith("suppress", cancel.address);
});
