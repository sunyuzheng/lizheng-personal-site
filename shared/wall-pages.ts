/**
 * The project wall's pages for search (docs/project-wall.md, 「让项目被搜到」), as HTML strings:
 * one page per project (/wall/p/<slug>), one per topic (/wall/t/<key>), one per year
 * (/wall/<year>), and their sitemap. api/wall-pages.ts serves them from the daily data file, so
 * they change without a deploy.
 *
 * The project wall and the original community posts both have public URLs. Each
 * project says what it is, who made it and when, opens with the member's own first lines, and
 * points to the post. Members' projects, with their names: never presented as Yuzheng's work.
 */
import {
  PROJECTS_SPACE_URL, originalProject,
  WALL_BLOB_DIR,
  WALL_BLOB_ORIGIN,
  type WallPage,
  type WallPagesFile,
} from "./project-wall.js";
import { projectDetails, projectStyles, collections, collectionPath, logNote } from "./library/project-details.js";
import { projectIndex } from "./library/projects.generated.js";
import { reviewed } from "./library/reading.js";
import { joinEntry } from "./join-entry.js";
import { scopeOf, wallLinks, wallReading } from "./wall-reading.js";
import { hubByKey, linkLabel, WALL_HUBS, type WallHub } from "./wall-hubs.js";
import { projectLinks } from "./wall-links.js";
import { STARS, STARS_READ, WALL_TOPS, type WallPick } from "./wall-picks.js";

export const SITE = "https://www.lizheng.ai";
export const WALL_SLUG = /^[A-Za-z0-9_-]{1,140}$/;
const PICTURES = `${WALL_BLOB_ORIGIN}/${WALL_BLOB_DIR}`;
const OG_FALLBACK = `${SITE}/wall-app/og.jpg`;

export const projectPath = (page: WallPage) => `/wall/p/${page.s}`;
export const hubPath = (hub: WallHub) => `/wall/t/${hub.key}`;
const postUrl = (page: WallPage) => originalProject(page);
const picture = (page: WallPage, size: "s" | "l") =>
  `${PICTURES}/${size}/${page.p}.webp`;

export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    char =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!
  );

const day = (value: string) => {
  const [year, month, date] = value.split("-").map(Number);
  return `${year}年${month}月${date}日`;
};

/** At most `length` characters, ending on a whole sentence where there is one. */
function clip(text: string, length: number) {
  const chars = [...text];
  if (chars.length <= length) return text;
  const head = chars.slice(0, length).join("");
  const stop = Math.max(
    head.lastIndexOf("。"),
    head.lastIndexOf("！"),
    head.lastIndexOf("？")
  );
  return stop > length * 0.5 ? head.slice(0, stop + 1) : `${head}…`;
}

