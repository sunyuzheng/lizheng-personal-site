/**
 * Yuzheng's own essays at /writing: a list page and one page per essay, written as static HTML during the
 * build so the whole text is in the first HTML a crawler reads. He first posted them in Superlinear Academy;
 * scripts/writing/build_essays.py turns those posts into content/writing/essays/html/ and the web images
 * (see that folder's README). The page frame and the reading styles are the ones of the Statsig posts.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STATSIG_WRITING_PATH } from "../shared/writing-links.ts";
import { PERSON, SITE_URL, WEBSITE_ID, chineseDate, escapeHtml, frame, writePage } from "./writing-pages.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "content", "writing", "essays");
const ASSETS = "/writing/essays";

interface Group {
  key: string;
  title: string;
}

interface EssayCollection {
  path: string;
  title: string;
  lede: string;
  description: string;
  dateModified: string;
  groups: Group[];
}

export interface Essay {
  slug: string;
  title: string;
  description: string;
  /** The day he posted it in the community. */
  date: string;
  group: string;
  /** The post in the community, where people can answer him. */
  post: string;
  note?: string;
  figures: number;
  videos: Array<{ id: string; title: string }>;
  image: string | null;
  characters: number;
}

const readJson = <T>(...parts: string[]): T => JSON.parse(fs.readFileSync(path.join(SOURCE, ...parts), "utf-8")) as T;
const loadCollection = () => readJson<EssayCollection>("essays.json");
/** Newest first, as build_essays.py writes them. */
export const loadEssays = () => readJson<Essay[]>("html", "articles.json");
const essayPath = (collection: EssayCollection, essay: Essay) => `${collection.path}/${essay.slug}`;
const essayBody = (slug: string) => fs.readFileSync(path.join(SOURCE, "html", `${slug}.html`), "utf-8").trim();

/** The addresses the sitemap lists, with the date the text here last changed. */
export function essaySitemapUrls(): Array<{ loc: string; lastmod: string }> {
  const collection = loadCollection();
  return [collection.path, ...loadEssays().map(essay => essayPath(collection, essay))].map(route => ({
    loc: `${SITE_URL}${route}`,
    lastmod: collection.dateModified,
  }));
}

/** The essays as llms.txt lists them: title, address, date and the one-line summary the page itself carries. */
export function essayIndex(): string {
  const collection = loadCollection();
  return loadEssays()
    .map(essay => `- [${essay.title}](${SITE_URL}${essayPath(collection, essay)}) (${essay.date}): ${essay.description}${essay.note ?? ""}`)
    .join("\n");
}

