/** Local-only review through the real homepage and public answer handlers.
 * All backend reads are intercepted in memory; POSTs and unexpected API paths fail closed.
 * No credential, database, model, export or production deployment is used.
 */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createViteServer } from "vite";
import { archivedAnswer } from "../shared/ask-archive-answer.js";
import { publicCard, publicDetail } from "../shared/ask-public-page.js";
import { OPS_BACKEND_ORIGIN } from "../shared/ask-ops-gateway.js";

export function correctionPreview(before: unknown, replacement: unknown, now = new Date().toISOString()) {
  const original = publicDetail(before);
  if (!original) throw Error("invalid_public_before");
  const answer = archivedAnswer(replacement);
  const detail = publicDetail({ ...original, answer, revision: original.revision + 1, updated_at: now });
  if (!detail) throw Error("invalid_corrected_detail");
  const match = detail.share_url?.match(/^https:\/\/ask\.lizheng\.ai\/s\/(\d{4}-\d{2}-\d{2})\/([a-z0-9-]+)$/);
  if (!match) throw Error("missing_target_address");
  const [day, slug] = match.slice(1);
  const card = publicCard({ ...detail, summary: answer.summary, asked_at: day });
  if (!card) throw Error("invalid_corrected_card");
  const values: Record<string, unknown> = {
    page: { v: 1, ...detail }, detail: { v: 1, ...detail },
    lists: { v: 1, recent: [card], frequent: [card] },
    day: { v: 1, day, cards: [card] },
    days: { v: 1, days: [{ day, count: 1 }], total: 1 },
    topic: { v: 1, topic_key: detail.topic_key, topic_label: detail.topic_label, count: 1, cards: [card] },
  };
  function read(url: URL) {
    const action = url.searchParams.get("action") || "";
    if (!(action in values) ||
        (action === "page" && (url.searchParams.get("day") !== day || url.searchParams.get("slug") !== slug)) ||
        (action === "detail" && url.searchParams.get("public_id") !== detail!.public_id) ||
        (action === "day" && url.searchParams.get("day") !== day) ||
        (action === "topic" && url.searchParams.get("topic_key") !== detail!.topic_key)) {
      return Response.json({ code: "public_item_unavailable" }, { status: 404 });
    }
    return Response.json(values[action]);
  }
  return { day, slug, detail, card, values, read };
}

export async function startCorrectionPreview(beforePath: string, answerPath: string, port = 5136) {
  const fixture = correctionPreview(JSON.parse(readFileSync(beforePath, "utf8")), JSON.parse(readFileSync(answerPath, "utf8")));
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  // Public page follow-up reads fail closed with no Redis credentials. The target
  // has no real follow-up turns; suggested follow-ups remain part of its answer.
  const savedEnv = Object.fromEntries(["ASK_FILES_BLOB_TOKEN", "ASK_AUTH_REDIS_REST_URL", "ASK_AUTH_REDIS_REST_TOKEN"].map(k => [k, process.env[k]]));
  for (const key of Object.keys(savedEnv)) delete process.env[key];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.origin !== OPS_BACKEND_ORIGIN || url.pathname !== "/api/discovery" || (init?.method || "GET") !== "GET")
      throw Error("preview_network_blocked");
    return fixture.read(url);
  }) as typeof fetch;
  const { default: pageHandler } = await import("../api/ask-lizheng-public.js");
  const { default: discoveryHandler } = await import("../api/ask-lizheng-discovery.js");
  const vite = await createViteServer({ root: path.join(root, "client"), configFile: path.join(root, "vite.config.ts"),
    cacheDir: path.join(root, ".local/vite-correction-cache"), server: { middlewareMode: true, hmr: false }, appType: "spa" });
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD", "Cache-Control": "no-store" }); res.end("Preview is read-only"); return;
    }
    if (url.pathname === "/__correction") {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ mode: "public-fixture-preview", production_writes: 0, target: `/ask/${fixture.day}/${fixture.slug}`,
        public_id: fixture.detail!.public_id, revision: fixture.detail!.revision, records_in_preview: 1,
        raw_archive_snapshot_verified: false })); return;
    }
    if (url.pathname === "/ask" || url.pathname === `/ask/${fixture.day}` || url.pathname === `/ask/${fixture.day}/${fixture.slug}`) {
      const route = url.pathname === "/ask" ? "index" : url.pathname === `/ask/${fixture.day}` ? "day" : "page";
      req.url = `/api/ask-lizheng-public?${new URLSearchParams({ __route: route, ...(route === "index" ? {} : { day: fixture.day }), ...(route === "page" ? { slug: fixture.slug } : {}) })}`;
      req.headers.host = "www.lizheng.ai"; await pageHandler(req, res); return;
    }
    if (["/api/ask-lizheng/discovery/lists", "/api/ask-lizheng/discovery/detail"].includes(url.pathname)) {
      req.headers.host = "www.lizheng.ai"; delete req.headers.origin;
      await discoveryHandler(req, res); return;
    }
    if (url.pathname.startsWith("/api/")) { res.writeHead(404); res.end("API disabled in review"); return; }
    vite.middlewares(req, res, () => { res.writeHead(404); res.end(); });
  });
  await new Promise<void>((resolve, reject) => { server.once("error", reject); server.listen(port, "127.0.0.1", resolve); });
  const address = server.address();
  const local = `http://127.0.0.1:${typeof address === "object" && address ? address.port : port}`;
  console.log(JSON.stringify({ local, answer: `${local}/ask/${fixture.day}/${fixture.slug}`, mode: "read-only-local-review", production_writes: 0 }));
  return { server, vite, local, async close() {
    await vite.close(); await new Promise<void>(resolve => server.close(() => resolve())); globalThis.fetch = previousFetch;
    for (const [key, value] of Object.entries(savedEnv)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const value = (key: string) => args[args.indexOf(key) + 1];
  if (!args.includes("--before") || !args.includes("--answer")) throw Error("Use --before private-public-detail.json --answer private-answer.json [--port 5136]");
  const preview = await startCorrectionPreview(path.resolve(value("--before")), path.resolve(value("--answer")), args.includes("--port") ? Number(value("--port")) : 5136);
  const stop = () => { void preview.close().then(() => process.exit(0)); };
  process.once("SIGINT", stop); process.once("SIGTERM", stop);
}
