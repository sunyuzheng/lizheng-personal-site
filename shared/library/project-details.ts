import {
  PROJECTS_SPACE_URL,
  type WallPage,
  type WallPagesFile,
} from "../project-wall.js";
import { histories } from "./history.generated.js";
import { projectIndex } from "./projects.generated.js";
import { decisionHtml, esc, questionLabel, noteCss } from "./reading.js";

export const projectStyles =
  noteCss +
  `
.record-reading{max-width:48rem;margin:30px 0 40px;line-height:1.8;overflow-wrap:anywhere}
.record-reading p{font-size:16px;margin:10px 0}
.record-reading a,.maker-list a{color:var(--mint)}
.record-reading a:hover,.maker-list a:hover{text-decoration:underline;text-underline-offset:5px}
.record-reading .terms{font:500 14px/1.7 var(--num);color:var(--ink-2)}
.maker-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:26px 44px}
.maker-list li,.project-log li{border-top:1px solid var(--line);padding-block:18px;overflow-wrap:anywhere}
.maker-list b{display:block;font:700 21px/1.6 var(--serif)}
.maker-list p,.project-log p{margin-top:8px;font-size:16px;line-height:1.8;color:var(--ink-2)}
.project-log{list-style:none;padding:0;margin:0 0 35px;max-width:49rem}
.project-log time{display:block;font:500 14px/1.8 var(--num);color:var(--mint)}
.project-log a{display:inline-block;margin-block:6px;font-size:18px;line-height:1.6;text-decoration:underline;text-underline-offset:4px}
.project-log [aria-current]{border-left:2px solid var(--mint);padding-left:16px}
.log-signals h2{font-size:21px}.log-signals p{color:var(--ink-2);font-size:14px}.log-signals a{display:block;margin:7px 0;font-size:16px}.record-reading .field-note{margin:22px 0}
`;
export const collectionPath = (u: string) => "/wall/m/" + u;
export function collections(file: WallPagesFile) {
  const groups = new Map<string, WallPage[]>();
  const ambiguous = new Set<string>();
  for (const p of file.pages) {
    if (!p.u || !/^[a-z0-9]{4,24}$/i.test(p.u)) continue;
    if (
      !p.a ||
      /[@<>]|https?:|微信|电话|\d{9}/i.test(p.a) ||
      p.a.length > 32 ||
      !/^[a-zA-Z0-9_-]{1,140}$/.test(p.s) ||
      !/^\d{4}-\d\d-\d\d$/.test(p.d)
    ) {
      ambiguous.add(p.u);
      continue;
    }
    const same = groups.get(p.u) ?? [];
    same.push(p);
    groups.set(p.u, same);
  }
  // A byline from one post is not a profile. Resolve everything from the current
  // public wall, including name, date and identity. Never cache a member record.
  for (const [id, pages] of groups) {
    pages.sort((a, b) => b.d.localeCompare(a.d) || b.id - a.id);
    if (
      ambiguous.has(id) ||
      new Set(pages.map(p => p.id)).size !== pages.length ||
      pages.length < 3 ||
      new Set(pages.map(p => p.d)).size < 2 ||
      new Set(pages.map(p => p.a)).size !== 1
    )
      groups.delete(id);
  }
  return groups;
}
export function historyOf(id: number) {
  return Object.entries(histories).find(([, [, parts]]) =>
    parts.some(([key]) => key === id)
  );
}
export function logNote(page: WallPage) {
  return historyOf(page.id)?.[1][1].find(([id]) => id === page.id)?.[1];
}
export function projectDetails(
  file: WallPagesFile,
  page: WallPage,
  follow: WallPage[],
  title: (p: WallPage) => string
) {
  const extra = projectIndex[page.id];
  const history = historyOf(page.id);
  const author = page.u && collections(file).get(page.u);
  const tags = extra?.terms;
  const answers = extra?.refs ?? [];
  const key = history?.[1][0][0] ?? extra?.focus;
  const angles: Record<string, string> = {
    feedback: "收到哪些意见",
    payment: "付费与订单",
    change: "版本改动",
    release: "发布和上架",
    test: "最初给谁用",
    cost: "成本怎么算",
    problem: "哪里卡住了",
  };
  const signals = extra?.signals?.map(
    ([k, word]) =>
      `<a href="${esc(PROJECTS_SPACE_URL + page.s)}#:~:text=${encodeURIComponent(word)}">${angles[k]} · “${esc(word)}” ↗</a>`
  );
  const lines = [
    signals?.length
      ? `<div class="log-signals" data-evidence="signal"><h2>原帖里可以从这里读</h2><p>按原词找段落。若没有自动定位，可在帖子里搜索引号中的词。</p>${signals.join("")}</div>`
      : "",
    tags?.length
      ? `<p class="terms" data-evidence="tools">作者在原帖里提到　${tags.map(esc).join(" · ")}</p>`
      : "",
    author
      ? `<p data-evidence="byline"><a href="${collectionPath(page.u!)}">读${esc(page.a)}的${author.length}篇项目记录 →</a></p>`
      : "",
    ...answers.map(
      ([url, tag]) =>
        `<p data-evidence="question"><a href="${esc(url)}">引用这篇原帖的问答　${esc(questionLabel(url, tag))} →</a></p>`
    ),
    decisionHtml(key, "/wall/p/" + page.s),
  ].filter(Boolean);
  const detail = lines.length
    ? `<div class="record-reading">${lines.join("")}</div>`
    : "";
  if (!history || !follow.length) return detail;
  const steps = [...follow, page]
    .sort((a, b) => a.d.localeCompare(b.d))
    .map(
      p =>
        `<li${p === page ? ' aria-current="page"' : ""}><time datetime="${esc(p.d)}">${esc(p.d)}${p === page ? "　这篇" : ""}</time>${p === page ? "" : `<a href="/wall/p/${esc(p.s)}">${esc(title(p))}</a>`}<p>${esc(logNote(p) ?? "")}</p></li>`
    );
  return `<section class="band" data-evidence="history"><div class="head"><h2>${esc(history[0])}的前后几次记录</h2></div><ol class="project-log">${steps.join("")}</ol>${detail}</section>`;
}