const CSS = `
.wall-reading .go{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
.wall-reading{display:flex;flex-wrap:wrap;gap:10px 30px;margin:22px 0;color:var(--mint)}
.scope-note{margin:16px 0;color:var(--ink-2);border-left:2px solid var(--mint);padding-left:16px}

:root{--night:#051a0e;--ink:#f8f1e4;--ink-2:rgb(248 241 228 / .78);--ink-3:rgb(248 241 228 / .54);--line:rgb(248 241 228 / .14);--mint:#8fd4a4;
--serif:"Noto Serif SC","Songti SC","STSong",serif;--num:"Source Serif 4 Variable","Source Serif 4",Georgia,"Noto Serif SC",serif;
--sans:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--gut:clamp(18px,4vw,56px);color-scheme:dark}
*{box-sizing:border-box}
html{background:var(--night);-webkit-text-size-adjust:100%}
body{margin:0;background:var(--night);color:var(--ink);font:16px/1.75 var(--sans);-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
h1,h2,h3,p,ul,blockquote{margin:0;padding:0}
ul{list-style:none}
img{display:block;max-width:100%}
:is(a,button):focus-visible{outline:2px solid var(--mint);outline-offset:3px}
.wrap{max-width:1200px;margin-inline:auto;padding-inline:var(--gut)}
.top{display:flex;align-items:center;gap:8px 20px;min-height:64px;flex-wrap:wrap;padding-block:10px}
.logo{font:900 21px/1 var(--serif);letter-spacing:.12em}
.top nav{margin-right:auto;font-size:14.5px;color:var(--ink-2)}
.top nav a{border-bottom:1px solid var(--line)}
.join{display:inline-flex;align-items:center;height:38px;padding:0 16px;border-radius:8px;background:var(--ink);color:var(--night);font-size:14px;font-weight:600;white-space:nowrap}
.eyebrow{font-size:13.5px;letter-spacing:.16em;color:var(--mint)}
.crumbs{padding-top:26px;font-size:13.5px;color:var(--ink-3)}
.crumbs a{color:var(--ink-2)}
.crumbs span{margin:0 8px}
h1{font:900 clamp(26px,3.3vw,44px)/1.32 var(--serif);letter-spacing:.01em;text-wrap:balance}
h2{font:900 clamp(21px,2.1vw,27px)/1.35 var(--serif)}
.go{display:inline-flex;align-items:center;gap:8px;font-size:15px;font-weight:500;white-space:nowrap}
.go::after{content:"→";font-family:var(--num)}
.btn{display:inline-flex;align-items:center;height:46px;padding:0 20px;border-radius:8px;background:var(--ink);color:var(--night);font-weight:600;white-space:nowrap}

/* one project */
.lead{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);grid-template-areas:"shot title" "shot say";grid-template-rows:auto 1fr;column-gap:clamp(28px,4.4vw,64px);align-items:start;padding-block:28px clamp(56px,6vw,84px)}
.lead.plain{grid-template-columns:minmax(0,760px);grid-template-areas:"title" "say"}
.title{grid-area:title}
.shot{grid-area:shot;border-radius:8px;overflow:hidden;box-shadow:0 30px 90px rgb(0 0 0 / .5)}
.shot img{width:100%;height:auto}
.say{grid-area:say}
.title h1{margin-top:14px}
.by{display:flex;flex-wrap:wrap;gap:2px 0;margin-top:16px;font-size:15px;color:var(--ink-2)}
.by span{white-space:nowrap}
.by span:not(:last-child)::after{content:"·";margin:0 .55em;color:var(--ink-3)}
.by b{font-weight:600;color:var(--ink)}
.quote{margin-top:26px;padding-left:18px;border-left:2px solid var(--mint)}
.quote p{font-size:16.5px;line-height:1.9;color:var(--ink)}
.quote cite{display:block;margin-top:10px;font-style:normal;font-size:13px;color:var(--ink-3)}
.acts{display:flex;flex-wrap:wrap;align-items:center;gap:14px 26px;margin-top:30px}
.links{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:20px;font-size:14.5px;color:var(--ink-2)}
.links a{border-bottom:1px solid var(--line)}
.links a::after{content:"";display:inline-block;width:.62em;height:.62em;margin-left:.38em;opacity:.6;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 8 8 2M3.5 2H8v4.5' fill='none' stroke='%23f8f1e4' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat}
.tags{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:22px;font-size:13.5px;color:var(--ink-3)}
.tags a{color:var(--ink-2);border-bottom:1px solid var(--line)}

/* lists of projects */
.band{padding-block:clamp(40px,5vw,64px);border-top:1px solid var(--line)}
.band .head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:10px 30px;margin-bottom:26px}
.hero{padding-block:clamp(34px,4.6vw,60px) clamp(30px,4vw,48px)}
.hero h1{margin-top:14px;max-width:22em}
.keep,.keep span{display:inline-block}
.lede{max-width:44em;margin-top:18px;font-size:16.5px;line-height:1.85;color:var(--ink-2)}
.lede small{display:block;margin-top:8px;font-size:13px;color:var(--ink-3)}
.items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 clamp(28px,4vw,56px)}
.item{border-top:1px solid var(--line)}
.item a{display:grid;grid-template-columns:168px minmax(0,1fr);gap:20px;align-items:start;padding-block:22px;height:100%}
.item.plain a{grid-template-columns:minmax(0,1fr)}
.thumb{border-radius:6px;overflow:hidden;aspect-ratio:16/10}
.thumb img{width:100%;height:100%;object-fit:cover;object-position:50% 0}
.item h3{font:900 17px/1.5 var(--serif);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.item .who{margin-top:5px;font-size:13px;color:var(--mint)}
.item .who i{font-style:normal;color:var(--ink-3);margin-left:8px}
.item .x{margin-top:7px;font-size:14px;line-height:1.7;color:var(--ink-2);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.item a:hover h3{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
/* what opens a topic page: a few projects worth opening first */
.picks{list-style:none;margin:0 0 clamp(40px,5vw,64px);padding:0;border-bottom:1px solid var(--line)}
.picks li{border-top:1px solid var(--line)}
.picks a{display:grid;grid-template-columns:minmax(0,14em) minmax(0,1fr) 7.5em 13em;gap:4px 24px;align-items:baseline;padding-block:15px}
.picks.stars a{grid-template-columns:minmax(0,15em) minmax(0,1fr) 7em 6em 8.5em}
.picks b{font:900 18px/1.5 var(--serif)}
.picks .does{font-size:15.5px;color:var(--ink-2);text-wrap:pretty}
.picks .maker,.picks .when{font-size:13.5px;line-height:1.5;color:var(--ink-3);overflow-wrap:anywhere}
.picks .maker i{display:block;font-style:normal}
.picks .fact{font:600 15px/1.6 var(--sans);color:var(--mint);text-align:right;text-wrap:balance}
.picks.stars .fact{font:600 19px/1.4 var(--num)}
.picks .fact i{font:400 13px var(--sans);margin-left:4px}
.picks .when{text-align:right}
.picks a:hover b{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
.all{margin-bottom:22px}
.hubs{display:flex;flex-wrap:wrap;gap:10px 22px;font-size:15px}
.hubs a{color:var(--ink-2);border-bottom:1px solid var(--line)}
.hubs a i{font:13px var(--num);font-style:normal;color:var(--ink-3);margin-left:5px}
.hubs b{flex-basis:100%;margin-top:14px;font-size:13px;font-weight:400;letter-spacing:.1em;color:var(--ink-3)}
.hubs b:first-child{margin-top:0}
.pager{display:flex;justify-content:space-between;gap:20px;margin-top:30px;font-size:15px}
.foot{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:24px;padding-block:clamp(48px,6vw,80px)}
.foot h2{font-size:clamp(24px,3vw,40px)}
.foot p{margin-top:10px;font-size:14px;color:var(--ink-3)}
.foot .btn{background:var(--mint)}
@media (max-width:860px){
.lead,.lead.plain{grid-template-columns:minmax(0,1fr);grid-template-areas:"title" "shot" "say";grid-template-rows:auto}
.lead.plain{grid-template-areas:"title" "say"}
.shot{margin-top:24px}
.shot img{max-height:68vh;object-fit:cover;object-position:50% 0}
.items{grid-template-columns:1fr}
.item a{grid-template-columns:112px minmax(0,1fr);gap:14px;padding-block:18px}
.top nav{font-size:14px}
.picks a,.picks.stars a{grid-template-columns:minmax(0,1fr) auto;gap:4px 16px}
.picks b{grid-area:1/1/2/-1}
.picks .does{grid-area:2/1/3/-1}
.picks .maker{grid-area:3/1/4/2}
.picks .maker i{display:inline;margin-left:8px}
.picks .fact{grid-area:3/2/4/3}
.picks.stars b{grid-area:1/1/2/2}
.picks.stars .fact{grid-area:1/2/2/3}
.picks.stars .when{grid-area:3/2/4/3}
}
@media (max-width:640px){.join-name{display:none}}
`;