const STYLE = `
.keep{display:inline-block}.orig a{white-space:nowrap}
.jump{display:flex;flex-wrap:wrap;gap:4px 20px;margin-top:22px;font-size:14.5px}
.jump a{padding:6px 0;color:var(--on-forest-2);text-decoration:underline;text-decoration-color:rgb(248 241 228/.3);text-underline-offset:5px}.jump a:hover{color:var(--on-forest)}
.group{margin-top:56px;scroll-margin-top:24px;font:700 clamp(21px,2.2vw,24px)/1.45 var(--serif)}
.group:first-child{margin-top:0}
.group+.posts{margin-top:16px}
.tldr{margin-bottom:44px;padding:22px 24px 24px;border-radius:10px;background:#f3efe6}
.prose>*+.tldr{margin-top:28px}
.prose .tldr h2{margin:0;font:700 14px/1.6 var(--sans);letter-spacing:.08em;color:var(--green-text)}
.prose .tldr ul,.prose .tldr ol{margin-top:8px}
.prose .tldr p,.prose .tldr li{font-size:16px;line-height:1.85}
.prose .tldr p{margin-top:8px}.prose .tldr li>p{margin-top:0}
.prose figure.small img,.prose figure.small video{width:auto;max-width:min(100%,360px);max-height:560px;margin:0}
.prose figure>video{display:block;width:100%;height:auto;border-radius:6px;background:#000}
.prose figure.small video{display:block;border-radius:6px;background:#000;height:auto}
.prose figure.video a{position:relative;display:block;max-width:480px;color:var(--ink)}
.prose figure.video img{aspect-ratio:16/9;object-fit:cover}
.prose figure.video span{position:absolute;left:12px;bottom:12px;padding:6px 12px;border-radius:999px;background:var(--forest);color:var(--on-forest);font-size:13.5px;line-height:1.5}
.prose figure+p,.prose figure+ul,.prose figure+ol{margin-top:22px}
@media(max-width:640px){.prose figure.data td{min-width:0}.prose figure.data th,.prose figure.data td{padding:9px 7px}.prose figure.data table{font-size:14px}}
.prose tbody th{border-bottom:1px solid var(--rule);white-space:nowrap}.prose .long tbody th{width:38%;white-space:normal;vertical-align:top}
.prose .many table{min-width:660px}.prose .many tbody th{width:21%;white-space:normal;vertical-align:top}.prose .many td{min-width:0}
.prose pre{margin:16px 0 0;padding:14px 16px;border-radius:8px;background:#efe9dd;overflow-x:auto}
.prose pre code{padding:0;background:none;font-size:13.5px}
.also{margin-top:64px;padding-top:24px;border-top:2px solid var(--ink)}
.also h2{font:700 18.5px/1.55 var(--serif)}
.also .posts{margin-top:14px;border-top:1px solid var(--rule)}
@media (max-width:640px){.prose .tldr p,.prose .tldr li{font-size:15.5px}.tldr{padding:18px 18px 20px}}
`;

/** Chinese has no spaces to break at, so a title is allowed to break only after its own punctuation while it fits. */
const phrases = (title: string) =>
  (title.match(/[^：，｜？]+[：，｜？]*/g) ?? [title]).map(part => `<span class="keep">${escapeHtml(part)}</span>`).join("");

function breadcrumbs(collection: EssayCollection, last?: { name: string; url: string }) {
  const items = [{ name: "立正", url: `${SITE_URL}/` }, { name: collection.title, url: `${SITE_URL}${collection.path}` }, ...(last ? [last] : [])];
  return { "@type": "BreadcrumbList", itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })) };
}

const row = (collection: EssayCollection, essay: Essay) =>
  `<li><a href="${essayPath(collection, essay)}"><time datetime="${essay.date}">${essay.date.replaceAll("-", ".")}</time><span><b>${escapeHtml(essay.title)}</b></span><p>${escapeHtml(essay.description)}</p></a></li>`;

function renderIndex(collection: EssayCollection, essays: Essay[]): string {
  const url = `${SITE_URL}${collection.path}`;
  const ordered = collection.groups.flatMap(group => essays.filter(essay => essay.group === group.key));
  const groups = collection.groups
    .map(group => `<h2 class="group" id="${group.key}">${escapeHtml(group.title)}</h2>\n<ol class="posts">\n${essays.filter(essay => essay.group === group.key).map(essay => row(collection, essay)).join("\n")}\n</ol>`)
    .join("\n");
  return frame({
    title: "立正的文章：AI、工作和职业 · 孙煜征",
    description: collection.description,
    canonical: url,
    type: "website",
    image: `${ASSETS}/og.jpg`,
    imageAlt: "立正的文章",
    index: collection.path,
    footer: "立正的文章",
    extraStyle: STYLE,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "CollectionPage", "@id": `${url}#webpage`, url, name: "立正的文章", description: collection.description, inLanguage: "zh-CN", isPartOf: { "@id": WEBSITE_ID }, author: PERSON, dateModified: collection.dateModified, mainEntity: { "@id": `${url}#essays` }, breadcrumb: { "@id": `${url}#breadcrumb` } },
        { "@type": "ItemList", "@id": `${url}#essays`, numberOfItems: ordered.length, itemListElement: ordered.map((essay, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}${essayPath(collection, essay)}`, name: essay.title })) },
        { ...breadcrumbs(collection), "@id": `${url}#breadcrumb` },
      ],
    },
    head: `<div class="head"><p class="kicker"><span>孙煜征</span><span>${essays.length}篇</span></p>
<h1>${escapeHtml(collection.title)}</h1>
<p class="lede">${escapeHtml(collection.lede)}</p>
<nav class="jump" aria-label="按题目找">${[...collection.groups, { key: "data", title: "数据科学和A/B实验" }].map(group => `<a href="#${group.key}">${escapeHtml(group.title)}</a>`).join("")}</nav></div>`,
    main: `<div class="body">
${groups}
<h2 class="group" id="data">数据科学和A/B实验</h2>
<ol class="posts">
<li><a href="${STATSIG_WRITING_PATH}"><time>2024—2025</time><span><b>在Statsig写的19篇文章（中文版）</b></span><p>A/B实验、假设检验、贝叶斯与频率学派、因果推断和营销归因。</p></a></li>
</ol>
</div>`,
  });
}

