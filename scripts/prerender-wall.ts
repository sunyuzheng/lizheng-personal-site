/**
 * Gives www.lizheng.ai/wall words that need no script: the newest projects on
 * the wall, as plain links, inside the page's <noscript>. The page itself reads
 * its data at runtime (it changes every day without a deploy), so this list is
 * only as fresh as the last build; it is there for crawlers and for readers
 * without JavaScript. If the data cannot be read, the page is left as built.
 */
import fs from "node:fs";
import path from "node:path";
import {
  isWallFile,
  PROJECTS_SPACE_URL,
  WALL_BLOB_ORIGIN,
  WALL_JSON_PATH,
} from "../shared/project-wall";

const page = path.resolve("dist/public/wall-app/index.html");
const LISTED = 80;
const MARK = "<noscript>";

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

async function main() {
  if (!fs.existsSync(page)) {
    console.log("wall-app not built; skipping its project list");
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let json: unknown;
  try {
    const response = await fetch(`${WALL_BLOB_ORIGIN}/${WALL_JSON_PATH}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(String(response.status));
    json = await response.json();
  } finally {
    clearTimeout(timer);
  }
  if (!isWallFile(json) || !json.items.length)
    throw new Error("not a wall file");
  const html = fs.readFileSync(page, "utf8");
  if (!html.includes(MARK)) throw new Error("no <noscript> in the page");
  const list = json.items
    .slice(0, LISTED)
    .map(
      item =>
        `<li><a href="${escape(PROJECTS_SPACE_URL + item.s)}">${escape(item.n)}</a>${item.a ? `（${escape(item.a)}）` : ""}</li>`
    )
    .join("");
  fs.writeFileSync(
    page,
    html.replace(
      MARK,
      `${MARK}<h2 class="noscript">最近的项目</h2><ul class="noscript">${list}</ul>`
    )
  );
  console.log(
    `✅ 项目墙：给不跑脚本的读者写了最近 ${Math.min(LISTED, json.items.length)} 个项目`
  );
}

main().catch(error => {
  // A build must not fail because the wall's data could not be read.
  console.log(
    `项目墙：没读到数据（${error instanceof Error ? error.message : error}），页面保持原样`
  );
});
