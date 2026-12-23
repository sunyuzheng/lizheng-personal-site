import type { IncomingMessage, ServerResponse } from "node:http";
import { tagAnchors } from "../shared/outbound.js";
import {
  isWallPagesFile, visibleProject,
  WALL_BLOB_ORIGIN,
  WALL_PAGES_PATH,
  type WallPagesFile,
} from "../shared/project-wall.js";
import { hubByKey } from "../shared/wall-hubs.js";
import {
  FROM_ACADEMY,
  PER_PAGE,
  renderHubPage,
  renderMissingPage,
  renderProjectPage,
  renderMakerPage,
  renderSitemap,
  renderYearPage,
  signedByAcademy,
  WALL_SLUG,
} from "../shared/wall-pages.js";

// The project wall's pages for search on www.lizheng.ai (vercel.json): /wall/p/<slug> (a
// project), /wall/t/<key> (a topic), /wall/<year> (a year) and /wall/sitemap.xml, written from
// the file the daily build publishes (docs/project-wall.md, 「让项目被搜到」). The file is read
// once and kept for a few minutes; the CDN keeps each page for an hour and serves the last one
// while a new one is made, so the pages follow the daily data without a deploy and stay up while
// the file cannot be read.
const CACHE = "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400";
const POLICY = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: ${WALL_BLOB_ORIGIN}; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
const KEEP = 5 * 60 * 1000;

let kept: { at: number; file: WallPagesFile } | null = null;

async function load() {
  if (kept && Date.now() - kept.at < KEEP) return kept.file;
  try {
    const response = await fetch(`${WALL_BLOB_ORIGIN}/${WALL_PAGES_PATH}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(String(response.status));
    const json: unknown = await response.json();
    if (!isWallPagesFile(json) || !json.pages.length)
      throw new Error("not a pages file");
    json.pages=json.pages.filter(visibleProject);
    kept = { at: Date.now(), file: json };
    return json;
  } catch (error) {
    // The last good copy is better than no page.
    if (kept) return kept.file;
    throw error;
  }
}

function send(
  res: ServerResponse,
  status: number,
  type: string,
  body: string,
  headers: Record<string, string> = {}
) {
  res.statusCode = status;
  res.setHeader("Content-Type", type);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  for (const [name, value] of Object.entries(headers))
    res.setHeader(name, value);
  // The way to each project's post says it came from the project pages (shared/outbound.ts).
  res.end(type.startsWith("text/html") ? tagAnchors(body, "projects") : body);
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  const url = new URL(req.url || "/", "https://www.lizheng.ai");
  const route = url.searchParams.get("__route") || "";
  const html = "text/html; charset=utf-8";
  const signed = (body: string) =>
    url.searchParams.get("from") === FROM_ACADEMY ? signedByAcademy(body) : body;
  // Only www.lizheng.ai is the pages' address; copies on deployment hosts stay out of search.
  const own: Record<string, string> =
    req.headers.host === "www.lizheng.ai" ? {} : { "X-Robots-Tag": "noindex" };
  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "text/plain; charset=utf-8", "Method not allowed", {
      Allow: "GET, HEAD",
      "Cache-Control": "no-store",
    });
    return;
  }
  const page = {
    ...own,
    "Cache-Control": CACHE,
    "Content-Security-Policy": POLICY,
  };
  const missing = () =>
    send(res, 404, html, renderMissingPage(), {
      ...own,
      "Cache-Control": "public, max-age=0, s-maxage=600",
      "Content-Security-Policy": POLICY,
      "X-Robots-Tag": "noindex",
    });
  try {
    const file = await load();
    const number = Math.max(
      1,
      Math.floor(Number(url.searchParams.get("page")) || 1)
    );
    if (route === "sitemap") {
      send(res, 200, "application/xml; charset=utf-8", renderSitemap(file), {
        ...own,
        "Cache-Control": CACHE,
      });
      return;
    }
    if (route === "maker" || route === "makers") {
      const key = route === "maker" ? url.searchParams.get("key") : "";
      if (route === "maker" && !key) return missing();
      const body = renderMakerPage(file,key || "");
      if (!body) return missing();
      send(res,200,html,signed(body),page);
      return;
    }
    if (route === "project") {
      const slug = url.searchParams.get("slug") || "";
      const found = WALL_SLUG.test(slug)
        ? file.pages.find(item => item.s === slug)
        : undefined;
      if (!found) return missing();
      send(res, 200, html, signed(renderProjectPage(file, found)), page);
      return;
    }
    if (route === "topic" || route === "year") {
      const key = url.searchParams.get("key") || "";
      const hub = route === "topic" ? hubByKey(key) : null;
      const list = hub
        ? file.pages.filter(item => item.h.includes(hub.key))
        : route === "year" && /^20\d\d$/.test(key)
          ? file.pages.filter(item => item.d.startsWith(key))
          : [];
      if (!list.length || (number - 1) * PER_PAGE >= list.length)
        return missing();
      send(
        res,
        200,
        html,
        signed(
          hub
            ? renderHubPage(file, hub, number)
            : renderYearPage(file, key, number)
        ),
        page
      );
      return;
    }
    missing();
  } catch {
    send(
      res,
      503,
      "text/plain; charset=utf-8",
      "项目墙的数据暂时读不到，请稍后再试。",
      { ...own, "Cache-Control": "no-store", "Retry-After": "120" }
    );
  }
}
