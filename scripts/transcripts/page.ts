/**
 * One conversation, whole, on one page: watch and read side by side. Static HTML, so every word is in
 * the first response. A click on any time plays the video from there, on this page.
 */
import fs from "node:fs";
import path from "node:path";
import { SEAL } from "../../shared/ask-seal.ts";
import { JOIN_STYLE, joinEntry } from "../../shared/join-entry.ts";
import { pageKey, tagAnchors } from "../../shared/outbound.ts";
import { guestAskLink, guestIntro, type GuestProfile } from "../../shared/guest-data.ts";
import { englishEditions, hasEnglishEdition } from "../../shared/english-guests.ts";
import { guestSchemaType } from "../../shared/guest-identity.ts";
import { chapterUrl } from "../../shared/guest-episode-notes.ts";
import { fitDescription, fitTitle } from "../../shared/search-text.ts";
import { sectionsOf, type Section, type Turn } from "./text.ts";
import type { TranscriptPage } from "./plan.ts";

const SITE = "https://www.lizheng.ai";
/** The day the reading copies went up; a programme published later counts from its own day. */
const RELEASED = "2026-12-27";
const PERSON = { "@type": "Person", "@id": `${SITE}/#person`, name: "Yuzheng Sun", alternateName: ["孙煜征", "立正", "课代表立正"], url: `${SITE}/` };

const e = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const clock = (s: number) => {
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};
const chineseDate = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${y}年${m}月${d}日`; };
const count = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, "")}万字` : `${Math.round(n / 100) * 100}字`);
const day = (page: TranscriptPage) => (page.episode.publishedAt ?? "").slice(0, 10);
export const modified = (page: TranscriptPage) => (day(page) > RELEASED ? day(page) : RELEASED);