function renderEssay(collection: EssayCollection, essays: Essay[], essay: Essay): string {
  const url = `${SITE_URL}${essayPath(collection, essay)}`;
  const group = collection.groups.find(item => item.key === essay.group)!;
  // Two more on the same subject; a small group borrows the newest from the others.
  const more = [...essays.filter(item => item.group === essay.group), ...essays.filter(item => item.group !== essay.group)].filter(item => item !== essay).slice(0, 2);
  const share = `${ASSETS}/${essay.slug}/og.jpg`;
  return frame({
    title: `${essay.title} · 孙煜征`,
    description: essay.description,
    canonical: url,
    type: "article",
    image: share,
    imageAlt: essay.title,
    index: collection.path,
    footer: "立正的文章",
    extraStyle: STYLE,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", "@id": `${url}#webpage`, url, name: essay.title, description: essay.description, inLanguage: "zh-CN", isPartOf: { "@id": WEBSITE_ID }, mainEntity: { "@id": `${url}#article` }, breadcrumb: { "@id": `${url}#breadcrumb` } },
        {
          "@type": "Article",
          "@id": `${url}#article`,
          url,
          headline: essay.title,
          description: essay.description,
          inLanguage: "zh-CN",
          articleSection: group.title,
          author: PERSON,
          publisher: PERSON,
          datePublished: essay.date,
          dateModified: essay.date,
          isAccessibleForFree: true,
          image: [share, ...(essay.image ? [essay.image] : [])].map(image => `${SITE_URL}${image}`),
          isPartOf: { "@id": `${SITE_URL}${collection.path}#webpage` },
          discussionUrl: essay.post,
        },
        { ...breadcrumbs(collection, { name: essay.title, url }), "@id": `${url}#breadcrumb` },
      ],
    },
    head: `<div class="head"><p class="kicker"><a href="${collection.path}">${escapeHtml(collection.title)}</a><span>${escapeHtml(group.title)}</span><time datetime="${essay.date}">${chineseDate(essay.date)}</time></p>
<h1>${phrases(essay.title)}</h1>
<p class="orig">孙煜征（立正）写，先发在超线性学院：<a href="${escapeHtml(essay.post)}" rel="noopener" target="_blank">看原帖和评论 ↗</a></p></div>`,
    main: `<article class="body">${essay.note ? `<div class="note"><p>${escapeHtml(essay.note)}</p></div>\n` : ""}<div class="prose">
${essayBody(essay.slug)}
</div>
<aside class="also"><h2>接着读</h2><ol class="posts">
${more.map(item => row(collection, item)).join("\n")}
</ol></aside>
</article>`,
  });
}

/** Writes the list page and every essay page into the built site (dist/public). */
export function writeEssayPages(dist: string): number {
  const collection = loadCollection();
  const essays = loadEssays();
  writePage(dist, collection.path, renderIndex(collection, essays));
  for (const essay of essays) writePage(dist, essayPath(collection, essay), renderEssay(collection, essays, essay));
  return essays.length + 1;
}