interface Head {
  title: string;
  description: string;
  path: string;
  image?: string;
  jsonLd: unknown[];
  /** Pages past the first of a long list stay out of the index; their links are still followed. */
  noindex?: boolean;
}

function layout(head: Head, body: string) {
  const canonical = SITE + head.path;
  const json = head.jsonLd
    .map(
      item =>
        `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, "\\u003c")}</script>`
    )
    .join("");
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(head.title)}</title>
<meta name="description" content="${escapeHtml(head.description)}">
<link rel="canonical" href="${escapeHtml(canonical)}">
${head.noindex ? '<meta name="robots" content="noindex, follow">' : ""}
<meta property="og:type" content="article">
<meta property="og:site_name" content="立正 Yuzheng Sun">
<meta property="og:url" content="${escapeHtml(canonical)}">
<meta property="og:title" content="${escapeHtml(head.title)}">
<meta property="og:description" content="${escapeHtml(head.description)}">
<meta property="og:image" content="${escapeHtml(head.image ?? OG_FALLBACK)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#051a0e">
<link rel="icon" type="image/jpeg" href="/favicon.jpg">
<link rel="apple-touch-icon" href="/apple-touch-icon.jpg">
<link rel="preconnect" href="${WALL_BLOB_ORIGIN}" crossorigin>
<link rel="preload" as="style" href="/fonts/serif.css">
<noscript><link rel="stylesheet" href="/fonts/serif.css"></noscript>
<style>${CSS}${projectStyles}</style>
${json}
<script defer src="/wall-app/pages.js"></script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
<header class="wrap top">
<a class="logo" href="/">立正</a>
<nav><a href="/wall">项目墙</a>　<a href="/wall/makers">按作者阅读</a></nav>
${joinEntry()}
</header>
${body}
<footer class="wrap foot">
<div><h2>下一个，放你做的东西。</h2><p>这些都是超线性学院的成员用AI做出来、自己发在社区里的项目。<a class="go" href="/wall">看整面项目墙</a></p></div>
<a class="btn" href="${PROJECTS_SPACE_URL}">去Share Your Projects发帖</a>
</footer>
</body>
</html>`;
}

/**
 * The same page for a visitor who came from the community (?from=academy): signed by the
 * community, leading back to it, and keeping the mark on every link to another wall page. The
 * page's own address for search (canonical, og:url) stays without the mark.
 */
export const FROM_ACADEMY = "academy";
export function signedByAcademy(html: string) {
  return html
    .replace(
      '<a class="logo" href="/">立正</a>',
      '<a class="logo" href="https://www.superlinear.academy/">超线性学院</a>'
    )
    .replace(/(<a [^>]*?href=")(\/wall[^"#]*)(#[^"]*)?"/g, (_, open, path, hash) => {
      const mark = `${path.includes("?") ? "&amp;" : "?"}from=${FROM_ACADEMY}`;
      return `${open}${path}${mark}${hash ?? ""}"`;
    });
}

