/**
 * city.lizheng.ai: Superlinear Academy as a city at night, seen from across the water
 * (docs/community-graph.md). The same skyline as on the homepage, filling the window: every
 * month a building, every member a window. Here the sky above it holds what the homepage only
 * hints at: a line of light between every two members who have liked or answered each other.
 *
 * On arrival the whole city is visible, with one pair in the foreground. Replay builds
 * the skyline month by month from August 2024. Point at a window to see who it is, click to look at one person: their lines, and a
 * panel of the people they are closest to, from whom you can walk on. The timeline at the foot
 * goes back to any month; the wheel or two fingers magnify the picture.
 *
 * This file holds the page's state (the month shown, the opening, who is looked at) and wires
 * input to it. The parts:
 *   source.ts, data.ts    the community file and what is derived from it
 *   skyline.ts            the buildings and windows (a 2D canvas), and every gesture on them
 *   arcs.ts               the lines in the sky (WebGL2, on a canvas over the skyline)
 *   faces.ts              names and faces beside the windows of the people someone is closest to
 *   panel.ts, sheet.ts    a person's card and panel (a bottom sheet on phones)
 *   search.ts, find.ts    finding someone by name
 */
import {
  lensFromHash,
  memberHash,
  type MemberLens,
} from "@shared/member-lenses";
import { mountActivity } from "./activity";
import { Arcs } from "./arcs";
import { COPY, formatNumber, type Copy, type Lang } from "./copy";
import { FaceChips } from "./faces";
import { calendar, neighboursOf, type Community, type Neighbour } from "./data";
import { PersonPanel, type FaceSheet } from "./panel";
import { attachSearch } from "./search";
import { attachSheet } from "./sheet";
import { mountSkyline } from "./skyline";
import { DATA_URL, loadCommunity } from "./source";
import { mountSpotlight } from "./spotlight";
import "./style.css";
import "./city.css";
import { mountProjectBrowser, isProjectRoute } from "./city-wall";
import "./city-wall.css";

// Serif fonts load after first paint (see fonts.css).
void import("./fonts.css");

/** How long the city takes to go up on replay. */
const INTRO_SECONDS = 6;
// The layouts for phones and for short screens (style.css uses the same sizes).
const PHONE_WIDTH = 760;

// English at city.lizheng.ai/en (?lang=en also works, for local checks).
const lang: Lang =
  /^\/en(\/|$)/.test(location.pathname) ||
  new URLSearchParams(location.search).get("lang") === "en"
    ? "en"
    : "zh";
const t: Copy = COPY[lang];

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const city = $("city");
const sky = $<HTMLCanvasElement>("sky");
const lines = $<HTMLCanvasElement>("arcs");
const panelElement = $("panel");
const tip = $("tip");
const hint = $("hint");
const statusLine = $("status");
const findInput = $<HTMLInputElement>("find-input");
const monthInput = $<HTMLInputElement>("month");
const playButton = $<HTMLButtonElement>("play");
const zoomControls = $("zoom");
const zoomAll =
  zoomControls.querySelector<HTMLButtonElement>('[data-zoom="all"]')!;
const zoomIn =
  zoomControls.querySelector<HTMLButtonElement>('[data-zoom="in"]')!;
const zoomOut =
  zoomControls.querySelector<HTMLButtonElement>('[data-zoom="out"]')!;

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;
const coarse = window.matchMedia("(pointer: coarse)").matches;

function applyCopy() {
  document.documentElement.lang = t.htmlLang;
  document.title = t.title;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", t.description);
  for (const element of document.querySelectorAll<HTMLElement>("[data-copy]")) {
    const path = element.dataset.copy!.split(".");
    let value: unknown = t;
    for (const key of path) value = (value as Record<string, unknown>)?.[key];
    if (typeof value === "string") element.textContent = value;
  }
  findInput.placeholder = t.find.placeholder;
  $("random").setAttribute("aria-label", t.randomLabel);
  monthInput.setAttribute("aria-label", t.timeline);
  document.querySelector(".legend")?.setAttribute("aria-label", t.legend);
  zoomControls.setAttribute("aria-label", t.zoom.label);
  zoomIn.setAttribute("aria-label", t.zoom.in);
  zoomOut.setAttribute("aria-label", t.zoom.out);
  zoomAll.textContent = t.zoom.all;
  findInput.setAttribute("aria-label", t.find.label);
  if (lang === "en") {
    $<HTMLAnchorElement>("home").href = "https://www.lizheng.ai/en#superlinear";
  }
}

