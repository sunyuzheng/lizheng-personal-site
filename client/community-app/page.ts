import { showMapKey } from "./map-key";
/**
 * city.lizheng.ai: Superlinear Academy as a city at night, seen from across the water
 * (docs/community-graph.md). The same skyline as on the homepage, filling the window: every
 * month a building, every member a window. Here the sky above it holds what the homepage only
 * hints at: a line of light between every two members who have liked or answered each other.
 *
 * On arrival the whole city is visible, with one member's connections in the foreground. Replay builds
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
import { calendar, neighboursOf, type Community, type Neighbour } from "./data";
import { PersonPanel, type FaceSheet } from "./panel";
import { attachSearch } from "./search";
import { attachSheet } from "./sheet";
import { mountSkyline } from "./skyline";
import type { SkylineView } from "./embed";
import { DATA_URL, loadCommunity } from "./source";
import {
  beam,
  strength,
  FREQUENCY_BANDS,
  tally,
  LINE_LIMIT,
  levelOf,
} from "./relationships";
import { resolvePerson } from "./pair-link";
import { mountSpotlight } from "./spotlight";
import "./style.css";
import "./river.css";
import "./city.css";
import { mountProjectBrowser, isProjectRoute } from "./city-wall";
import "./city-wall.css";

// Serif fonts load after first paint (shared with the homepage).
void import("../src/fonts.css");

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

function start(c: Community) {
  sky.setAttribute("aria-label", t.canvasLabel(c.count, c.linkCount));
  $("note-source").textContent = t.noteSource;
  const bar = document.querySelector<HTMLElement>(".bar")!;
  const intro = document.querySelector<HTMLElement>(".intro")!;
  const contacts = $("connections");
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
  let arrival = resolvePerson(c, location.hash);
  const leaveStreet = () => {
    if (arrival < 0) return;
    arrival = -1;
    if (streetView) skyline.relayout!();
  };
  const head = () => {
    const section = inWall
      ? $("maker-intro")
      : current() >= 0
        ? contacts
        : intro;
    const top = section.getBoundingClientRect().bottom;
    return top ? top + 14 : 68;
  };
  const foot = () => {
    if (inWall) {
      const hint = $("maker-hint");
      return getComputedStyle(hint).position === "fixed" ? 37 : 0;
    }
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
      // A historical month has no profile activity or current-day totals.
      if (month < c.months) {
        tip.hidden = true;
        if (member >= 0) skyline.highlight(-1);
        return;
      }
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
      if (introRunning || playing || month < c.months) {
        finishIntro();
        return;
      }
      if (member >= 0) chooseMember(member);
      else if (current() >= 0) clearFocus();
    },
    onTurn() {
      noteInteraction();
      tip.hidden = true;
    },
    onResize() {
      relayout();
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
    page: { foot, head, arrival: () => arrival },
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
  let streetView = initial.total > initial.width;
  arcs?.setLayout(initial);
  const spotlight = mountSpotlight(
    c,
    t,
    initial,
    (member, contact) => focusOn(member, { contact }),
    reducedMotion
  );
  let featured = spotlight.available;
  const activity = mountActivity(c, lang, skyline, kind => showMembers(kind));
  const baseUrl = () => location.pathname + location.search;

  // A selected author opens their actual work first. The wall links on to
  // their profile. The other lenses point straight at a profile.
  function chooseMember(member: number) {
    if (activity.lens === "makers" && c.linked[member]) {
      closeSearch();
      location.hash = "projects/makers/" + c.linked[member];
    } else focusOn(member, { push: current() >= 0 });
  }
  function showMembers(kind: MemberLens, navigate = true) {
    leaveStreet();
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
  $("swap").hidden = !spotlight.canSwap;
  const relayout = () => {
    const map = skyline.layout!();
    streetView = map.total > map.width;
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
  $("map-key").onclick = growthLabel.onclick = () =>
    showMapKey(info, lang, dateLabel.textContent ?? "");
  let shownMonth = -1;
  const updateTimeLabels = () => {
    const index = Math.max(0, Math.min(c.months - 1, Math.ceil(month) - 1));
    if (index !== shownMonth) {
      shownMonth = index;
      const { year, month: m } = calendar(c, index);
      dateLabel.textContent = t.month(year, m);
      monthInput.setAttribute("aria-valuetext", dateLabel.textContent);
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
    monthInput.value = String(index + 1);
    monthInput.style.setProperty(
      "--progress",
      `${(index / Math.max(1, c.months - 1)) * 100}%`
    );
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
    },
    labels: t.sheet,
  });

  // The selected window is the sole origin, including for members without links.
  // One count per distinct neighbour. Filter the exact same edge ids in
  // the map and in the list. A tap on a category never changes the subject.
  let chosenTie = 0;
  function describe(member: number) {
    const counts = tally(c, member);
    contacts.hidden = !counts[0];
    chosenTie = 0;
    skyline.setTie!(0);
    if (!counts[0]) return;
    const zh = lang === "zh";
    const title = contacts.querySelector("h2")!;
    const group = contacts.querySelector("div")!;
    const note = contacts.querySelector("p")!;
    const name = panel.name(member);
    title.textContent = zh ? name + " 的往来" : name + " · Connections";
    group.setAttribute(
      "aria-label",
      zh ? "按两人之间的互动次数筛选" : "Filter by interaction"
    );
    group.replaceChildren();
    const labels = [zh ? "全部" : "All", ...t.ties];
    const staffCounts = [0, 0, 0, 0, 0];
    for (const { member: other, pair } of neighbours(member)) {
      if (!c.staff.has(other)) continue;
      staffCounts[0]++;
      staffCounts[levelOf(c, pair)]++;
    }
    const select = (k: number) => {
      for (const item of group.children)
        item.setAttribute(
          "aria-pressed",
          String(item.getAttribute("data-tie") === String(k))
        );
      const staff = staffCounts[k];
      const parts: string[] = [];
      if (staff)
        parts.push(zh ? `含 ${staff} 位团队成员` : `Includes ${staff} staff`);
      if (counts[k] > LINE_LIMIT)
        parts.push(zh ? "图中选画部分连线" : "Selected lines shown");
      note.textContent = parts.join("　·　");
      note.hidden = !note.textContent;
    };
    for (const k of [0, 1, 2, 3, 4]) {
      if (!counts[k]) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.tie = String(k);
      button.setAttribute(
        "aria-label",
        zh
          ? `${k ? "互动" : ""}${labels[k]}，${counts[k]} 人`
          : `${labels[k]}, ${counts[k]} ${counts[k] === 1 ? "person" : "people"}`
      );
      const number = document.createElement("b");
      number.textContent = counts[k].toLocaleString("en-US");
      if (zh) {
        const suffix = document.createElement("small");
        suffix.textContent = "人";
        number.append(suffix);
      }
      const label = document.createElement("span");
      label.textContent = labels[k];
      if (k) {
        const style = beam(strength(FREQUENCY_BANDS[k - 1]));
        button.style.setProperty("--beam", `rgba(${style.rgb},${style.alpha})`);
        button.style.setProperty("--thickness", String(style.width / 3));
      }
      button.append(label, number);
      button.onclick = () => {
        if (chosenTie === k) return;
        chosenTie = k;
        skyline.setTie!(k);
        panel.filter(k);
        select(k);
      };
      group.append(button);
    }
    select(0);
  }
  const framePerson = (member: number) => {
    const reserved = isPhone()
      ? 0
      : city.clientWidth - panelElement.getBoundingClientRect().left + 18;
    contacts.style.setProperty("--reserved", reserved + "px");
    skyline.setInset!(reserved);
    skyline.highlight(member, true);
    skyline.setTie!(chosenTie);
    if (city.classList.contains("solitary"))
      skyline.centreWindow!(
        member,
        isPhone() ? 0.83 : 0.74,
        isPhone() ? 1.58 : 1.34
      );
    else if (isPhone() || skyline.view!().zoom > 1.01) skyline.fitAll!();
  };
  let beforeFocus: SkylineView | null = null;
  let profileFrom = "";
  const focusOn = (
    member: number,
    options: { push?: boolean; contact?: number } = {}
  ) => {
    if (member < 0 || member >= c.count) return;
    leaveStreet();
    closeSearch();
    finishIntro();
    if (month < c.months) showMonth(c.months);
    if (current() < 0) beforeFocus = skyline.view!();
    const from =
      activity.lens !== "everyone"
        ? memberHash(activity.lens)
        : history.state?.from;
    profileFrom = from ?? "";
    $("return").textContent = from?.startsWith("#projects")
      ? lang === "zh"
        ? "返回项目墙　×"
        : "Back to projects　×"
      : from
        ? lang === "zh"
          ? "返回筛选　×"
          : "Back to filter　×"
        : t.back;
    if (activity.lens !== "everyone") void activity.select("everyone");
    if (options.push && current() !== member) selected.push(member);
    else selected = [member];
    tip.hidden = true;
    const wasHidden = panelElement.hidden;
    panel.show(member);
    panelElement.classList.toggle("long-name", panel.name(member).length > 16);
    describe(member);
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
    // The list and sky use the same edge. Even a less frequent contact
    // outside the first 40 rows is reachable directly from their strand.
    if (options.contact !== undefined) {
      const row = () =>
        panelElement.querySelector<HTMLButtonElement>(
          `.people [data-member="${options.contact}"]`
        );
      if (!row())
        panelElement.querySelector<HTMLButtonElement>("[data-more]")?.click();
      const target = row();
      if (target) {
        if (isPhone())
          panelElement
            .querySelector<HTMLButtonElement>(".sheet-handle")!
            .click();
        const body = panelElement.querySelector<HTMLElement>(".panel-body")!;
        body.scrollTop =
          target.getBoundingClientRect().top -
          body.getBoundingClientRect().top -
          8;
        target.dataset.chosen = "true";
        target.focus({ preventScroll: true });
      }
    }
    // Reserve the sheet or the connection controls when the subject changes.
    skyline.relayout!();
  };

  const clearFocus = (navigate = true) => {
    selected = [];

    contacts.hidden = true;
    panel.hide();
    city.classList.remove("focused", "solitary");
    skyline.setInset!(0);
    skyline.highlight(-1);
    skyline.relayout!();
    if (beforeFocus) skyline.restoreView!(beforeFocus);
    else skyline.fitAll!();
    beforeFocus = null;
    if (navigate && (location.hash || history.state?.from)) {
      const from = profileFrom;
      if (from.startsWith("#projects")) {
        history.pushState(null, "", baseUrl() + from);
        address();
        return;
      }
      const previous = lensFromHash(from);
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
  // Both replay and scrubbing are temporary departures from the latest
  // snapshot. Only the current city can show a member or an activity lens.
  let beforeTimeline: { lens: MemberLens; view: SkylineView } | null = null;
  function enterTimeline() {
    if (beforeTimeline) return;
    leaveStreet();
    closeSearch();
    const lens = current() >= 0 ? lensFromHash(profileFrom) : activity.lens;
    if (current() >= 0) clearFocus(false);
    beforeTimeline = { lens, view: skyline.view!() };
    tip.hidden = true;
    skyline.highlight(-1);
    skyline.fitAll!();
    if (activity.lens !== "everyone") void activity.select("everyone");
    if (location.hash) history.pushState(null, "", baseUrl());
  }
  function resumeCity() {
    if (!beforeTimeline) return;
    const { lens, view } = beforeTimeline;
    beforeTimeline = null;
    skyline.restoreView!(view);
    if (lens !== "everyone") {
      void activity.select(lens);
      history.replaceState(null, "", baseUrl() + memberHash(lens));
    }
  }

  const startIntro = () => {
    introRunning = true;
    introStart = performance.now();
    showMonth(0);
    setPlayLabel();
  };

  const finishIntro = () => {
    if (!introRunning && !playing && month >= c.months) return;
    introRunning = false;
    playing = false;
    // (On a phone the view has been walking along with the building going up: it ends at today's.)
    showMonth(c.months, true);
    resumeCity();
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
    if (
      kind === "all" ||
      (kind === "out" && arrival >= 0 && skyline.view!().zoom <= 1)
    ) {
      leaveStreet();
      skyline.fitAll!();
    } else skyline.zoomStep!(kind === "in" ? 1 : -1);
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
    const value = Number(monthInput.value);
    enterTimeline();
    showMonth(value);
    if (value >= c.months) resumeCity();
    setPlayLabel();
  });
  playButton.addEventListener("click", () => {
    noteInteraction();
    enterTimeline();
    if (introRunning || playing) {
      introRunning = false;
      playing = false;
      showMonth(Math.max(1, Math.ceil(month)));
      if (month >= c.months) resumeCity();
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
        if (c.names[i]) return chooseMember(i);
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
    choose: chooseMember,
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
    finishIntro();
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
  const overviewMode = (showMember: boolean) => {
    leaveStreet();
    if (current() >= 0) clearFocus();
    leaveActivity();
    closeSearch();
    finishIntro();
    showMonth(c.months);
    setPlayLabel();
    skyline.fitAll!();
    noteInteraction();
    featured = showMember && spotlight.available;
  };
  const nextIntroduction = () => {
    if (!city.classList.contains("featured")) overviewMode(true);
    spotlight.next();
    if (
      location.hash.startsWith("#person/") ||
      location.hash.startsWith("#pair/")
    )
      history.replaceState(null, "", baseUrl());
  };
  $("swap").onclick = nextIntroduction;
  overview.onclick = () => {
    if (month < c.months) finishIntro();
    else if (skyline.view!().zoom > 1.001) skyline.fitAll!();
    else overviewMode(overview.textContent === t.person);
  };
  $("return").onclick = () => clearFocus();

  // ---------- Frames ----------
  // The serif title and numerals can change size once their font arrives, and with them the room
  // for the city.
  const edges = new ResizeObserver(() => skyline.relayout!());
  for (const element of [intro, contacts, bar]) edges.observe(element);
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = performance.now();
    else if (hiddenAt) {
      const gap = performance.now() - hiddenAt;
      if (introRunning) introStart += gap;
      if (playing) playStart += gap;
      hiddenAt = 0;
    }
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
        resumeCity();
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
        resumeCity();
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
      month >= c.months &&
      current() < 0 &&
      Math.abs(view.zoom - 1) < 0.001 &&
      Math.abs(view.pan) < 1;
    const filtering = activity.lens !== "everyone";
    const featuring = featured && atHome && !filtering;
    spotlight.show(featuring && find.hidden && !introRunning && !playing);
    if (spotlight.due(now, !tip.hidden || info.open)) nextIntroduction();
    const action =
      atHome && (!featured || filtering) && spotlight.available
        ? t.person
        : t.overview;
    if (overview.textContent !== action) overview.textContent = action;
    if (arcs && !featuring && !filtering && current() < 0) {
      // The full network is expensive on devices running software WebGL.
      // Draw it once at rest, or at a bounded cadence during the replay.
      const active = view.focus >= 0;
      const full = !featuring && !active && atHome;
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
  };

  // ---------- Addresses ----------
  const linkedIndex = new Map(c.linked.map((uid, i) => [uid, i]));
  const launch = $<HTMLAnchorElement>("wall-launch");
  launch.href = "#projects";
  const projects = mountProjectBrowser(
    c,
    lang,
    skyline,
    linkedIndex,
    member => {
      history.pushState(
        { from: location.hash },
        "",
        baseUrl() + "#" + c.linked[member]
      );
      address();
    }
  );
  let wallFrom = { hash: "", from: "" };
  let wallView: SkylineView | null = null;
  const exitWall = $("wall-close");
  exitWall.onclick = () => {
    history.pushState({ from: wallFrom.from }, "", baseUrl() + wallFrom.hash);
    address();
  };

  // A wall topic, an author's shelf and an individual window can all be
  // bookmarked. Browser Back also restores the visitor's wall and search.
  function address() {
    // An explicit route supersedes a paused or running replay.
    beforeTimeline = null;
    finishIntro();
    const uid = location.hash.slice(1);
    const member = uid ? linkedIndex.get(uid) : undefined;
    const opening = isProjectRoute(uid);
    if (inWall !== opening) {
      if (opening && !wallView) {
        const profile = current() >= 0 && c.linked[current()];
        wallFrom = profile
          ? { hash: "#" + profile, from: profileFrom }
          : { hash: memberHash(activity.lens), from: "" };
        leaveStreet();
        wallView = beforeFocus ?? skyline.view!();
      }
      if (current() >= 0) clearFocus(false);
      closeSearch();
      finishIntro();
      noteInteraction();
      tip.hidden = true;
      if (opening) {
        exitWall.textContent = wallFrom.hash.startsWith("#people/")
          ? lang === "zh"
            ? "返回筛选　×"
            : "Back to filter　×"
          : wallFrom.hash
            ? lang === "zh"
              ? "返回成员　×"
              : "Back to member　×"
            : t.back;
        if (activity.lens !== "everyone") void activity.select("everyone");
        showMonth(c.months);
        spotlight.show(false);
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
    else if (member !== undefined && member !== current()) {
      if (wallView && !history.state?.from?.startsWith("#projects")) {
        skyline.restoreView!(wallView);
        wallView = null;
      }
      focusOn(member);
    } else if (member === undefined) {
      const kind = lensFromHash(location.hash);
      if (current() >= 0) clearFocus(false);
      if (kind !== "everyone" || activity.lens !== kind)
        showMembers(kind, false);
      if (/^#(person|pair)\//.test(location.hash)) {
        const back = resolvePerson(c, location.hash);
        if (back !== arrival) {
          arrival = back;
          skyline.relayout!();
        }
        featured = spotlight.restore(location.hash);
        if (!streetView) skyline.fitAll!();
      }
      if (wallView) {
        skyline.restoreView!(wallView);
        wallView = null;
      }
    }
  }
  window.addEventListener("hashchange", address);
  updateTimeLabels();
  setPlayLabel();
  address();
  if (!inWall && current() < 0 && activity.lens === "everyone")
    spotlight.show(featured && !introRunning);
  requestAnimationFrame(now => {
    frame(now);
    delete city.dataset.boot;
  });
}

// Leave the real, non-interactive skyline on screen until the first frame.
// Never silently strand the visitor if data is unavailable or setup throws.
void loadCommunity()
  .then(community => {
    if (community) start(community);
    else city.dataset.boot = "failed";
  })
  .catch(() => {
    city.dataset.boot = "failed";
  });