const breadcrumbs = (trail: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: SITE + path,
  })),
});

const ACADEMY = {
  "@type": "EducationalOrganization",
  name: "Superlinear Academy",
  alternateName: ["超线性学院", "Superlinear"],
  url: "https://www.superlinear.academy/",
};

function readingNav(path: string) {
  const links = wallLinks(path);
  return links.length ? `<nav class="wall-reading" aria-label="按问题阅读">${links.map(link =>
    `<a class="go" href="${escapeHtml(link.href)}">${escapeHtml(link.title)}</a>`
  ).join("")}</nav>` : "";
}

function item(page: WallPage) {
  const scope = scopeOf(page);
  const who = `${page.a ? escapeHtml(page.a) : "一位成员"}<i>${day(page.d)}</i>`;
  const thumb = page.p
    ? `<span class="thumb" style="background:${escapeHtml(page.col)}"><img loading="lazy" decoding="async" src="${picture(page, "s")}" alt=""></span>`
    : "";
  return `<li class="item${page.p ? "" : " plain"}"><a href="${projectPath(page)}">${thumb}<span><h3>${escapeHtml(scope?.title ?? page.n)}</h3><p class="who">${who}</p>${page.x ? `<p class="x">${escapeHtml(clip(scope?.note ?? page.x, 90))}</p>` : ""}</span></a></li>`;
}

function hubLinks(file: WallPagesFile, except = "") {
  const count = (key: string) =>
    file.pages.filter(page => page.h.includes(key)).length;
  const group = (kind: WallHub["kind"], label: string) => {
    const hubs = WALL_HUBS.filter(
      hub => hub.kind === kind && hub.key !== except && count(hub.key) > 0
    );
    return hubs.length
      ? `<b>${label}</b>` +
          hubs
            .map(
              hub =>
                `<a href="${hubPath(hub)}">${escapeHtml(hub.name)}<i>${count(hub.key)}</i></a>`
            )
            .join("")
      : "";
  };
  const years = [...new Set(file.pages.map(page => page.d.slice(0, 4)))]
    .sort()
    .reverse();
  return `<nav class="hubs" aria-label="按主题看项目">${group("subject", "按做什么用")}${group("form", "按做成什么")}${group("stage", "按做到哪一步")}<b>按年份</b>${years
    .map(
      year =>
        `<a href="/wall/${year}">${year}年<i>${file.pages.filter(page => page.d.startsWith(year)).length}</i></a>`
    )
    .join("")}</nav>`;
}