const STYLE = `
:root{--paper:#fbf9f5;--ink:#141714;--ink-2:#2f332e;--muted:#6b6e67;--rule:#e6e0d4;--green:#238343;--green-text:#1c6b37;--forest:#0f3d23;--forest-2:#0b2f1b;--on:#f8f1e4;--on-2:rgb(248 241 228/.8);--on-3:rgb(248 241 228/.62);--serif:"Noto Serif SC","Songti SC","STSong",serif;--sans:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color-scheme:light}
/* English words take English faces: the Chinese ones set an apostrophe a full character wide. */
[lang=en]{--serif:"Source Serif 4 Variable","Source Serif 4",Georgia,"Noto Serif SC",serif;--sans:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}div[lang=en]{font-family:var(--sans)}html[lang=en] body{line-height:1.75}html[lang=en] h1{font-weight:700}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-padding-top:24px}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.9 var(--sans);-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}h1,h2,p,ol,figure{margin:0;padding:0}ol{list-style:none}button{font:inherit;color:inherit;cursor:pointer}
:focus-visible{outline:2px solid var(--green);outline-offset:3px;border-radius:3px}
.skip{position:absolute;left:-9999px}.skip:focus{left:16px;top:12px;z-index:9;padding:8px 12px;background:var(--on);color:var(--forest)}
.wrap{width:min(1120px,90%);margin:auto}
header{background:linear-gradient(180deg,var(--forest),var(--forest-2));color:var(--on)}
.bar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:22px;font-size:14px}
.brand{display:inline-flex;align-items:center;gap:10px;font:700 16px/1 var(--serif);letter-spacing:.06em}.brand svg{width:38px;height:auto;fill:var(--on)}
.bar nav{display:flex;gap:20px;color:var(--on-2)}.bar nav a:hover{color:var(--on)}
${JOIN_STYLE}
.head{padding:clamp(34px,5vw,64px) 0 clamp(32px,4.4vw,54px)}
.kicker{font-size:14px;color:var(--on-3)}.kicker>*+*::before{content:"·";margin:0 8px}
h1{margin-top:12px;max-width:21em;font:900 clamp(27px,3.7vw,42px)/1.36 var(--serif);text-wrap:balance}h1 span{display:inline-block}h1 small{display:block;margin-top:10px;font:600 clamp(16px,1.6vw,19px)/1.6 var(--sans);color:var(--on-2)}
.who{margin-top:16px;max-width:44em;font-size:16px;line-height:1.75;color:var(--on-2)}
.who a{color:var(--on);font-weight:600;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
.grid{display:grid;grid-template-columns:minmax(0,340px) minmax(0,700px);justify-content:space-between;gap:0 56px;padding:44px 0 72px}
.side{position:sticky;top:24px;align-self:start;max-height:calc(100vh - 48px);display:flex;flex-direction:column}
.player{position:relative;flex:none;aspect-ratio:16/9;overflow:hidden;border-radius:10px;background:#0b2f1b}
.player img,.player iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover}
.player a{position:absolute;inset:0;display:flex;align-items:flex-end;padding:12px}
.player a span{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:99px;background:rgb(11 47 27/.92);color:var(--on);font:600 15px/1.2 var(--sans)}
.player a:hover span{background:var(--green)}
.toc{margin-top:18px;overflow:auto;overscroll-behavior:contain;font-size:14.5px;line-height:1.6}
.toc a{display:grid;grid-template-columns:4em 1fr;gap:10px;padding:7px 0;color:var(--muted)}.toc a:hover,.toc a[aria-current]{color:var(--green-text)}.toc a[aria-current]{font-weight:600}
time,.t{font-variant-numeric:tabular-nums}
.brief{padding-bottom:34px;border-bottom:1px solid var(--rule)}
.brief p+p{margin-top:12px}.brief p{white-space:pre-line;color:var(--ink-2)}
details.toc-m{display:none}
section{padding-top:44px}
h2{font:700 clamp(21px,2.1vw,25px)/1.5 var(--serif);text-wrap:pretty}
h2+.t{display:inline-block;margin-top:4px}
.t{font-size:14px;color:var(--green-text)}.t:hover{text-decoration:underline;text-underline-offset:3px}
.turn{margin-top:24px}
.voices{margin:28px 0 -8px;font-size:14.5px;line-height:1.7;color:var(--muted)}
.by{display:flex;align-items:baseline;gap:10px;font-size:14.5px;line-height:1.6}
.by b{color:var(--ink)}.guest .by b{color:var(--green-text)}.by i{font-style:normal;color:var(--muted)}
.turn p{margin-top:6px;color:var(--ink-2);overflow-wrap:anywhere}.turn p+p{margin-top:14px}
.about{margin-top:56px;padding:20px 22px;background:#f3efe6;font-size:15px;line-height:1.85;color:var(--ink-2)}
.more{margin-top:44px;padding-top:26px;border-top:2px solid var(--ink)}
.more li{border-bottom:1px solid var(--rule)}.more li a{display:grid;grid-template-columns:6.4em 1fr;gap:14px;padding:14px 0}.more li b{font-weight:600}.more li a:hover b{color:var(--green-text)}.more li time{color:var(--muted);font-size:14.5px}
.links{display:flex;flex-wrap:wrap;gap:8px 24px;margin-top:22px;color:var(--green-text)}.links a{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
footer{border-top:1px solid var(--rule);font-size:14px;color:var(--muted)}footer nav{display:flex;flex-wrap:wrap;gap:8px 22px;padding:24px 0 40px}footer a:hover{color:var(--green-text)}
@media(max-width:900px){.grid{display:block;padding-top:24px}.side{position:static;max-height:none}.side .toc{display:none}.side.on{position:sticky;top:0;z-index:5;margin:0 -5.6%;}.side.on .player{border-radius:0}.brief{padding-top:24px}html.playing{scroll-padding-top:calc(56vw + 16px)}
details.toc-m{display:block;padding:14px 0;border-bottom:1px solid var(--rule)}details.toc-m summary{font-weight:600;color:var(--green-text);cursor:pointer;min-height:32px}.toc-m .toc{margin-top:6px;font-size:16px}.toc-m .toc a{padding:9px 0}section{padding-top:36px}}
@media(max-width:640px){.bar nav a.wide{display:none}.more li a{grid-template-columns:1fr;gap:2px}}
@media print{header nav,.side,.toc-m,.links,footer{display:none}.grid{display:block}}
`.trim();

