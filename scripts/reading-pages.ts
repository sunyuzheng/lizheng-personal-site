import { guides } from "../content/reading.ts";
import { READING, readingDate, questions, topics, topicIds, topicLink, type Topic } from "../shared/reading.ts";
import { SEAL } from "../shared/ask-seal.ts";
import { HOME_OG_IMAGE } from "../shared/home-og.ts";
import { JOIN_STYLE, joinEntry } from "../shared/join-entry.ts";
import { tagAnchors } from "../shared/outbound.ts";

const site = "https://www.lizheng.ai";
const section = "按问题阅读";
const e = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const n = (i: number) => String(i + 1).padStart(2, "0");
const to = (href: string, label: string) =>
  `<a href="${e(href)}">${e(label)}<span aria-hidden="true"> ${href.startsWith("https://") ? "↗" : "→"}</span></a>`;
export const readingSitemap = [
  {loc: site + READING, lastmod: readingDate()},
  ...topicIds.map(id => ({loc: site + topicLink(id).href, lastmod: readingDate(id)})),
];

export const style = `
:root{--paper:#fbf9f5;--ink:#18201a;--b:#dedfd5;--soft:#626b63;--green:#116637;--serif:"Noto Serif SC","Songti SC","STSong",serif}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.86 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
a:hover,a:focus-visible{text-decoration:underline;text-underline-offset:.28em}
:focus-visible{outline:2px solid currentColor;outline-offset:4px}
header,footer{background:#092619;color:#faf5e7}
.wrap{max-width:1110px;width:90%;margin:auto}
.bar,.bar nav,.logo,.refs,footer nav{display:flex;align-items:center;gap:24px;flex-wrap:wrap}
.bar{justify-content:space-between;min-height:88px;font-size:15px;border-bottom:1px solid #ffffff30}
.logo{gap:10px;font:bold 18px var(--serif)}
.logo svg{fill:currentColor;width:44px}
h1,h2,p,ol{margin:0;padding:0}
h1,h2{font:900 clamp(23px,2.4vw,31px)/1.42 var(--serif);text-wrap:pretty}
h1{font-size:clamp(34px,4.4vw,56px);max-width:15em;text-wrap:balance;letter-spacing:.015em}
.hero{padding:clamp(42px,6vw,78px) 0 clamp(52px,6vw,80px)}
.hero p{max-width:38em;margin-top:20px;color:#e0e7de;font-size:clamp(17px,1.65vw,20px)}
small{display:block;color:var(--green);font-size:14px;letter-spacing:.05em;font-weight:600}
.hero small{color:#a3d9b5;margin-bottom:16px}
ol{list-style:none}
.entries li+li,article section+section{border-top:1px solid var(--b)}
.entries a{display:grid;grid-template-columns:15% 1fr 26px;gap:20px;align-items:baseline;padding:38px 0}
.entries a:hover,.entries a:focus-visible{text-decoration:none;color:var(--green)}
.entries p{margin-top:10px;color:var(--soft);max-width:42em;font-size:16px}
.entries .arrow{font-size:25px;color:var(--green)}
.layout{display:grid;grid-template-columns:26% minmax(0,700px);gap:6%;padding:12px 0 60px}
aside nav{position:sticky;top:32px;margin-top:44px;font-size:14px;line-height:1.65}
aside a{display:flex;gap:11px;margin:17px 0;color:#435248}
aside i{font:italic 16px Georgia;color:var(--green)}
article section{padding:42px 0;scroll-margin-top:10px}
article p{margin-top:16px;font-size:18px}
.rehearse{margin-top:20px;padding:16px 20px;background:#edf0e6}
.rehearse summary{color:var(--green);font-weight:600;cursor:pointer}
.rehearse p{margin-top:10px;font-size:16px}
.refs{gap:8px 23px;margin-top:18px;color:var(--green);font-size:15px;line-height:1.7}
.refs a{padding:3px 0}
.try{background:#edf0e6;padding:28px 30px;margin-bottom:40px;border-left:3px solid var(--green)}
.try p{margin:6px 0 0;font-family:var(--serif);font-weight:700}
.ask p{margin:6px 0 14px;color:var(--soft);font-size:14px}
.ask a{display:block;border-top:1px solid var(--b);padding:12px 0;color:var(--green)}
.next{padding:42px 0 10px}
.next h2{margin-top:10px;color:var(--green)}
footer nav{padding:34px 0;font-size:15px}
@media(max-width:800px){
 .wrap{width:88%}.bar{min-height:70px}.bar nav{gap:16px;font-size:14px}.logo{gap:5px}.logo svg{width:34px}
 .layout{display:block;padding-top:0}aside{display:none}article section{padding:32px 0}article p{font-size:17px}.try{padding:20px}
 .entries a{display:block;position:relative;padding:25px 0}.entries h2{margin-top:7px}.entries .arrow{position:absolute;top:15px;right:0}
 .hero{padding:36px 0 42px}.hero p{margin-top:14px}
}
${JOIN_STYLE}
@media(max-width:420px){.bar,.bar nav{gap:12px}.bar a{font-size:14px}.bar nav a:nth-last-child(2){display:none}}
`;