export function renderProjectPage(file: WallPagesFile, page: WallPage) {
  const year = page.d.slice(0, 4);
  const hubs = page.h
    .map(hubByKey)
    .filter((hub): hub is WallHub => hub !== null);
  const first = hubs.find(hub => hub.kind === "subject") ?? hubs[0] ?? null;
  // Others of its kind: the ones posted closest to it, so a project from 2025 shows its neighbours.
  const at = file.pages.indexOf(page);
  const { follow, others } = wallReading(file, page);
  const own = new Set([...follow, ...others]);
  const same = first
    ? file.pages
        .map((other, index) => ({ other, index }))
        .filter(({ other }) => other !== page && !own.has(other) && other.h.includes(first.key))
        .sort((a, b) => Math.abs(a.index - at) - Math.abs(b.index - at))
        .slice(0, 6)
        .sort((a, b) => a.index - b.index)
        .map(({ other }) => other)
    : [];
  const shown = new Set([...own, ...same]);
  const near = [
    ...file.pages.slice(Math.max(0, at - 2), at),
    ...file.pages.slice(at + 1, at + 5),
  ]
    .filter(other => !shown.has(other))
    .slice(0, 4);
  const scope = scopeOf(page);
  // Again here, for the posts kept before the daily build learned to leave these out.
  const links = projectLinks(page.k);
  const title = `${scope?.title ?? page.n}｜${page.a ? `${page.a}用AI做的项目` : "成员用AI做的项目"}`;
  // For the search result's snippet: the opening without its addresses.
  const opening = page.x
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const description = scope?.note ?? logNote(page) ?? (opening
    ? clip(opening, 110)
    : `${page.a || "超线性学院的一位成员"}用AI做的项目，${day(page.d)}发在超线性学院。`);
  const maker =
    page.u && /^[a-z0-9]{4,24}$/i.test(page.u)
      ? `<a href="https://city.lizheng.ai/#${page.u}">${escapeHtml(page.a)} ↗</a>`
      : escapeHtml(page.a);
  const by = [
    page.a ? `<b>${maker}</b> 做的` : "",
    `${day(page.d)}发在超线性学院`,
    page.c ? `${page.c}条评论` : "",
  ]
    .filter(Boolean)
    .map(part => `<span>${part}</span>`)
    .join("");
  const body = `<main class="wrap">
<nav class="crumbs" aria-label="位置"><a href="/wall">项目墙</a><span>›</span><a href="/wall/${year}">${year}年</a>${first ? `<span>›</span><a href="${hubPath(first)}">${escapeHtml(first.name)}</a>` : ""}</nav>
<article class="lead${page.p ? "" : " plain"}">
<header class="title">
<p class="eyebrow">超线性学院 · 成员项目</p>
<h1>${escapeHtml(scope?.title ?? page.n)}</h1>
${scope ? `<p class="scope-note">${escapeHtml(scope.note)}</p>` : ""}
<p class="by">${by}</p>
</header>
${page.p ? `<div class="shot" style="background:${escapeHtml(page.col)}"><img src="${picture(page, "l")}" alt="${escapeHtml(scope?.title ?? page.n)}" width="1400" height="${Math.round(1400 / (page.ar || 1.6))}"></div>` : ""}
<div class="say">
${page.x ? `<blockquote class="quote" cite="${escapeHtml(postUrl(page))}"><p>${escapeHtml(page.x)}</p><cite>${page.a ? `${escapeHtml(page.a)}在帖子开头写的` : "帖子的开头"}</cite></blockquote>` : ""}
<p class="acts"><a class="btn" href="${escapeHtml(postUrl(page))}">读完整的帖子</a></p>
${links.length ? `<p class="links">${links.map(link => `<a href="${escapeHtml(link)}" rel="ugc nofollow noopener" target="_blank">${escapeHtml(linkLabel(link))}</a>`).join("")}</p>` : ""}
${hubs.length ? `<p class="tags">${hubs.map(hub => `<a href="${hubPath(hub)}">${escapeHtml(hub.name)}</a>`).join("")}</p>` : ""}
</div>
</article>
${readingNav(projectPath(page))}
${projectDetails(file,page,follow,p=>scopeOf(p)?.title??p.n)}
${others.length ? `<section class="band"><div class="head"><h2>这位作者还发过</h2></div><ul class="items">${others.map(item).join("")}</ul></section>` : ""}
${same.length ? `<section class="band"><div class="head"><h2>同类项目：${escapeHtml(first!.name)}</h2><a class="go" href="${hubPath(first!)}">看全部</a></div><ul class="items">${same.map(item).join("")}</ul></section>` : ""}
${near.length ? `<section class="band"><div class="head"><h2>前后发的项目</h2><a class="go" href="/wall/${year}">${year}年的全部</a></div><ul class="items">${near.map(item).join("")}</ul></section>` : ""}
<section class="band"><div class="head"><h2>按主题看</h2></div>${hubLinks(file)}</section>
</main>`;
  const trail: [string, string][] = [
    ["项目墙", "/wall"],
    [`${year}年`, `/wall/${year}`],
    [scope?.title ?? page.n, projectPath(page)],
  ];
  return layout(
    {
      title,
      description,
      path: projectPath(page),
      image: page.p ? picture(page, "l") : undefined,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: scope?.title ?? page.n,
          url: SITE + projectPath(page),
          mainEntityOfPage: SITE + projectPath(page),
          description,
          inLanguage: "zh-CN",
          datePublished: page.d,
          ...(page.a ? { author: { "@type": "Person", name: page.a } } : {}),
          ...(page.p ? { image: picture(page, "l") } : {}),
          ...(page.c ? { commentCount: page.c } : {}),
          isBasedOn: postUrl(page),
          publisher: ACADEMY,
        },
        breadcrumbs(trail),
      ],
    },
    body
  );
}

/**
 * The second half of a list page's heading. In the page each half stays on one line when it can
 * (the heading breaks between the halves), and this half otherwise breaks only between words, so
 * a narrow screen never shows 「记／录」.
 */
