/**
 * Gives www.lizheng.ai/wall words and links that need no script (docs/project-wall.md,
 * 「让项目被搜到」):
 * - the topic pages and year pages, as plain links under the wall, for readers who came for one
 *   kind of project and for search engines;
 * - the newest projects, each linking to its own page, inside the page's <noscript>.
 * The page itself reads its data at runtime (it changes every day without a deploy), so the
 * list of projects is only as fresh as the last build. If the data cannot be read, the topic
 * links are still written and the list is left out.
 */
import fs from "node:fs";
import { tagAnchors } from "../shared/outbound";
import path from "node:path";
import {
  isWallFile, visiblePictures,
  WALL_BLOB_ORIGIN,
  WALL_JSON_PATH,
  type WallFile,
} from "../shared/project-wall";
import { WALL_HUBS } from "../shared/wall-hubs";

const page = path.resolve("dist/public/wall-app/index.html");
const LISTED = 80;
const TOPICS = "<!--wall-topics-->";
const NOSCRIPT = "<noscript>";

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

async function readWall(): Promise<WallFile | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${WALL_BLOB_ORIGIN}/${WALL_JSON_PATH}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(String(response.status));
    const json: unknown = await response.json();
    return isWallFile(json) && json.items.length ? visiblePictures(json) : null;
  } catch (error) {
    console.log(
      `项目墙：没读到数据（${error instanceof Error ? error.message : error}），不写项目列表`
    );
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  if (!fs.existsSync(page)) {
    console.log("wall-app not built; skipping its links");
    return;
  }
  let html = fs.readFileSync(page, "utf8");
  if (!html.includes(TOPICS) || !html.includes(NOSCRIPT))
    throw new Error("the wall page has lost its markers");
  const wall = await readWall();
  const years = wall
    ? Object.keys(wall.years).sort().reverse()
    : [String(new Date().getUTCFullYear())];
  html = html.replace(
    TOPICS,
    `<section class="topics" aria-label="按主题看项目"><h2>按主题看</h2><nav>${[
      '<a href="/wall/makers">按作者阅读</a>',
      ...WALL_HUBS.map(
        hub => `<a href="/wall/t/${hub.key}">${escape(hub.name)}</a>`
      ),
      ...years.map(year => `<a href="/wall/${year}">${year}年</a>`),
    ].join("")}</nav></section>`
  );
  if (wall) {
    const list = wall.items
      .slice(0, LISTED)
      .map(
        item =>
          `<li><a href="/wall/p/${escape(item.s)}">${escape(item.n)}</a>${item.a ? `（${escape(item.a)}）` : ""}</li>`
      )
      .join("");
    html = html.replace(
      NOSCRIPT,
      `${NOSCRIPT}<h2 class="noscript">最近的项目</h2><ul class="noscript">${list}</ul>`
    );
  }
  // Links to the community say they came from the project wall (shared/outbound.ts).
  fs.writeFileSync(page, tagAnchors(html, "projects"));
  console.log(
    `✅ 项目墙：写了 ${WALL_HUBS.length} 个主题页的链接${wall ? `和最近 ${Math.min(LISTED, wall.items.length)} 个项目的页面链接` : ""}`
  );
}

main().catch(error => {
  // A build must not fail because of the wall's extra links.
  console.log(
    `项目墙：链接没写成（${error instanceof Error ? error.message : error}），页面保持原样`
  );
});