applyCopy();

function fail(message: string) {
  statusLine.textContent = message;
  statusLine.classList.remove("off");
  statusLine.style.animation = "none";
}

function start(c: Community) {
  statusLine.classList.add("off");
  sky.setAttribute("aria-label", t.canvasLabel(c.count, c.linkCount));
  $("note-source").textContent = t.noteSource;
  const bar = document.querySelector<HTMLElement>(".bar")!;
  const intro = document.querySelector<HTMLElement>(".intro")!;
  const isPhone = () => city.clientWidth <= PHONE_WIDTH;

  // ---------- State ----------
  let month = c.months; // fractional month index being shown
  let introRunning = false;
  let introStart = 0;
  let playing = false;
  let playStart = 0;
  let playFrom = 0;
  let selected: number[] = []; // people looked at, in order; the last is current
  const current = () => (selected.length ? selected[selected.length - 1] : -1);

  // ---------- Who someone knows (sorted once per person) ----------
  let known: { member: number; list: Neighbour[] } = { member: -1, list: [] };
  const neighbours = (member: number) => {
    if (known.member !== member)
      known = { member, list: neighboursOf(c, member) };
    return known.list;
  };

  // ---------- Faces ----------
  // One picture sheet holds every face; it is fetched the first time a face is needed.
  let atlas: HTMLImageElement | null = null;
  const faces: FaceSheet = {
    url: c.avatars
      ? new URL(c.avatars.file, new URL(DATA_URL, location.href)).toString()
      : "",
    load() {
      if (atlas || !c.avatars) return;
      atlas = new Image();
      atlas.decoding = "async";
      atlas.src = faces.url;
    },
  };

  // ---------- The city ----------
  // What the page's words take of the picture: the bar at its foot lies over the water, and on
  // a phone no roof reaches into the title and the search above.
  // (Looking at someone on a phone hides both; the room they took is remembered, so the city
  // stays where it stands if the picture is laid out again meanwhile.)
  let footRoom = 0;

  let inWall = false;
  const foot = () => {
    if (inWall) return 0;
    if (isPhone() && current() >= 0 && !city.classList.contains("solitary"))
      return Math.min(city.clientHeight * 0.42, sheet.peekHeight() + 10);
    const rect = bar.getBoundingClientRect();
    if (rect.height > 0) footRoom = city.clientHeight - rect.top;
    return footRoom;
  };
  const skyline = mountSkyline({
    canvas: sky,
    data: c,
    reducedMotion,
    coarse,
    onHover(member, x, y) {
      if (inWall) {
        projects.indicate(member);
        return;
      }
      if (member >= 0 && member !== current()) showTip(member, x, y);
      else tip.hidden = true;
    },
    onPick(member) {
      noteInteraction();
      if (inWall) {
        if (member >= 0) projects.pick(member);
        return;
      }
      if (introRunning || playing) {
        finishIntro();
        return;
      }
      if (member >= 0) focusOn(member, { push: current() >= 0 });
      else if (current() >= 0) clearFocus();
    },
    onTurn() {
      noteInteraction();
      tip.hidden = true;
    },
    onResize() {
      relayout();
      refreshKeepClear();
    },
    docked: () => true,
    hint: t.dragHint,
    beyond: count => t.beyond(count),
    month: (year, m) => t.month(year, m),
    onZoom(state) {
      zoomControls.hidden = !state.zoomable;
      zoomIn.disabled = !state.canGrow;
      zoomOut.disabled = !state.canShrink;
      zoomAll.hidden = !state.canShrink;
    },
    page: { foot },
  });

  let arcs: Arcs | null = null;
  try {
    arcs = new Arcs(lines, c, { coarse });
  } catch {
    // No WebGL2: the skyline stands without the lines in its sky.
    lines.hidden = true;
  }
  lines.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    if (arcs) arcs.lost = true;
  });
  lines.addEventListener("webglcontextrestored", () => {
    try {
      arcs = new Arcs(lines, c, { coarse });
      arcs.setLayout(skyline.layout!());
      lastView = "";
    } catch {
      arcs = null;
    }
  });
  let lastView = "";
  const initial = skyline.layout!();
  arcs?.setLayout(initial);
  const spotlight = mountSpotlight(c, t, initial, (member, peer) =>
    focusOn(member, { peer })
  );
  let featured = spotlight.available;
  const activity = mountActivity(c, lang, skyline, kind => showMembers(kind));
  const baseUrl = () => location.pathname + location.search;
  function showMembers(kind: MemberLens, navigate = true) {
    closeSearch();
    finishIntro();
    if (current() >= 0) clearFocus(false);
    if (month < c.months) showMonth(c.months);
    setPlayLabel();
    noteInteraction();
    tip.hidden = true;
    skyline.fitAll!();
    const hash = memberHash(kind);
    if (navigate && location.hash !== hash)
      history.pushState(null, "", baseUrl() + hash);
    void activity.select(kind);
    lastView = "";
  }

  // Counts describe the latest snapshot. Never overlay today's authors on a past month.
  function leaveActivity() {
    if (activity.lens !== "everyone") showMembers("everyone");
  }
  $("swap").hidden = !spotlight.canRotate;
  const relayout = () => {
    const map = skyline.layout!();
    arcs?.setLayout(map);
    spotlight.resize(map);
    lastView = "";
    if (current() >= 0) framePerson(current());
  };

  // ---------- Months ----------
  // Under the timeline: the month shown, and how many members and connections the city had by
  // then (counting up during the opening).
  const dateLabel = $("date");
  const growthLabel = $("growth");
  const info = $<HTMLDialogElement>("numbers");
  info.querySelector("p")!.textContent =
    lang === "zh"
      ? "每条评论、回复和每次点赞各算一次互动。两个人之间无论来往多少次，只画一条线。全城视图省略了团队成员的连线，点开个人可以看到。"
      : "Each comment, reply or like counts once. One line connects each pair. Staff connections appear on individual profiles.";
  info.querySelector("small")!.textContent =
    lang === "zh"
      ? "数据来自超线性学院社区，不含私信。"
      : "Based on community activity. Private messages are excluded.";
  info.onclick = e => {
    if (e.target === info) info.close();
  };
  growthLabel.onclick = () => {
    info.querySelector("h2")!.textContent = dateLabel.textContent;
    info.showModal();
  };
  let shownMonth = -1;
  const updateTimeLabels = () => {
    const index = Math.max(0, Math.min(c.months - 1, Math.floor(month)));
    if (index !== shownMonth) {
      shownMonth = index;
      const { year, month: m } = calendar(c, index);
      dateLabel.textContent = t.month(year, m);
      growthLabel.innerHTML = [
        [c.membersByMonth[index], t.stats.members],
        [c.linksByMonth[index], t.stats.links],
      ]
        .map(
          ([value, label]) =>
            `<span><b>${formatNumber(value as number)}</b>${label}</span>`
        )
        .join("");
    }
    monthInput.value = String(month);
    monthInput.style.setProperty("--progress", `${(month / c.months) * 100}%`);
  };
  monthInput.max = String(c.months);
  monthInput.value = String(c.months);
  const setPlayLabel = () => {
    playButton.classList.toggle("running", playing || introRunning);
    playButton.textContent =
      playing || introRunning ? t.pause : month >= c.months ? t.replay : t.play;
  };
  const showMonth = (value: number, follow = introRunning || playing) => {
    month = value;
    skyline.setMonth!(Math.max(0, value), follow);
    city.classList.toggle("past", value < c.months - 0.001);
    updateTimeLabels();
  };

  // ---------- The person panel ----------
  const panel = new PersonPanel(panelElement, c, t, faces, neighbours, {
    walk: member => focusOn(member, { push: true }),
    close: () => clearFocus(),
    changed: () => {
      sheet.refresh();
      refreshKeepClear();
    },
  });
  // On phones the panel is a bottom sheet resting at a peek.
  const sheet = attachSheet(panelElement, {
    active: isPhone,
    onDismiss: () => clearFocus(),
    onSettle: () => {
      city.style.setProperty(
        "--sheet-peek",
        `${Math.round(sheet.peekHeight())}px`
      );
      refreshKeepClear();
    },
    labels: t.sheet,
  });

  // Names and faces at the windows of the people someone is closest to.
  const chips = new FaceChips($("names"), c, faces, t.noName, {
    walk: member => focusOn(member, { push: true }),
  });
  let keepClear: DOMRect[] = [];
  const refreshKeepClear = () => {
    keepClear = [
      intro,
      bar,
      ...(city.classList.contains("solitary") && isPhone()
        ? []
        : [panelElement]),
      $("find"),
      zoomControls,
    ]
      .filter(element => !element.hidden)
      .map(element => element.getBoundingClientRect())
      .filter(rect => rect.width > 0 && rect.height > 0);
  };

  // ---------- Looking at someone ----------
  // Only one neighbour is emphasised. The ordered list and the picture
  // share the very same pair id, even while keyboard focus moves down the list.
  const line = $("connection");
  const lineLabel = line.querySelector("button")!;
  let preview: Neighbour | undefined;
  let lastLine = "";
  function previewPerson(neighbour?: Neighbour) {
    preview = neighbour;
    lastLine = "";
    const member = current();
    chips.show(member, neighbour ? [neighbour] : []);
    panelElement.querySelector(".active-pair")?.classList.remove("active-pair");
    if (!neighbour) {
      line.hidden = true;
      return;
    }
    const { member: other, pair } = neighbour;
    panelElement
      .querySelector(`.people [data-member="${other}"]`)
      ?.classList.add("active-pair");
    const first = calendar(c, c.pairFirst[pair]);
    lineLabel.querySelector("small")!.textContent = t.since(
      first.year,
      first.month
    );
    lineLabel.querySelector("b")!.textContent =
      panel.name(member) + "  ·  " + panel.name(other) + " ↗";
    lineLabel.querySelector("span")!.textContent = t.pairDetail(
      c.pairComments[pair],
      c.likes[pair]
    );
    lineLabel.onclick = () => focusOn(other, { push: true });
  }
  function pointRow(e: Event) {
    const row = (e.target as Element).closest<HTMLElement>(
      ".people [data-member]"
    );
    if (!row || Number(row.dataset.member) === preview?.member) return;
    previewPerson(
      neighbours(current()).find(n => n.member === Number(row.dataset.member))
    );
  }
  panelElement.addEventListener("pointerover", pointRow);
  panelElement.addEventListener("focusin", pointRow);
  const placeLine = (key: string) => {
    if (!preview || key === lastLine) return;
    const a = skyline.locate(current()),
      b = skyline.locate(preview.member);
    line.hidden = !a || !b;
    if (!a || !b) return;
    lastLine = key;
    const w = isPhone()
      ? city.clientWidth
      : panelElement.getBoundingClientRect().left - 18;
    const h = isPhone()
      ? city.clientHeight - sheet.peekHeight()
      : city.clientHeight - foot();
    const distance = Math.abs(a[0] - b[0]);
    const peak = Math.max(
      108,
      Math.min(
        Math.max(h * 0.415, Math.min(a[1], b[1]) - 100 - distance * 0.66),
        Math.min(a[1], b[1]) - 68
      )
    );
    const bend = Math.abs(a[0] - b[0]) < 64 ? (a[0] < w / 2 ? 72 : -72) : 0;
    const x = (a[0] + b[0]) / 2 + bend;
    line
      .querySelector("path")!
      .setAttribute(
        "d",
        `M${a[0]} ${a[1]} Q${x} ${2 * peak - (a[1] + b[1]) * 0.5} ${b[0]} ${b[1]}`
      );
    line.querySelectorAll("circle").forEach((dot, i) => {
      const xy = i ? b : a;
      dot.setAttribute("cx", String(xy[0]));
      dot.setAttribute("cy", String(xy[1]));
    });
    lineLabel.style.left = w * 0.5 + "px";
    lineLabel.style.maxWidth = w * 0.84 + "px";
    lineLabel.style.top = Math.max(76, Math.min(h * 0.415, peak) - 126) + "px";
    lineLabel.hidden = skyline.view!().zoom > 1.05 || h < 365;
  };
  const framePerson = (member: number) => {
    skyline.setInset!(
      isPhone()
        ? 0
        : city.clientWidth - panelElement.getBoundingClientRect().left + 18
    );
    skyline.highlight(member, true);
    if (city.classList.contains("solitary"))
      skyline.centreWindow!(
        member,
        isPhone() ? 0.83 : 0.74,
        isPhone() ? 1.58 : 1.34
      );
    else if (isPhone() || skyline.view!().zoom > 1.01) skyline.fitAll!();
  };
  const focusOn = (
    member: number,
    options: { push?: boolean; peer?: number } = {}
  ) => {
    if (member < 0 || member >= c.count) return;
    closeSearch();
    finishIntro();
    if (month < c.months) showMonth(c.months);
    const from =
      activity.lens !== "everyone"
        ? memberHash(activity.lens)
        : history.state?.from;
    $("return").textContent = from
      ? lang === "zh"
        ? "返回筛选　×"
        : "Back to filter　×"
      : t.back;
    if (activity.lens !== "everyone") void activity.select("everyone");
    if (options.push && current() !== member) selected.push(member);
    else selected = [member];
    tip.hidden = true;
    const wasHidden = panelElement.hidden;
    if (options.peer !== undefined) {
      const list = neighbours(member);
      const at = list.findIndex(p => p.member === options.peer);
      if (at > 0) list.unshift(...list.splice(at, 1));
    }
    panel.show(member);
    // Each person gets their own address, so back and forward walk between them.
    const hash = c.linked[member] ? `#${c.linked[member]}` : "";
    if (location.hash !== hash)
      history.pushState({ from }, "", baseUrl() + hash);
    city.classList.add("focused");
    city.classList.toggle(
      "solitary",
      !c.degree[member] && !c.posts[member] && !c.comments[member]
    );
    sheet.open(wasHidden);
    city.style.setProperty(
      "--sheet-peek",
      `${Math.round(sheet.peekHeight())}px`
    );
    if (isPhone()) skyline.relayout!();
    else framePerson(member);
    previewPerson(neighbours(member)[0]);
    refreshKeepClear();
  };

  const clearFocus = (navigate = true) => {
    selected = [];
    previewPerson();
    panel.hide();
    city.classList.remove("focused", "solitary");
    skyline.setInset!(0);
    skyline.fitAll!();
    skyline.highlight(-1);
    if (isPhone()) skyline.relayout!();
    if (navigate && (location.hash || history.state?.from)) {
      const previous = lensFromHash(history.state?.from ?? "");
      history.pushState(null, "", baseUrl() + memberHash(previous));
      if (previous !== "everyone") void activity.select(previous);
    }
  };

  // ---------- Pointing at someone ----------
  const showTip = (member: number, sx: number, sy: number) => {
    tip.innerHTML = panel.cardHtml(member);
    tip.hidden = false;
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    let x = sx + 16;
    let y = sy - height - 12;
    if (x + width > city.clientWidth - 12) x = sx - width - 16;
    if (y < 12) y = sy + 16;
    tip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  };

  // ---------- The opening and playback ----------
  const startIntro = () => {
    introRunning = true;
    introStart = performance.now();
    selected = [];
    previewPerson();
    panel.hide();
    city.classList.remove("focused", "solitary");
    skyline.setInset!(0);
    skyline.fitAll!();
    skyline.highlight(-1);
    showMonth(0);
    setPlayLabel();
  };

  const finishIntro = () => {
    if (!introRunning && !playing) return;
    introRunning = false;
    playing = false;
    // (On a phone the view has been walking along with the building going up: it ends at today's.)
    showMonth(c.months, true);
    setPlayLabel();
  };

  // ---------- Hint and zoom buttons ----------
  const showHint = () => {
    if (featured) return;
    hint.classList.add("on");
    setTimeout(() => hint.classList.remove("on"), coarse ? 7000 : 6000);
  };
  const noteInteraction = () => {
    hint.classList.remove("on");
  };

  zoomControls.addEventListener("click", event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "[data-zoom]"
    );
    if (!button) return;
    noteInteraction();
    if (introRunning) finishIntro();
    const kind = button.dataset.zoom;
    if (kind === "all") skyline.fitAll!();
    else skyline.zoomStep!(kind === "in" ? 1 : -1);
  });

  // Pinching zooms the city, never the page around it: Safari on iPhone ignores the viewport
  // tag's maximum-scale.
  document.addEventListener("gesturestart", event => event.preventDefault());

  window.addEventListener("keydown", event => {
    if (document.querySelector("dialog[open]")) return;
    if (inWall) {
      projects.key(event);
      return;
    }
    if (event.key === "Escape") {
      if (!$("find").hidden) closeSearch();
      else if (current() >= 0) clearFocus();
      else leaveActivity();
    } else if (event.key === "/" && document.activeElement !== findInput) {
      event.preventDefault();
      if (current() >= 0) clearFocus();
      openSearch();
    } else if (
      event.key === "Backspace" &&
      document.activeElement === document.body &&
      selected.length > 1
    ) {
      // Back to the person looked at before.
      selected.pop();
      focusOn(selected.pop()!, { push: true });
    }
  });

  // ---------- Timeline ----------
  monthInput.addEventListener("input", () => {
    noteInteraction();
    introRunning = false;
    playing = false;
    if (current() >= 0) clearFocus();
    const value = Number(monthInput.value);
    leaveActivity();
    showMonth(value);
    setPlayLabel();
  });
  playButton.addEventListener("click", () => {
    noteInteraction();
    if (current() >= 0) clearFocus();
    leaveActivity();
    if (introRunning || playing) {
      introRunning = false;
      playing = false;
    } else if (month >= c.months - 0.01) {
      startIntro();
    } else {
      playing = true;
      playStart = performance.now();
      playFrom = month;
    }
    setPlayLabel();
  });

  // ---------- Search, and meeting someone at random ----------
  const meetRandom = () => {
    noteInteraction();
    const group = activity.members;
    if (group) {
      const first = Math.floor(Math.random() * group.length);
      for (let step = 0; step < group.length; step++) {
        const i = group[(first + step) % group.length];
        if (c.names[i]) return focusOn(i);
      }
      return;
    }
    // Someone with a name and at least one connection.
    for (let attempt = 0; attempt < 50; attempt++) {
      const member = c.ranked[Math.floor(Math.random() * c.ranked.length)];
      if (c.names[member]) {
        focusOn(member);
        return;
      }
    }
  };
  $("meet-lit").onclick = meetRandom;
  const search = attachSearch(findInput, $("find-list"), c, t, {
    accepts: activity.accepts,
    typing: () => {
      noteInteraction();
      finishIntro();
    },
    preview(member) {
      if (current() < 0) skyline.highlight(member);
    },
    choose: member => focusOn(member),
    random: meetRandom,
  });
  $("random").addEventListener("click", meetRandom);

  const find = $("find"),
    toggle = $("search-toggle"),
    overview = $("overview");
  function closeSearch() {
    if (find.hidden) return;
    search.leave();
    if (current() < 0) skyline.highlight(-1);
    find.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    findInput.value = "";
    findInput.closest(".find-box")?.classList.remove("typing");
    city.classList.remove("searching");
  }
  function openSearch() {
    find.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    city.classList.add("searching");
    findInput.focus();
    findInput.select();
  }
  toggle.onclick = () => (find.hidden ? openSearch() : closeSearch());
  document.addEventListener("pointerdown", e => {
    if (!(e.target as Element).closest("#find,#search-toggle")) closeSearch();
  });
  const overviewMode = (showPair: boolean) => {
    if (current() >= 0) clearFocus();
    leaveActivity();
    closeSearch();
    finishIntro();
    showMonth(c.months);
    setPlayLabel();
    skyline.fitAll!();
    noteInteraction();
    featured = showPair && spotlight.available;
  };
  $("swap").onclick = () => {
    if (!city.classList.contains("featured")) overviewMode(true);
    spotlight.next();
  };
  overview.onclick = () => overviewMode(overview.textContent === t.pair);
  $("return").onclick = () => {
    if (history.state?.from) clearFocus();
    else overviewMode(false);
  };

  // ---------- Frames ----------
  // The serif title and numerals can change size once their font arrives, and with them the room
  // for the city.
  document.fonts?.ready.then(() => {
    skyline.relayout!();
  });

  let lastDraw = -Infinity;
  let wasNear = false;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (inWall) {
      projects.place();
      return;
    }
    if (introRunning) {
      const p = Math.min(1, (now - introStart) / 1000 / INTRO_SECONDS);
      // Ease out at the end so the final months settle.
      const eased =
        p < 0.85
          ? (p / 0.85) * 0.92
          : 0.92 + (1 - Math.pow(1 - (p - 0.85) / 0.15, 2)) * 0.08;
      showMonth(eased * c.months);
      if (p >= 1) {
        introRunning = false;
        showMonth(c.months);
        setPlayLabel();
        showHint();
      }
    } else if (playing) {
      showMonth(
        Math.min(
          c.months,
          playFrom + ((now - playStart) / 1000) * (c.months / INTRO_SECONDS)
        )
      );
      if (month >= c.months) {
        playing = false;
        setPlayLabel();
      }
    }

    const view = skyline.view!();
    // Magnified, the picture has the page: its title and timeline stand back.
    const near = view.zoom > 1.25;
    if (near !== wasNear) {
      wasNear = near;
      city.classList.toggle("near", near);
    }
    const atHome =
      month >= c.months && current() < 0 && Math.abs(view.zoom - 1) < 0.001;
    const filtering = activity.lens !== "everyone";
    const pair = featured && atHome && !filtering;
    spotlight.show(
      pair && find.hidden,
      now,
      introRunning || playing || view.focus >= 0 || info.open
    );
    const action =
      atHome && (!featured || filtering) && spotlight.available
        ? t.pair
        : t.overview;
    if (overview.textContent !== action) overview.textContent = action;
    if (arcs && !filtering) {
      // The full network is expensive on devices running software WebGL.
      // Draw it once at rest, or at a bounded cadence during the replay.
      const active = view.focus >= 0;
      const full = !pair && !active && atHome;
      const replay = month < c.months;
      const key = active
        ? [
            view.focus,
            view.level.toFixed(2),
            view.zoom.toFixed(4),
            Math.round(view.pan),
            Math.round(view.panY),
            view.held,
          ].join("/")
        : full
          ? "all"
          : replay
            ? "replay" + month
            : "close";
      const growing = active && !reducedMotion && now - view.since < 800;
      const animating = introRunning || playing;
      if (
        (key !== lastView || growing) &&
        (!animating || now - lastDraw > 100)
      ) {
        arcs.draw(
          view,
          now,
          reducedMotion || !active,
          skyline.roofline!,
          full,
          replay
        );
        lastView = key;
        lastDraw = now;
      }
    }
    if (current() >= 0) {
      const key = [
        view.zoom.toFixed(4),
        Math.round(view.pan),
        Math.round(view.panY),
        city.clientWidth,
        city.clientHeight,
        sheet.peekHeight() | 0,
      ].join("/");
      placeLine(key);
      chips.place(
        skyline.locate,
        key,
        keepClear,
        city.clientWidth,
        city.clientHeight
      );
    }
  };

  // ---------- Addresses ----------
  const linkedIndex = new Map(c.linked.map((uid, i) => [uid, i]));
  const launch = $<HTMLAnchorElement>("wall-launch");
  launch.href = "#projects";
  const projects = mountProjectBrowser(c, lang, skyline, linkedIndex);
  let wallFrom: MemberLens = "everyone";
  const exitWall = $("wall-close");
  exitWall.onclick = () => {
    history.pushState(null, "", baseUrl() + memberHash(wallFrom));
    address();
  };

  // A wall topic, an author's shelf and an individual window can all be
  // bookmarked. Browser Back also restores the visitor's wall and search.
  function address() {
    const uid = location.hash.slice(1);
    const member = uid ? linkedIndex.get(uid) : undefined;
    const opening = isProjectRoute(uid);
    if (inWall !== opening) {
      if (current() >= 0) clearFocus(false);
      closeSearch();
      finishIntro();
      noteInteraction();
      tip.hidden = true;
      if (opening) {
        wallFrom = activity.lens;
        exitWall.textContent =
          wallFrom !== "everyone"
            ? lang === "zh"
              ? "返回筛选　×"
              : "Back to filter　×"
            : t.back;
        if (activity.lens !== "everyone") void activity.select("everyone");
        showMonth(c.months);
        spotlight.show(false, performance.now());
        city.classList.remove("near");
      } else projects.close();
      inWall = opening;
      city.classList.toggle("show-wall", inWall);
      $("city-projects").hidden = !inWall;
      exitWall.hidden = !inWall;
      skyline.relayout!();
      skyline.fitAll!();
      lastView = "";
      wasNear = false;
      if (opening) $("wall-heading").focus({ preventScroll: true });
      else if (member === undefined) launch.focus({ preventScroll: true });
    }
    if (inWall) projects.open(uid);
    else if (member !== undefined && member !== current()) focusOn(member);
    else if (member === undefined) {
      const kind = lensFromHash(location.hash);
      if (current() >= 0) clearFocus(false);
      if (kind !== "everyone" || activity.lens !== kind)
        showMembers(kind, false);
    }
  }
  window.addEventListener("hashchange", address);
  updateTimeLabels();
  setPlayLabel();
  address();
  if (!inWall && current() < 0 && activity.lens === "everyone")
    spotlight.show(featured, performance.now());
  requestAnimationFrame(frame);
}

loadCommunity().then(community => {
  if (community) start(community);
  else fail(t.failed);
});
