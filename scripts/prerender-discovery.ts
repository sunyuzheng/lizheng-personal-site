/**
 * What search engines and AI assistants read that no page of the main site owns. Runs last in
 * `pnpm build`, on the finished dist/public.
 *
 *   llms.txt           www.lizheng.ai/llms.txt, written from the site's fact modules and the
 *                      homepage's featured essays (scripts/llms-txt.ts)
 *   ask-app/llms.txt   ask.lizheng.ai/llms.txt (vercel.json routes it on that host)
 *   ask-app/index.html ask.lizheng.ai's page: structured data in the head, and inside its
 *                      <noscript> a heading and how much it answers from. The page is drawn by its
 *                      script; without scripts a reader used to get one sentence and no heading.
 *                      The synced source (client/public/ask-app, shared/ask-app-shell.js) is left
 *                      as it is: only the built copy changes.
 *   community-app      city.lizheng.ai in both languages: structured data in the head.
 *   sitemap.xml        the pages that live on their own hosts (podcast, speaker, ask, city). Each
 *                      host's robots.txt names this sitemap, which is what lets it list them.
 */
import fs from "node:fs";
import path from "node:path";
import { askCorpusLine } from "../shared/ask-corpus.ts";
import { GUEST_INVITATION_PAGE_META, PODCAST_PAGE_META } from "../shared/page-meta.ts";
import { buildAskHomeStructuredData, buildCityStructuredData } from "../shared/structured-data.ts";
import { addStructuredData, addToSitemap, askNoscript, headOf } from "./discovery-heads.ts";
import { buildAskLlmsTxt, buildLlmsTxt } from "./llms-txt.ts";

const dist = path.resolve("dist/public");
if (!fs.existsSync(dist)) throw new Error("dist/public is missing: run vite build first");

const read = (file: string) => fs.readFileSync(path.join(dist, file), "utf8");
const write = (file: string, text: string) => {
  const target = path.join(dist, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
};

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

write(
  "sitemap.xml",
  addToSitemap(read("sitemap.xml"), [
    { loc: PODCAST_PAGE_META.canonical, lastmod: PODCAST_PAGE_META.lastModified },
    { loc: GUEST_INVITATION_PAGE_META.canonical, lastmod: GUEST_INVITATION_PAGE_META.lastModified },
    { loc: "https://ask.lizheng.ai/" },
    { loc: "https://city.lizheng.ai/" },
    { loc: "https://city.lizheng.ai/en" },
  ])
);

console.log(
  "✅ llms.txt (www, ask), structured data for ask.lizheng.ai and city.lizheng.ai, and the other hosts' pages in sitemap.xml"
);
