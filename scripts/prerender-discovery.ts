/**
 * What search engines and AI assistants read that no page of the main site owns. Runs last in
 * `pnpm build`, on the finished dist/public.
 *
 *   topics/            public reading guides, also in the main sitemap
 *   llms.txt           www.lizheng.ai/llms.txt, written from the site's fact modules and the
 *                      homepage's featured essays (scripts/llms-txt.ts)
 *   ask-app/llms.txt   ask.lizheng.ai/llms.txt (vercel.json routes it on that host)
 *   ask-app/index.html ask.lizheng.ai's page: structured data in the head, and inside its
 *                      <noscript> a heading and how much it answers from. The page is drawn by its
 *                      script; without scripts a reader used to get one sentence and no heading.
 *                      The synced source (client/public/ask-app, shared/ask-app-shell.js) is left
 *                      as it is: only the built copy changes.
 *   community-app      city.lizheng.ai in both languages: structured data in the head.
 *
 * The sitemap is not written here: scripts/prerender-guests.ts (buildSitemapXml) lists every
 * address, the pages on their own hosts included.
 */
import { renderIdeas } from "./library/ideas.ts";
import { renderReading } from "./reading-pages.ts";
import { topicIds, topicLink } from "../shared/reading.ts";
import { interviewsByVideo } from "../shared/ask-reading.generated.ts";
import { guides } from "../content/reading.ts";
import fs from "node:fs";
import path from "node:path";
import { askCorpusLine } from "../shared/ask-corpus.ts";
import { buildAskHomeStructuredData, buildCityStructuredData } from "../shared/structured-data.ts";
import { addStructuredData, askNoscript, headOf } from "./discovery-heads.ts";
import { buildAskLlmsTxt, buildLlmsTxt } from "./llms-txt.ts";

const dist = path.resolve("dist/public");
if (!fs.existsSync(dist)) throw new Error("dist/public is missing: run vite build first");

const read = (file: string) => fs.readFileSync(path.join(dist, file), "utf8");
const write = (file: string, text: string) => {
  const target = path.join(dist, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
};

write("ideas/index.html",renderIdeas());
write("topics/index.html", renderReading());
for (const id of topicIds) write(`topics/${id}/index.html`, renderReading(id));

// Verify the real output, including fragments and return links, after all static
// pages are written. Dynamic questions and projects are checked against public
// pages separately; building the website does not require live member services.
const pages = new Map<string, string>();
function requireMarkup(route: string, expected: string) {
  if (!pages.has(route)) pages.set(route, read(`${route.slice(1)}/index.html`));
  if (!pages.get(route)!.includes(expected)) throw new Error(`Missing ${expected} on ${route}`);
}
for (const [video, [slug]] of interviewsByVideo) {
  requireMarkup("/guests/" + slug, `id="video-${video}"`);
}
for (const id of topicIds) {
  for (const [href] of guides[id].sections.flatMap(s => s.sources)) {
    if (!/^\/(guests|decks)\//.test(href)) continue;
    const [route, anchor] = href.split("#");
    requireMarkup(route, `href="${topicLink(id).href}"`);
    if (anchor) requireMarkup(route, `id="${anchor}"`);
  }
}
console.log(`✅ 按问题阅读：${topicIds.length} 个专题，${interviewsByVideo.size} 个节目锚点已核对`);
write("llms.txt", buildLlmsTxt());
write("ask-app/llms.txt", buildAskLlmsTxt());

const ask = read("ask-app/index.html");
const askHead = headOf(ask);
write(
  "ask-app/index.html",
  askNoscript(
    addStructuredData(
      ask,
      buildAskHomeStructuredData({
        name: askHead.title,
        description: askHead.description,
        corpus: askCorpusLine("zh"),
      })
    ),
    { heading: askHead.title, corpus: askCorpusLine("zh") }
  )
);

for (const [file, lang] of [
  ["community-app/index.html", "zh"],
  ["community-app/en/index.html", "en"],
] as const) {
  const html = read(file);
  const head = headOf(html);
  write(
    file,
    addStructuredData(
      html,
      buildCityStructuredData({
        lang,
        canonical: head.canonical,
        name: head.title,
        description: head.description,
        image: head.image,
      })
    )
  );
}

console.log("✅ llms.txt (www, ask) and structured data for ask.lizheng.ai and city.lizheng.ai");
