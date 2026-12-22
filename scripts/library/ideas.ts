import { ideas } from "../../content/ideas.ts";
import { SEAL } from "../../shared/ask-seal.ts";
import { HOME_OG_IMAGE } from "../../shared/home-og.ts";
import { joinEntry } from "../../shared/join-entry.ts";
import { esc, reviewed } from "../../shared/library/reading.ts";
import { tagAnchors } from "../../shared/outbound.ts";
import { style } from "../reading-pages.ts";

export function renderIdeas() {
  const site = "https://www.lizheng.ai",
    url = site + "/ideas";
  const heading = "立正的八个问题";
  const title = heading + "｜孙煜征谈学习、职业选择、数据与 AI 产品";
  const intro =
    "从 2021 年和 Leon 谈升职的风险，到 2026 年给自己做的问答网站删功能。把孙煜征（课代表立正）在不同年份的发言、讲稿和动手记录放在一起，看看他怎么做决定。";
  const page = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: heading,
    url,
    inLanguage: "zh-CN",
    description: intro,
    dateModified: reviewed,
    about: { "@type": "Person", "@id": site + "/#person", name: "孙煜征" },
    hasPart: ideas.map(({ id, title, periods }) => ({
      "@type": "WebPageElement",
      url: url + "#" + id,
      name: title,
      citation: periods.flatMap(([, , refs]) =>
        refs
          .filter(([href]) => !/^\/(ask|ideas)/.test(href))
          .map(([href, name]) => ({
            "@type": "CreativeWork",
            url: new URL(href, site).href,
            name,
          }))
      ),
    })),
  };
  const no = (i: number) => String(i + 1).padStart(2, "0");
  return tagAnchors(
    `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><link rel="canonical" href="${url}"><meta name="description" content="${intro}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${title}">
<meta property="og:description" content="${intro}"><meta property="og:image" content="${HOME_OG_IMAGE.zh}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.jpg"><link rel="stylesheet" href="/fonts/serif.css">
<style>${style}
article h3{font:600 15px/1.6 system-ui;color:var(--green);margin:28px 0 6px}
article p{margin-top:6px}.refs{margin-top:9px}article small{margin-bottom:9px}.refs a{border-bottom:1px solid #11663733}
</style><script type="application/ld+json">${JSON.stringify(page).replace(/</g, "\\u003c")}</script>
<script defer src="/_vercel/insights/script.js"></script></head>
<body><header><div class="wrap"><div class="bar"><a class="logo" href="/">${SEAL}孙煜征</a>
<nav><a href="/guests">访谈</a><a href="/decks">讲稿</a><a href="/wall">项目墙</a>${joinEntry()}</nav></div>
<div class="hero"><small>2021 — 2026　/　对谈与实践</small><h1>${heading}</h1><p>${intro}</p></div></div></header>
<main class="wrap"><div class="layout">
<aside><nav aria-label="本页目录"><small>从哪一题读起</small>${ideas.map(({ id, name }, i) => `<a href="#${id}"><i>${no(i)}</i>${name}</a>`).join("")}</nav></aside>
<article>${ideas.map(({ id, name, title, periods }, i) => `<section id="${id}" data-evidence="idea"><small>${no(i)}　/　${name}</small><h2>${esc(title)}</h2>${periods.map(([date, text, refs]) => `<h3>${esc(date)}</h3><p>${esc(text)}</p><div class="refs">${refs.map(([href, label]) => `<a href="${esc(href)}">${esc(label)} ${href.startsWith("/") ? "→" : "↗"}</a>`).join("")}</div>`).join("")}</section>`).join("")}
<div class="try"><small>关于材料</small><p>以上是对原材料的整理。节目时间以标出的版本为准。问问立正的回答由 AI 生成，引用立正的原话请回到发言和讲稿。</p></div></article></div></main>
<footer><div class="wrap"><nav><a href="/about">关于立正</a><a href="/topics">按问题阅读</a><a href="/wall/makers">社区作者</a><a href="https://github.com/sunyuzheng/lizheng-open-context">Open Context ↗</a></nav></div></footer>
</body></html>`,
    "ideas"
  );
}