/** Any time on the page plays here. Without this script the same links open the video on YouTube. */
const SCRIPT = `
(function(){var side=document.querySelector(".side"),box=document.querySelector(".player");
document.addEventListener("click",function(ev){if(ev.defaultPrevented||ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
var a=ev.target.closest&&ev.target.closest("a[data-at]");if(!a)return;ev.preventDefault();
var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+box.dataset.video+"?autoplay=1&playsinline=1&rel=0&start="+a.dataset.at;
f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.title=box.dataset.title;f.referrerPolicy="strict-origin-when-cross-origin";
box.replaceChildren(f);side.classList.add("on");document.documentElement.classList.add("playing");});
var links=[].slice.call(document.querySelectorAll(".side .toc a"));if(!links.length||!window.IntersectionObserver)return;
var seen=new IntersectionObserver(function(rows){rows.forEach(function(r){if(!r.isIntersecting)return;links.forEach(function(l){var on=l.hash==="#"+r.target.id;if(on){l.setAttribute("aria-current","true");var b=l.parentNode.parentNode;b.scrollTop=l.offsetTop-b.offsetTop-b.clientHeight/3}else l.removeAttribute("aria-current")})})},{rootMargin:"-10% 0px -80%"});
document.querySelectorAll("section[id]").forEach(function(s){seen.observe(s)});})();
`.trim();

/** A title breaks after its own marks, never inside a word; what follows "｜" is a second, quieter line. */
function heading(title: string): string {
  const [main, ...rest] = title.split(/\s*[｜|]\s*/u).filter(Boolean);
  const phrases = main.split(/(?<=[，。？！：；、?!…—]["”」）]?)(?!["”」）])/u)
    .map(part => ([...part].length <= 16 ? `<span>${e(part)}</span>` : e(part))).join("");
  return phrases + (rest.length ? `<small>${rest.map(e).join("　")}</small>` : "");
}

const COPY = {
  zh: {
    kicker: "访谈全文", english: "英文访谈全文", from: (at: string) => `从${at}开始播放`, unknown: "未确认说话人", host: "立正",
    hosted: "主持：立正。", home: "孙煜征 · 课代表立正，回到首页", brand: "孙煜征", all: "全部嘉宾", topics: "按问题阅读", skip: "跳到正文",
    nav: "访谈", play: "边看边读", chapters: "章节", chapterCount: (n: number) => `${n}个章节`, others: (name: string) => `和${name}的其他对谈`,
    profile: (name: string) => `${name}的嘉宾页`, ask: "在问问立正里接着问", twin: "Read this conversation in English", more: "更多",
    crumbs: ["立正", "嘉宾与对谈"], comma: "，", semicolon: "；", list: "、",
  },
  en: {
    kicker: "Full transcript", english: "Full transcript", from: (at: string) => `Play from ${at}`, unknown: "Speaker not confirmed", host: "Yuzheng Sun",
    hosted: "Interviewed by Yuzheng Sun.", home: "Yuzheng Sun, home", brand: "Yuzheng Sun", all: "All guests", topics: "", skip: "Skip to the transcript",
    nav: "Interviews", play: "Watch as you read", chapters: "Chapters", chapterCount: (n: number) => `${n} chapters`, others: (name: string) => `More conversations with ${name}`,
    profile: (name: string) => `About ${name}`, ask: "Ask Lizheng a follow-up", twin: "读这期的中文全文", more: "More",
    crumbs: ["Yuzheng Sun", "Guests"], comma: ", ", semicolon: "; ", list: " and ",
  },
};
const HAN = /\p{Script=Han}/u;
const nameOf = (guest: GuestProfile, lang: "en" | "zh") => (lang === "en" && guest.guest_en_name) || guest.guest_name;
const homeOf = (guest: GuestProfile, lang: "en" | "zh") =>
  `${lang === "en" && hasEnglishEdition(guest.slug) ? "/en" : ""}/guests/${guest.slug}`;
