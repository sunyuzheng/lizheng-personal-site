import { guestAppearances } from "../guest-appearances-snapshot.js";
import { revisions } from "./revisions.generated.js";
import { prompts } from "./prompts.generated.js";
import { comparisons } from "./comparisons.js";
import { askVideoId } from "../ask-reading-url.js";
import { peersByQuestion } from "./neighbors.generated.js";
import { sourceIndex, type Entry } from "./sources.generated.js";
import { decisionFor, decisionHtml, esc, questionLabel } from "./reading.js";

export function sourceKey(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.password || u.username || u.port)
      return "";
    const video = askVideoId(u);
    if (video) return "yt:" + video;
    if (
      ![
        "www.superlinear.academy",
        "www.lizheng.ai",
        "www.statsig.com",
        "www.xiaoyuzhoufm.com",
        "ai-builders.com",
        "chineseradioseattle.com",
        "stay.superlinear.academy",
      ].includes(u.hostname)
    )
      return "";
    return u.hostname + decodeURIComponent(u.pathname.replace(/\/+$/, ""));
  } catch {
    return "";
  }
}
const appearances = new Map(guestAppearances.map(a => [sourceKey(a.href), a]));
function locate(raw: string) {
  const item = sourceIndex[sourceKey(raw)];
  if (!item) return;
  const work = item.alias ? sourceIndex[item.alias] : item;
  if (!work) return;
  const exact =
    !item.alias &&
    work.video &&
    new URL(raw).searchParams.getAll("t").length === 1 &&
    new URL(raw).searchParams.get("t")?.match(/^(\d+)s?$/);
  const chapter = exact ? work.chapters?.[exact[1]] : undefined;
  return { work, chapter, different: !!item.alias };
}
export function sourceDetail(raw: string) {
  const key = sourceKey(raw);
  if (!key) return "";
  const appearance = appearances.get(key);
  if (appearance)
    return `<p class="from-source" data-evidence="appearance">${esc(appearance.date)} · 立正${appearance.format === "panel" ? "参加圆桌" : "做客"}《${esc(appearance.show)}》　<a data-to="appearance" href="/collab/creators#appearances">看做客记录 →</a></p>`;
  const match = locate(raw);
  if (!match) return "";
  const { work, chapter, different } = match;
  if (!work.slug || !work.name) return "";
  const href =
    "/guests/" + work.slug + (work.video ? "#video-" + work.video : "");
  const label = different
    ? "同场对谈的另一版本，时间以原出处为准"
    : chapter
      ? chapter.join(" · ")
      : "查看这一期节目";
  return `<p class="from-source" data-evidence="${different ? "edition" : chapter ? "chapter" : "episode"}"><a data-to="interview" href="${esc(href)}">${esc(work.name)} · ${esc(label)} →</a></p>`;
}
function kind(entry: Entry) {
  if (entry.slug) return "访谈";
  if (entry.type === "project") return "立正的项目记录";
  if (entry.type === "guest-appearances") return "立正做客的节目";
  if (entry.type === "blog-posts") return "Statsig文章";
  if (entry.type === "book-chapters") return "增长分析书章";
  if (entry.type === "community-posts") return "社区原帖";
  if (entry.type === "course-lessons") return "课程材料";
  if (entry.type === "videos") return "视频";
  return "";
}
// Publication dates belong to the original sources, not to the AI's answer.
export function editorialTitle(path: string, revision: string) {
  return revisions[path] === revision ? prompts[path] : undefined;
}
export function evidenceTrail(
  path: string,
  question: string,
  sources: readonly { url: string; id: string }[],
  related: string[],
  revision: string
) {
  const rows = sources
    .flatMap(s => {
      const hit = locate(s.url);
      if (!hit || hit.different || !/^S\d+$/.test(s.id)) return [];
      const what = kind(hit.work);
      return what && hit.work.date
        ? [{ day: hit.work.date, what, i: s.id.slice(1) }]
        : [];
    })
    .sort((a, b) => a.day.localeCompare(b.day));
  const start = rows.at(0),
    end = rows.at(-1);
  const days =
    start && end ? (Date.parse(end.day) - Date.parse(start.day)) / 86400000 : 0;
  const marker = (s: (typeof rows)[number]) =>
    `<a href="#source-${s.i}" data-to="timeline">${esc(s.day)} · ${s.what}〔${s.i}〕</a>`;
  const dates =
    start && end && days > 180
      ? `<div class="research-pair" data-evidence="timeline"><h2>首答中相隔超过 180 天的两份材料</h2>${marker(start)}<br>${marker(end)}<p>按发表日期排列。点日期，回到首答引用的材料。</p></div>`
      : "";
  const peers = (
    revisions[path] === revision ? (peersByQuestion[path] ?? []) : []
  ).filter(([url]) => url !== path && !related.includes(url));
  const other = peers.length
    ? `<div class="research-pair" data-evidence="shared"><h2>同一批材料还用来回答什么？</h2>${peers.map(([url, tag, count]) => `<p><a data-to="question" href="${esc(url)}">${esc(questionLabel(url, tag))} →</a><br>与本页首答有 ${count} 个共同出处</p>`).join("")}</div>`
    : "";
  const parent = "www.superlinear.academy/c/";
  const linked = sources.find(({ id, url }) => {
    const k = sourceKey(url);
    return (
      /^S\d+$/.test(id) &&
      k.startsWith(parent) &&
      (sourceIndex[k]?.type === "community-posts" ||
        sourceIndex[k]?.type === "project") &&
      Object.hasOwn(comparisons, k.slice(parent.length))
    );
  });
  if (!linked) return dates + decisionHtml(decisionFor(question)) + other;
  const [text, url, label] =
    comparisons[sourceKey(linked.url).slice(parent.length)];
  const i = linked.id.slice(1);
  const note = `<aside class="field-note" data-evidence="comparison"><h2>对照 <a href="#source-${i}">出处${i}</a> 再读</h2><p>${esc(text)}</p><a data-to="evidence" href="${esc(url)}">${esc(label)} →</a></aside>`;
  return dates + note + other;
}