function body(id: Topic) {
  const guide = guides[id];
  return `<div class="layout">
<aside><nav aria-label="本页目录"><small>这一页</small>${guide.sections.map((s,i) => `<a href="#part-${i+1}"><i>${n(i)}</i>${e(s.title)}</a>`).join("")}<a href="#questions">相关问答 ↓</a></nav></aside>
<article>
${guide.sections.map((s,i) => `<section id="part-${i+1}"><h2>${e(s.title)}</h2><p>${e(s.text)}</p>${s.exercise ? `<details class="rehearse"><summary>${e(s.exercise[0])}</summary><p>${e(s.exercise[1])}</p></details>` : ""}<div class="refs">${s.sources.map(([href,name])=>to(href,name)).join("")}</div></section>`).join("\n")}
<div class="try"><small>不妨一试</small><p>${e(guide.try)}</p></div>
<div class="ask" id="questions"><h2>问问立正</h2><p>以下是公开问答。回答由AI根据所列资料整理。</p>${questions[id].map(q=>to(q.href,q.title)).join("")}${to("/ask","浏览全部问答")}</div>
<div class="next"><small>接下来读</small><h2>${to(topicLink(guide.next).href,topicLink(guide.next).title)}</h2></div>
</article></div>`;
}

export function renderReading(id?: Topic): string {
  const url = site + (id ? topicLink(id).href : READING);
  const heading = id ? topics[id][1] : section;
  const intro = id ? guides[id].intro : "一个小工具卖出了第一份，第二个买家从哪里来？同时开十几个编程窗口，谁来决定下一步？从立正的讲稿和对谈读起，再看超线性学院的成员自己动手做了以后，遇到了什么。";
  const title = heading + "｜课代表立正";
  const items = id ? guides[id].sections.flatMap(s=>s.sources) : topicIds.map(k => [topicLink(k).href, topics[k][1]]);
  const page = {
    "@context":"https://schema.org", "@type":"CollectionPage", url, name:heading, description:intro,
    inLanguage:"zh-CN", dateModified:readingDate(id), publisher:{"@id":site+"/#person", "@type":"Person",name:"孙煜征"}, isPartOf:{"@id":site+"/#website"},
    about:id ? topics[id][0] : "立正的讲稿、对谈与超线性学院项目",
    mainEntity:{"@type":"ItemList",itemListElement:items.map(([href,label],i) => ({
      "@type":"ListItem", position:i+1, url:new URL(href,site).href, name:label,
    }))},
    breadcrumb:{"@type":"BreadcrumbList",itemListElement:[["立正","/"],[section,READING],...(id?[[heading,topicLink(id).href]]:[])]
      .map(([name,path],i) => ({"@type":"ListItem",position:i+1,name,item:site+path}))},
  };
  const index = () => `<ol class="entries">${topicIds.map((k,i)=>`<li><a href="${topicLink(k).href}"><small>${n(i)}　${topics[k][0]}</small><div><h2>${e(topics[k][1])}</h2><p>${e(guides[k].intro)}</p></div><span class="arrow" aria-hidden="true">→</span></a></li>`).join("")}</ol>`;
  return tagAnchors(`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title><link rel="canonical" href="${url}"><meta name="description" content="${e(intro)}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(intro)}"><meta property="og:image" content="${HOME_OG_IMAGE.zh}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.jpg"><link rel="stylesheet" href="/fonts/serif.css"><style>${style}</style>
<script type="application/ld+json">${JSON.stringify(page).replace(/</g,"\\u003c")}</script>
<script defer src="/_vercel/insights/script.js"></script></head>
<body><header><div class="wrap"><div class="bar"><a class="logo" href="/">${SEAL}孙煜征</a>
<nav>${id ? '<a href="/topics">按问题阅读</a>' : '<a href="/guests">访谈</a>'}<a href="/wall">项目墙</a><a href="/ask">问问立正</a>${joinEntry()}</nav></div>
<div class="hero"><small>${id ? topics[id][0]+"　/　材料导读" : "课代表立正　/　超线性学院"}</small><h1>${e(heading)}</h1><p>${e(intro)}</p></div></div></header>
<main class="wrap">${id ? body(id) : index()}</main>
<footer><div class="wrap"><nav><a href="/about">关于孙煜征</a><a href="/ideas">立正的八个问题</a><a href="/topics">按问题阅读</a><a href="/guests">全部访谈</a><a href="/decks">公开课件</a><a href="/wall">项目墙</a><a href="https://github.com/sunyuzheng/lizheng-open-context">Open Context ↗</a></nav></div></footer>
</body></html>`, "topics");
}
