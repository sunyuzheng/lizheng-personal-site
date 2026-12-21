/**
 * Writes the project wall's search pages as files, from the local data
 * (client/public/community/wall/pages.json, made by `pnpm community:wall`), so they can be looked
 * at before a deploy: api/wall-pages.ts serves the same HTML in production.
 *
 *   pnpm wall:pages                 # into dist/public/wall/… (after `pnpm build`)
 *   pnpm wall:pages --out=tmp/wall  # somewhere else
 *
 * Every topic and year page is written, and the project pages named by --slugs=a,b,c (default:
 * the newest, the first without a picture, and the most discussed).
 */
import fs from "node:fs";
import path from "node:path";
import { collections } from "../shared/library/project-details";
import { isWallPagesFile, visibleProject } from "../shared/project-wall";
import { WALL_HUBS } from "../shared/wall-hubs";
import {
  renderMakerPage, renderHubPage,
  renderProjectPage,
  renderSitemap,
  renderYearPage,
} from "../shared/wall-pages";

const arg = (name: string) =>
  process.argv.find(value => value.startsWith(`--${name}=`))?.split("=")[1];
const out = path.resolve(arg("out") ?? "dist/public/wall");
const json: unknown = JSON.parse(
  fs.readFileSync("client/public/community/wall/pages.json", "utf8")
);
if (!isWallPagesFile(json)) throw new Error("Run `pnpm community:wall` first.");
const file = {...json,pages:json.pages.filter(visibleProject)};
const write = (relative: string, body: string) => {
  const target = path.join(out, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
};

const slugs = arg("slugs")?.split(",") ?? [
  file.pages[0].s,
  file.pages.find(page => !page.p)!.s,
  [...file.pages].sort((a, b) => b.c - a.c)[0].s,
];
for (const slug of slugs) {
  const page = file.pages.find(item => item.s === slug);
  if (page) write(`p/${slug}/index.html`, renderProjectPage(file, page));
}
for (const hub of WALL_HUBS)
  if (file.pages.some(page => page.h.includes(hub.key)))
    write(`t/${hub.key}/index.html`, renderHubPage(file, hub));
for (const year of new Set(file.pages.map(page => page.d.slice(0, 4))))
  write(`${year}/index.html`, renderYearPage(file, year));
for(const key of collections(file).keys())write(`m/${key}/index.html`,renderMakerPage(file,key)!);
if(collections(file).size)write("makers/index.html",renderMakerPage(file)!);
write("sitemap.xml", renderSitemap(file));
console.log(`Wrote ${slugs.length} project pages, the topic and year pages and the sitemap to ${out}`);