function madeWithAi(count: number, html = false) {
  const words = [`${count}篇`, "AI项目", "记录"];
  return html
    ? `<span class="keep">${words.map(word => `<span>${word}</span>`).join("")}</span>`
    : words.join("");
}

/** A topic's opening rows, for the posts still on the wall and on this topic. */
function picksOf(file: WallPagesFile, hub: WallHub) {
  const top = WALL_TOPS[hub.key];
  if (!top) return null;
  const read = file.repos ?? { read: STARS_READ, stars: STARS };
  const rows = top.picks.flatMap(pick => {
    const page = file.pages.find(
      item => item.id === pick.id && item.h.includes(hub.key)
    );
    if (!page) return [];
    const repo = pick.repo ? (read.stars[pick.repo] ?? STARS[pick.repo]) : null;
    return [{ pick, page, repo }];
  });
  if (rows.length < 3) return null;
  return { top, rows, read: read.read };
}

/** 「2,483星」, or the fact the author wrote. */
const factOf = (pick: WallPick, repo: { n: number } | null, html = false) =>
  repo
    ? html
      ? `${repo.n.toLocaleString("en-US")}<i>星</i>`
      : `GitHub ${repo.n.toLocaleString("en-US")}星`
    : html
      ? escapeHtml(pick.fact ?? "")
      : (pick.fact ?? "");

const month = (value: string) => {
  const [year, m] = value.split("-").map(Number);
  return `${year}年${m}月`;
};

function pickList(picks: NonNullable<ReturnType<typeof picksOf>>) {
  // When every row is a repository, its last update says more than the date of the post.
  const stars = picks.rows.every(row => row.repo);
  const rows = picks.rows.map(({ pick, page, repo }) => {
    const maker = escapeHtml(page.a || "一位成员");
    return `<li><a href="${projectPath(page)}"><b>${escapeHtml(pick.name)}</b><span class="does">${escapeHtml(pick.does)}</span><span class="maker">${maker}${stars ? "" : `<i>${month(page.d)}</i>`}</span><span class="fact">${factOf(pick, repo, true)}</span>${stars ? `<span class="when">${month(repo!.d)}更新</span>` : ""}</a></li>`;
  });
  return `<ol class="picks${stars ? " stars" : ""}">${rows.join("")}</ol>`;
}

/** How many projects a list page shows; longer lists continue on ?page=2. */
export const PER_PAGE = 120;

function listPage(
  file: WallPagesFile,
  options: {
    path: string;
    crumb: string;
    /** The first half of the heading: 「英语与语言学习」. The second half is madeWithAi(). */
    heading: string;
    title: string;
    lede: string;
    pages: WallPage[];
    number: number;
    except?: string;
    /** What opens the first page of a topic, instead of the plain heading and count. */
    picks?: ReturnType<typeof picksOf>;
  }
) {
  const { pages, number } = options;
  const last = Math.max(1, Math.ceil(pages.length / PER_PAGE));
  const shown = pages.slice((number - 1) * PER_PAGE, number * PER_PAGE);
  const link = (n: number) =>
    n > 1 ? `${options.path}?page=${n}` : options.path;
  const picks = number === 1 ? options.picks : null;
  const lede = picks
    ? escapeHtml(
        picks.top.lede
          .replace("{n}", String(picks.rows.length))
          .replace("{total}", String(pages.length))
      )
    : options.lede;
  // The search result needs the answer, not how the page goes on.
  const description = clip(
    lede.replace(/<[^>]+>/g, "").replace(/再往下是全部[^。]*。/, ""),
    120
  );
  const h1 = picks
    ? `${picks.top.heading}：${picks.top.ask}`
    : `${options.heading}：${madeWithAi(pages.length)}`;
  const source = picks
    ? picks.rows.every(row => row.repo)
      ? `星数和更新时间读自GitHub，${day(picks.read)}`
      : `数字是作者发帖时写的，日期是发帖日期${picks.rows.some(row => row.repo) ? `；星数读自GitHub，${day(picks.read)}` : ""}`
    : `更新于${day(file.asOf)}${last > 1 ? ` · 第${number}页，共${last}页` : ""}`;
  const body = `<main class="wrap">
<nav class="crumbs" aria-label="位置"><a href="/wall">项目墙</a><span>›</span>${escapeHtml(options.crumb)}</nav>
<header class="hero">
<p class="eyebrow">超线性学院 · 成员项目</p>
<h1><span class="keep">${escapeHtml(picks ? picks.top.heading : options.heading)}：</span>${picks ? `<span class="keep">${escapeHtml(picks.top.ask)}</span>` : madeWithAi(pages.length, true)}</h1>
<p class="lede">${lede}<small>${source}</small></p>
</header>
${picks ? pickList(picks) : ""}
${number === 1 ? readingNav(options.path) : ""}
${picks ? `<h2 class="all">全部${pages.length}篇，从新到旧</h2>` : ""}
<ul class="items">${shown.map(item).join("")}</ul>
${last > 1 ? `<nav class="pager" aria-label="翻页">${number > 1 ? `<a class="go" href="${link(number - 1)}">上一页</a>` : "<span></span>"}${number < last ? `<a class="go" href="${link(number + 1)}">下一页</a>` : ""}</nav>` : ""}
<section class="band" style="margin-top:clamp(40px,5vw,64px)"><div class="head"><h2>换个主题看</h2></div>${hubLinks(file, options.except)}</section>
</main>`;
  return layout(
    {
      title: picks
        ? picks.top.title
        : number > 1
          ? `${options.title}（第${number}页）`
          : options.title,
      description,
      path: link(number),
      noindex: number > 1,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: h1,
          url: SITE + link(number),
          description,
          inLanguage: "zh-CN",
          dateModified: file.asOf,
          about: ACADEMY,
          // The rows that answer the heading, in their order; then the whole list.
          ...(picks
            ? {
                mainEntity: {
                  "@type": "ItemList",
                  name: h1,
                  numberOfItems: picks.rows.length,
                  itemListElement: picks.rows.map(
                    ({ pick, page, repo }, index) => ({
                      "@type": "ListItem",
                      position: index + 1,
                      name: pick.name,
                      description: `${pick.does}（${[page.a, factOf(pick, repo)].filter(Boolean).join("，")}）`,
                      url: SITE + projectPath(page),
                    })
                  ),
                },
              }
            : {}),
          [picks ? "hasPart" : "mainEntity"]: {
            "@type": "ItemList",
            numberOfItems: pages.length,
            itemListElement: shown.map((page, index) => ({
              "@type": "ListItem",
              position: (number - 1) * PER_PAGE + index + 1,
              name: scopeOf(page)?.title ?? page.n,
              url: SITE + projectPath(page),
            })),
          },
        },
        breadcrumbs([
          ["项目墙", "/wall"],
          [options.crumb, options.path],
        ]),
      ],
    },
    body
  );
}

