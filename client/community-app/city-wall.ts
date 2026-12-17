import { lenses, type Lens, projectWindows } from "@shared/project-windows";
import {
  WALL_BLOB_DIR,
  WALL_BLOB_ORIGIN,
  wallPictureUrl,
  type WallItem,
} from "@shared/project-wall";
import { homeWall, pageUrl, postUrl } from "../wall-app/data";
import type { Community } from "./data";
import type { CityWindow } from "./embed";
import type { Lang } from "./copy";
import { normalizeName } from "./find";

export function isProjectRoute(hash: string) {
  return /^projects(?:[/?]|$)/.test(hash);
}

const topics = lenses.filter(l => l.id !== "everyone");
const site = "https://www.lizheng.ai";
const blob = WALL_BLOB_ORIGIN + "/" + WALL_BLOB_DIR;
const batch = 24;
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** A project always opens its original page. Only a confirmed author gets a
 * window. An unlinked work remains visible in the city gallery. */
export function mountProjectBrowser(
  c: Community,
  lang: Lang,
  map: CityWindow,
  index: Map<string, number>,
  showMember: (member: number) => void
) {
  const zh = lang === "zh";
  const feed = el("wall-feed"),
    grid = el("work-grid"),
    tabs = el("topics");
  const name = el("maker-name"),
    hint = el("maker-hint"),
    choice = el("maker-choice");
  const heading = el("wall-heading"),
    summary = el("wall-summary"),
    notice = el("wall-notice");
  const search = el<HTMLInputElement>("wall-query");
  const more = el<HTMLButtonElement>("more-work");
  const reset = el<HTMLButtonElement>("show-makers");
  const visit = el<HTMLAnchorElement>("who-made-it");
  const sky = el("sky"),
    originalLabel = sky.getAttribute("aria-label")!;
  const title = zh ? "成员项目墙" : "Member projects";
  el("full-wall").textContent = zh ? "看大图 ↗" : "Full gallery ↗";
  heading.textContent = title;
  tabs.setAttribute("aria-label", zh ? "项目分类" : "Project categories");
  search.placeholder = zh ? "搜索项目或作者" : "Search projects or makers";
  search.setAttribute("aria-label", search.placeholder);
  feed.setAttribute("aria-label", title);
  summary.setAttribute("aria-live", "polite");
  visit.textContent = zh ? "看作者的来往 →" : "See connections →";
  more.textContent = zh ? "更多作品 ↓" : "Load more ↓";
  const initialHint = zh
    ? "点亮起的窗，看这位成员的作品。"
    : "Pick a lit window to see their work.";
  let file: WallItem[] | null = null,
    rows: WallItem[] = [];
  let lens: Lens = "makers",
    owner = -1,
    hovered = -1,
    revision = 0;
  // A topic, a search and an author's shelf can each have their own
  // position. Keep pagination and offsets in this tab only.
  const positions = new Map<string, { top: number; count: number }>();
  let displayed = "";
  function remember() {
    if (!displayed) return;
    positions.set(displayed, {
      top: feed.scrollTop,
      count: grid.childElementCount,
    });
    displayed = "";
  }
  let active = false;
  let available = new Map<number, WallItem[]>();
  const byline = (i: number) => c.names[i] || (zh ? "社区成员" : "Member");
  const memberOf = (item: WallItem) =>
    item.u ? (index.get(item.u) ?? -1) : -1;
  const route = (kind: Lens, i = -1) =>
    "#projects" +
    (kind === "makers" && i < 0 ? "" : "/" + kind) +
    (i < 0 ? "" : "/" + c.linked[i]);

  function filteredRoute(kind: Lens, i = -1) {
    return (
      route(kind, i) +
      (search.value ? "?q=" + encodeURIComponent(search.value) : "")
    );
  }

  function indicate(i: number) {
    hovered = i;
    const selected = hovered >= 0 ? hovered : owner;
    name.hidden = true;
    if (selected >= 0 && selected !== owner) {
      name.textContent = byline(selected);
      place();
    }
    grid
      .querySelectorAll<HTMLElement>(".lit")
      .forEach(node => node.classList.remove("lit"));
    if (selected >= 0 && owner < 0)
      grid
        .querySelectorAll<HTMLElement>(`[data-maker="${selected}"]`)
        .forEach(node => node.classList.add("lit"));
  }

  function place() {
    const i = hovered;
    if (i < 0 || i === owner) return;
    const at = map.locate(i);
    if (!at) {
      name.hidden = true;
      return;
    }
    name.hidden = false;
    const left = Math.max(
      name.offsetWidth / 2 + 6,
      Math.min(sky.clientWidth - name.offsetWidth / 2 - 6, at[0])
    );
    name.style.transform = `translate(${Math.round(left)}px,${Math.round(at[1] - 16)}px) translate(-50%, -100%)`;
  }

  function preview(i: number) {
    if (!active) return;
    map.highlight(i >= 0 ? i : owner, true);
    indicate(i);
  }

  function pick(i: number) {
    if (available.has(i)) location.hash = filteredRoute(lens, i);
  }

  visit.onclick = event => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey ||
      owner < 0
    )
      return;
    event.preventDefault();
    showMember(owner);
  };

  function append(amount = batch) {
    const start = grid.childElementCount;
    for (const item of rows.slice(start, start + amount)) {
      const i = memberOf(item);
      const art = document.createElement("article");
      const a = document.createElement("a");
      a.href = site + pageUrl(item);
      a.target = "_blank";
      a.rel = "noopener";
      a.title = item.n;
      const previewBox = document.createElement("span");
      previewBox.className = "shot";
      previewBox.style.backgroundColor = item.col;
      const image = new Image();
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.src = wallPictureUrl(item, "s", blob);
      image.onerror = () => {
        image.remove();
        previewBox.textContent = item.n.slice(0, 18);
      };
      previewBox.append(image);
      const text = document.createElement("strong");
      text.textContent = item.n;
      a.append(previewBox, text);
      const meta = document.createElement("div");
      const author = document.createElement(i >= 0 ? "button" : "span");
      if (i >= 0) {
        art.dataset.maker = String(i);
        author.setAttribute(
          "aria-label",
          zh ? "在城里看" + byline(i) + "的作品" : "View work by " + byline(i)
        );
        if (owner === i) {
          author.onclick = () => {
            showMember(i);
          };
          author.setAttribute("aria-label", visit.textContent!);
        } else author.onclick = () => pick(i);
        author.textContent = byline(i);
        art.addEventListener("pointerenter", e => {
          if (e.pointerType === "mouse") preview(i);
        });
        art.addEventListener("pointerleave", e => {
          if (e.pointerType === "mouse") preview(-1);
        });
        art.addEventListener("focusin", () => preview(i));
        art.addEventListener("focusout", () => preview(-1));
      } else author.textContent = item.a || (zh ? "社区成员" : "Member");
      const time = document.createElement("time");
      time.dateTime = item.d;
      time.textContent = item.d.replaceAll("-", ".");
      if (rows.length === 1) {
        const discuss = document.createElement("a");
        discuss.href = postUrl(item);
        discuss.target = "_blank";
        discuss.rel = "noopener";
        discuss.textContent = zh
          ? item.c
            ? `看原帖和 ${item.c} 条评论 ↗`
            : "看原帖 ↗"
          : item.c
            ? `Discussion (${item.c}) ↗`
            : "Original post ↗";
        meta.append(i >= 0 && owner < 0 ? author : time, discuss);
      } else meta.append(author, time);
      art.append(a, meta);
      grid.append(art);
    }
    more.hidden = grid.childElementCount >= rows.length;
  }

  function update() {
    if (!active || !file) return;
    const term = normalizeName(search.value);
    const topic = topics.find(t => t.id === lens)!;
    const matching = file.filter(
      item =>
        (!("tag" in topic) || item.t?.includes(topic.tag)) &&
        (!term ||
          normalizeName(
            [item.n, item.a, c.names[memberOf(item)]].join(" ")
          ).includes(term))
    );
    const view = projectWindows(c.linked, matching, lens);
    available = view.byMember;
    rows = owner < 0 ? matching : (available.get(owner) ?? []);
    map.setAuthors?.(view.authors);
    map.fitAll?.();
    choice.hidden = owner < 0;
    if (owner >= 0) {
      reset.textContent = zh ? "← 全部作者" : "← All makers";
      visit.href = "#" + c.linked[owner];
      visit.textContent = zh
        ? "看" + byline(owner) + "的来往 →"
        : byline(owner) + " · Connections →";
    }
    const count = rows.length.toLocaleString("en-US");
    const total = view.authors.length.toLocaleString("en-US");
    heading.textContent = owner >= 0 ? byline(owner) : title;
    heading.title = heading.textContent;
    summary.textContent =
      (zh
        ? count + " 个项目"
        : count + (rows.length === 1 ? " project" : " projects")) +
      (owner >= 0
        ? ""
        : zh
          ? " · " + total + " 位作者在城里"
          : " · " + total + " makers in the city");
    hint.textContent = !view.authors.length
      ? ""
      : owner >= 0
        ? zh
          ? "点另一扇窗，换一位作者。"
          : "Pick another window to switch makers."
        : initialHint;
    sky.setAttribute(
      "aria-label",
      summary.textContent + " " + hint.textContent
    );
    // Preserve existing shared URLs, without advertising legacy topics in the gallery.
    for (const button of tabs.querySelectorAll("button")) {
      const id = button.dataset.lens;
      button.hidden = id !== "makers" && id !== "paid" && id !== lens;
      button.setAttribute("aria-pressed", String(id === lens));
    }
    grid.replaceChildren();
    grid.classList.toggle("single", rows.length === 1);
    notice.hidden = rows.length > 0;
    notice.textContent = zh
      ? "没有找到匹配的作品，试试其他关键词或分类。"
      : "No matches. Try another search or category.";
    displayed = filteredRoute(lens, owner);
    const previous = positions.get(displayed);
    append(Math.max(batch, previous?.count ?? 0));
    feed.scrollTop = previous?.top ?? 0;
    preview(-1);
  }

  for (const option of topics) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.lens = option.id;
    b.hidden = option.id !== "makers" && option.id !== "paid";
    b.textContent =
      option.id === "makers" ? (zh ? "全部作品" : "All") : option[lang];
    b.onclick = () => {
      location.hash = filteredRoute(option.id);
    };
    tabs.append(b);
  }
  reset.onclick = () => {
    location.hash = filteredRoute(lens);
  };
  more.onclick = () => {
    const next = grid.childElementCount;
    append();
    grid.children[next]?.querySelector("a")?.focus();
  };
  function searchChanged() {
    displayed = "";
    owner = -1;
    positions.delete(filteredRoute(lens));
    history.replaceState(null, "", filteredRoute(lens));
    update();
  }
  search.oninput = searchChanged;

  async function open(hash: string) {
    const rev = ++revision;
    remember();
    active = true;
    const [path, query] = hash.split("?");
    const [, kind, uid] = path.split("/");
    search.value = new URLSearchParams(query).get("q") ?? "";
    lens = topics.find(t => t.id === kind)?.id ?? "makers";
    owner = uid ? (index.get(uid) ?? -1) : -1;
    if (!file) {
      notice.hidden = false;
      notice.textContent = zh ? "正在加载项目…" : "Loading projects…";
      map.setAuthors?.([]);
      sky.setAttribute("aria-label", title);
      const ready = await homeWall();
      if (rev !== revision) return;
      if (!ready) {
        notice.textContent = zh
          ? "暂时读不到作品。可以重试，或打开大图版项目墙。"
          : "Unable to load projects. Try again or open the full gallery.";
        const retry = document.createElement("button");
        retry.textContent = zh ? "重试" : "Retry";
        retry.onclick = () => void open(location.hash.slice(1));
        notice.append(retry);
        return;
      }
      file = ready.items;
    }
    if (owner >= 0 && !file.some(i => memberOf(i) === owner)) owner = -1;
    update();
    if (owner >= 0) reset.focus({ preventScroll: true });
    else if (document.activeElement === document.body)
      heading.focus({ preventScroll: true });
  }

  function close() {
    revision++;
    remember();
    active = false;
    name.hidden = true;
    hovered = owner = -1;
    map.setAuthors?.(null);
    map.highlight(-1);
    sky.setAttribute("aria-label", originalLabel);
  }

  function key(event: KeyboardEvent) {
    if (event.key === "Escape") {
      if (owner >= 0) reset.click();
      else if (search.value) {
        search.value = "";
        searchChanged();
      } else el("wall-close").click();
    } else if (event.key === "/" && event.target !== search) {
      event.preventDefault();
      search.focus();
    }
  }
  return { open, close, pick, key, place, indicate };
}