const longDate = (iso: string, lang: "en" | "zh") => lang === "zh" ? chineseDate(iso)
  : new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const wordCount = (page: TranscriptPage) => {
  if (page.spoken === "zh") return count(page.letters);
  const words = page.transcript.lines.reduce((sum, line) => sum + (line[2].match(/[\p{L}\p{N}'’]+/gu)?.length ?? 0), 0);
  const round = Math.max(100, Math.round(words / 100) * 100).toLocaleString("en-US");
  return page.lang === "en" ? `${round} words` : `${round}个英文词`;
};

const personLink = (guest: GuestProfile, lang: "en" | "zh") => {
  // The catalog's line about a guest is Chinese; an English page uses the edition's own or none.
  const intro = lang === "en" ? englishEditions[guest.slug]?.about ?? "" : guestIntro(guest);
  return `<a href="${homeOf(guest, lang)}">${e(nameOf(guest, lang))}</a>${intro && !(lang === "en" && HAN.test(intro)) ? `${COPY[lang].comma}${e(intro)}` : ""}`;
};

function time(page: TranscriptPage, seconds: number): string {
  return `<a class="t" data-at="${seconds}" href="${e(chapterUrl(page.episode.url, seconds))}" target="_blank" rel="noopener" aria-label="${COPY[page.lang].from(clock(seconds))}">${clock(seconds)}</a>`;
}

/** How far the voice match got: every line's speaker is worth marking, only a few are known, or none is. */
function speakers(sections: Section[]): "most" | "few" | "none" {
  const turns = sections.flatMap(section => section.turns);
  const said = (list: Turn[]) => list.reduce((sum, turn) => sum + turn.paragraphs.join("").length, 0);
  const known = turns.filter(turn => turn.speaker);
  return !known.length ? "none" : said(known) * 2 < said(turns) ? "few" : "most";
}

function body(page: TranscriptPage, sections: Section[]): string {
  const known = speakers(sections);
  const copy = COPY[page.lang];
  return sections.map(({ chapter, turns }) => {
    const heading = chapter ? `<h2${page.spoken === "en" && page.lang === "zh" ? ' lang="zh-CN"' : ""}>${e(chapter.title)}</h2>\n` : "";
    return `<section${chapter ? ` id="t${chapter.seconds}"` : ""}>${heading}${turns.map(turn => {
      const host = turn.speaker === "立正";
      const who = turn.speaker ? `<b>${e(host ? copy.host : turn.speaker)}</b>` : known === "most" ? `<i>${copy.unknown}</i>` : "";
      return `<div class="turn${turn.speaker && !host ? " guest" : ""}"><div class="by">${who}${time(page, turn.seconds)}</div>${turn.paragraphs.map(text => `<p>${e(text)}</p>`).join("")}</div>`;
    }).join("\n")}</section>`;
  }).join("\n");
}

/** Said before the first line, where a reader would otherwise wonder whose words these are. */
function voices(page: TranscriptPage, sections: Section[]): string {
  const known = speakers(sections);
  if (known === "most") return "";
  const text = page.lang === "en"
    ? (known === "few" ? "Most lines in this one couldn’t be matched to a voice. Those show only the time." : "This one doesn’t say who is speaking.")
    : (known === "few" ? "这一期大部分话没能确认是谁说的，这些地方只写了时间。" : "这一期没有标出每句话是谁说的。");
  return `<p class="voices">${text}</p>`;
}

function note(page: TranscriptPage, sections: Section[]): string {
  const known = speakers(sections);
  const reviewed = page.transcript.transcript_quality === "ai-text-reviewed";
  if (page.lang === "en") {
    return [
      reviewed ? "This text comes from the video’s captions, which were checked with AI." : "This text comes from the video’s captions, which haven’t been checked. Some words may have been misheard.",
      "Paragraph breaks were added by software, and spoken phrasing is left as it was.",
      known === "most" ? "Speakers were identified by comparing voices. A word or two of interjection may appear under the previous speaker." : "",
      "Before you quote a line, click the time beside it and listen.",
    ].filter(Boolean).join(" ");
  }
  return [
    reviewed
      ? "这份文字稿来自节目字幕，字幕由AI校对过。标点和分段是程序加的，口头语也照原样保留。"
      : "这份文字稿来自节目字幕，还没有校对过。标点和分段是程序加的，难免有听错的字。",
    known === "most" ? "说话人根据声音比对标出，一两个字的插话可能归在上一位名下。" : "",
    "要引用，请点旁边的时间，听一遍原声。",
  ].join("");
}

export function renderTranscript(page: TranscriptPage, siblings: TranscriptPage[]): string {
  const { guest, episode, lang } = page;
  const copy = COPY[lang];
  const url = SITE + page.path;
  const people = [guest, ...page.others];
  const names = people.map(person => nameOf(person, lang)).join(copy.list);
  const chapters = episode.notes?.chapters ?? [];
  const summary = episode.notes?.summary ?? [];
  const sections = sectionsOf(page.transcript.lines, chapters);
  const listed = sections.flatMap(section => section.chapter ?? []);
  const date = day(page);
  const inLanguage = page.spoken === "en" ? "en" : "zh-CN";
  const title = fitTitle(lang === "en"
    ? [`${episode.title} | ${names}, full transcript`, `${episode.title} | ${names}`, episode.title]
    : [`${episode.title}｜${names}访谈全文`, `${episode.title}｜访谈全文`, episode.title]);
  const description = fitDescription(summary[0]?.replace(/\s*\n\s*/gu, " ") || (lang === "en"
    ? `Full transcript of Yuzheng Sun’s conversation with ${names}: ${episode.title}`
    : `${names}和课代表立正的对谈《${episode.title}》，全文${wordCount(page)}，可以边听边读。`));
  const toc = listed.length > 1
    ? `<ol>${listed.map(chapter => `<li><a href="#t${chapter.seconds}"><span class="t">${chapter.time}</span><span>${e(chapter.title)}</span></a></li>`).join("")}</ol>` : "";
  const image = new URL(episode.thumbnailUrl, SITE).href;
  const last = page.transcript.lines[page.transcript.lines.length - 1]?.[0] ?? 0;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article", "@id": `${url}#article`, url, headline: episode.title, description, inLanguage,
        ...(date ? { datePublished: date } : {}), dateModified: modified(page), image, isAccessibleForFree: true,
        author: PERSON, publisher: { "@id": PERSON["@id"] }, mainEntityOfPage: url,
        about: people.map(person => ({ "@type": guestSchemaType(person), name: nameOf(person, lang), url: SITE + homeOf(person, lang) })),
        video: { "@id": `${url}#video` }, isPartOf: { "@id": `${SITE}/#website` },
      },
      {
        "@type": "VideoObject", "@id": `${url}#video`, name: episode.title, description, thumbnailUrl: image,
        ...(episode.publishedAt ? { uploadDate: episode.publishedAt } : {}),
        embedUrl: `https://www.youtube.com/embed/${page.videoId}`, url: episode.url,
        ...(listed.length > 1 ? { hasPart: listed.map((chapter, i) => ({
          "@type": "Clip", name: chapter.title, startOffset: chapter.seconds,
          endOffset: listed[i + 1]?.seconds ?? Math.max(Math.ceil(last), chapter.seconds + 1), url: `${url}#t${chapter.seconds}`,
        })) } : {}),
      },
      {
        "@type": "BreadcrumbList", itemListElement: [[copy.crumbs[0], lang === "en" ? "/en" : "/"], [copy.crumbs[1], "/guests"], [nameOf(guest, lang), homeOf(guest, lang)], [episode.title, page.path]]
          .map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + href })),
      },
    ],
  };
  const others = siblings.filter(other => other !== page && other.path !== page.twin).slice(0, 6);
  const twins = page.twin ? [[lang, page.path], [lang === "en" ? "zh" : "en", page.twin]] : [];
  const alternates = twins.map(([code, href]) => `<link rel="alternate" hreflang="${code === "zh" ? "zh-CN" : "en"}" href="${SITE}${href}">`)
    .concat(twins.filter(([code]) => code === "zh").map(([, href]) => `<link rel="alternate" hreflang="x-default" href="${SITE}${href}">`)).join("");
  return tagAnchors(`<!doctype html>
<html lang="${lang === "en" ? "en" : "zh-CN"}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
<link rel="canonical" href="${url}">${alternates}
<meta name="robots" content="${page.indexed ? "index, follow, max-snippet:-1, max-image-preview:large" : "noindex, follow"}">
<meta property="og:type" content="article"><meta property="og:site_name" content="立正 · Yuzheng Sun"><meta property="og:locale" content="${lang === "en" ? "en_US" : "zh_CN"}">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${e(image)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(description)}"><meta name="twitter:image" content="${e(image)}">
<meta name="theme-color" content="#0f3d23"><link rel="icon" href="/favicon.jpg"><link rel="apple-touch-icon" href="/apple-touch-icon.jpg">
<link rel="preload" as="style" href="/fonts/serif.css" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="/fonts/serif.css"></noscript>
<style>${STYLE}</style>
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
<a class="skip" href="#main">${copy.skip}</a>
<header><div class="wrap">
<div class="bar"><a class="brand" href="${lang === "en" ? "/en" : "/"}" aria-label="${copy.home}">${SEAL}<span>${copy.brand}</span></a><nav aria-label="${copy.nav}"><a href="/guests">${copy.all}</a>${copy.topics && `<a class="wide" href="/topics">${copy.topics}</a>`}${lang === "zh" ? joinEntry() : ""}</nav></div>
<div class="head"><p class="kicker"><span>${page.spoken === "en" ? copy.english : copy.kicker}</span>${date ? `<time datetime="${date}">${longDate(date, lang)}</time>` : ""}<span>${wordCount(page)}</span></p>
<h1>${heading(episode.title)}</h1>
<p class="who">${people.map(person => personLink(person, lang)).join(copy.semicolon)}${lang === "en" ? ". " : "。"}${copy.hosted}</p></div>
</div></header>
<main id="main" class="wrap grid">
<div class="side"><div class="player" data-video="${page.videoId}" data-title="${e(episode.title)}"><img src="${e(episode.thumbnailUrl)}" alt="" width="640" height="360"><a data-at="0" href="${e(episode.url)}" target="_blank" rel="noopener"><span>▶\uFE0E ${copy.play}</span></a></div>${toc && `<nav class="toc" aria-label="${copy.chapters}">${toc}</nav>`}</div>
<article>
${summary.length ? `<div class="brief">${summary.map(text => `<p>${e(text)}</p>`).join("")}</div>` : ""}
${toc && `<details class="toc-m"><summary>${copy.chapterCount(listed.length)}</summary><nav class="toc" aria-label="${copy.chapters}">${toc}</nav></details>`}
${voices(page, sections)}<div${inLanguage === "en" && lang === "zh" ? ' lang="en"' : ""}>${body(page, sections)}</div>
<p class="about">${note(page, sections)}</p>
<div class="more">${others.length ? `<h2>${e(copy.others(nameOf(guest, lang)))}</h2><ol>${others.map(other => `<li><a href="${other.path}"><time>${day(other).replaceAll("-", ".")}</time><b>${e(other.episode.title)}</b></a></li>`).join("")}</ol>` : ""}
<p class="links">${page.twin ? `<a href="${page.twin}" hreflang="${lang === "en" ? "zh-CN" : "en"}" lang="${lang === "en" ? "zh-CN" : "en"}">${copy.twin}</a>` : ""}<a href="${homeOf(guest, lang)}">${e(copy.profile(nameOf(guest, lang)))}</a><a href="${e(guestAskLink(guest))}">${copy.ask}</a><a href="/guests">${copy.all}</a></p></div>
</article>
</main>
<footer><div class="wrap"><nav aria-label="${copy.more}">${lang === "en"
    ? '<a href="/en/about">About Yuzheng Sun</a><a href="/guests">All guests</a><a href="/en/courses">Courses</a><a href="/en">lizheng.ai</a>'
    : '<a href="/about">关于孙煜征</a><a href="/guests">全部嘉宾</a><a href="/topics">按问题阅读</a><a href="/courses">课程</a><a href="/">lizheng.ai</a>'}</nav></div></footer>
<script>${SCRIPT}</script>
</body>
</html>
`, pageKey(page.path));
}

export function writeTranscripts(dist: string, pages: TranscriptPage[]): void {
  for (const page of pages) {
    const siblings = pages.filter(other => other.indexed && other.guest.slug === page.guest.slug && other.lang === page.lang)
      .sort((a, b) => day(b).localeCompare(day(a)));
    const folder = path.join(dist, ...page.path.split("/").filter(Boolean));
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "index.html"), renderTranscript(page, siblings));
  }
}