export function renderHubPage(file: WallPagesFile, hub: WallHub, number = 1) {
  const pages = file.pages.filter(page => page.h.includes(hub.key));
  return listPage(file, {
    path: hubPath(hub),
    crumb: hub.name,
    heading: hub.name,
    title: `${hub.name}：${pages.length}篇AI项目记录｜超线性学院项目墙`,
    lede: `超线性学院的成员把自己用AI做的东西发在社区里。这一页是其中的${escapeHtml(hub.what)}：共${pages.length}篇记录，按发表时间从新到旧排列。同一件作品可以有多次更新。${hub.key === "paid" ? "付费情况由作者自行标记。" : ""}`,
    pages,
    number,
    except: hub.key,
    picks: picksOf(file, hub),
  });
}

export function renderYearPage(file: WallPagesFile, year: string, number = 1) {
  const pages = file.pages.filter(page => page.d.startsWith(year));
  return listPage(file, {
    path: `/wall/${year}`,
    crumb: `${year}年`,
    heading: `${year}年`,
    title: `${year}年的${pages.length}篇AI项目记录｜超线性学院项目墙`,
    lede: `超线性学院的成员${year}年发在社区里的${pages.length}篇项目记录，按发表时间从新到旧排列，同一件作品可以有多次更新。`,
    pages,
    number,
  });
}

export function renderMissingPage() {
  return layout(
    {
      title: "没有这个项目｜超线性学院项目墙",
      description: "这个地址下没有项目。可以去项目墙看全部。",
      path: "/wall",
      noindex: true,
      jsonLd: [],
    },
    `<main class="wrap"><header class="hero"><p class="eyebrow">超线性学院 · 成员项目</p><h1>这个地址下没有项目。</h1><p class="lede">它可能被作者删掉了，或者地址不对。<a class="go" href="/wall">去项目墙看全部</a></p></header></main>`
  );
}

/** Every address these pages have, for search engines. */
export function renderSitemap(file: WallPagesFile) {
  const urls: [string, string][] = [];
  const groups=collections(file);
  if (groups.size) urls.push(["/wall/makers",file.asOf>reviewed?file.asOf:reviewed]);
  for (const [u,items] of groups) urls.push([collectionPath(u),items[0].d>reviewed?items[0].d:reviewed]);
  for (const hub of WALL_HUBS) {
    const newest = file.pages.find(page => page.h.includes(hub.key));
    if (newest) urls.push([hubPath(hub), newest.d]);
  }
  for (const year of new Set(file.pages.map(page => page.d.slice(0, 4))))
    urls.push([
      `/wall/${year}`,
      file.pages.find(page => page.d.startsWith(year))!.d,
    ]);
  for (const page of file.pages) {
    const changed=projectIndex[page.id]||logNote(page)||(page.u&&groups.has(page.u));
    urls.push([projectPath(page),changed && page.d<reviewed?reviewed:page.d]);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, date]) => `<url><loc>${escapeHtml(SITE + path)}</loc><lastmod>${date}</lastmod></url>`).join("\n")}
</urlset>`;
}

// Current public bylines only. The creator's job, private profile and affiliation
// cannot be inferred from a signup or from the subject of a project.
export function renderMakerPage(file:WallPagesFile, key=""):string|null {
  const groups=collections(file);
  const pages=groups.get(key);
  if ((key && !pages) || !groups.size) return null;
  const path=key ? collectionPath(key) : "/wall/makers";
  const name=pages?.[0].a;
  const heading=pages?`${name}的${pages.length}篇项目记录`:"谁做了这些项目？";
  const shown=(p:WallPage)=>scopeOf(p)?.title??p.n;
  const span=(items:WallPage[])=>items.at(-1)!.d+" 至 "+items[0].d;
  const list=Array.from(groups).sort((a,b)=>b[1][0].d.localeCompare(a[1][0].d)||a[0].localeCompare(b[0]));
  const description=pages
    ? `${span(pages)}，${name}在超线性学院发布过《${clip(shown(pages.at(-1)!),35)}》《${clip(shown(pages[0]),35)}》等记录。每篇都可以回到作者当时的原帖。`
    : `这里收录了${list.length}位在不同日期写过至少三篇公开项目记录的作者。沿着时间往下读，可以看到一件作品后来怎样了，作者又开始做什么。`;
  const terms=new Map<string,number>();
  for(const p of pages??[]) for(const term of projectIndex[p.id]?.terms??[])terms.set(term,(terms.get(term)??0)+1);
  const again=[...terms.entries()].filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const contents=pages
    ? `<section data-evidence="portfolio"><div class="record-reading"><a href="https://city.lizheng.ai/#${key}">到社区地图看${escapeHtml(name!)} ↗</a>
       ${key==="452cd000"?'　<a href="/ideas">立正的讲稿与判断 →</a>':""}
       ${again.length?`<p class="terms">多次出现在原帖中　${again.map(([term,n])=>escapeHtml(term)+"（"+n+"篇）").join(" · ")}</p>`:""}</div>
       <ol class="project-log">${pages.slice().reverse().map(p=>`<li><time datetime="${p.d}">${day(p.d)}</time>
       <a href="${projectPath(p)}">${escapeHtml(shown(p))}</a>
       <p>${escapeHtml(logNote(p)??scopeOf(p)?.note??clip(p.x,125))}</p>
       <p>${p.t.map(escapeHtml).join("　")}${p.c?`　${p.c}条评论`:""}</p></li>`).join("")}</ol></section>`
    : `<ol class="maker-list">${list.map(([id,rows])=>`<li><a href="${collectionPath(id)}"><b>${escapeHtml(rows[0].a)}　·　${rows.length}篇 →</b>
       <p>${span(rows)}</p><p>最早　${escapeHtml(shown(rows.at(-1)!))}</p><p>最近　${escapeHtml(shown(rows[0]))}</p></a></li>`).join("")}</ol>`;
  const items=pages?pages.slice().reverse().map(p=>[shown(p),projectPath(p)]):list.map(([id,rows])=>[rows[0].a,collectionPath(id)]);
  const trail:[string,string][]=[["项目墙","/wall"],["按作者阅读","/wall/makers"]];
  if(name)trail.push([name,path]);
  return layout({
    title:heading+"｜超线性学院项目墙",path,description,
    jsonLd:[breadcrumbs(trail),{"@context":"https://schema.org","@type":"CollectionPage",url:SITE+path,name:heading,description,
      ...(pages?{about:{"@type":"Person",name,url:"https://city.lizheng.ai/#"+key}}:{}),
      mainEntity:{"@type":"ItemList",numberOfItems:items.length,itemListElement:items.map(([name,url],i)=>({"@type":"ListItem",position:i+1,name,url:SITE+url}))}}],
  },`<main class="wrap"><nav class="crumbs"><a href="/wall">项目墙</a>${key?'<a href="/wall/makers">按作者阅读</a>':""}</nav><header class="hero"><p class="eyebrow">超线性学院 · 公开项目</p><h1>${escapeHtml(heading)}</h1><p class="lede">${escapeHtml(description)}</p></header>${contents}</main>`);
}
