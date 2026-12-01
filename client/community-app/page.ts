/**
 * city.lizheng.ai: Superlinear Academy as a city at night, seen from across the water
 * (docs/community-graph.md). The same skyline as on the homepage, filling the window: every
 * month a building, every member a window. Here the sky above it holds what the homepage only
 * hints at: a line of light between every two members who have liked or answered each other.
 *
 * On arrival the city is built month by month from August 2024, and the lines with it. After
 * that, point at a window to see who it is, click to look at one person: their lines, and a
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
import { Arcs } from "./arcs";
import { COPY, formatNumber, type Copy, type Lang } from "./copy";
import { FaceChips } from "./faces";
import { calendar, neighboursOf, type Community, type Neighbour } from "./data";
import { PersonPanel, type FaceSheet } from "./panel";
import { attachSearch } from "./search";
import { attachSheet } from "./sheet";
import { mountSkyline } from "./skyline";
import { DATA_URL, loadCommunity } from "./source";
import "./style.css";

// Serif fonts load after first paint (see fonts.css).
void import("./fonts.css");

/** How long the city takes to go up on arrival. */
const INTRO_SECONDS = 9;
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
  if (lang === "en") {
    $<HTMLAnchorElement>("home").href = "https://www.lizheng.ai/en";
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
  $("note").textContent = t.note(t.date(c.generatedAt));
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
  let headRoom = 0;
  const foot = () => {
    const rect = bar.getBoundingClientRect();
    if (rect.height > 0) footRoom = city.clientHeight - rect.top;
    return footRoom;
  };
  const head = () => {
    if (!isPhone()) return 0;
    const rect = $("find").getBoundingClientRect();
    if (rect.height > 0) headRoom = rect.bottom;
    return headRoom;
  };
  // On a phone the search sits under the introduction, wherever that ends.
  const placeFind = () => {
    if (isPhone() && !city.classList.contains("focused"))
      city.style.setProperty(
        "--find-top",
        `${Math.round(intro.getBoundingClientRect().bottom + 12)}px`
      );
  };
  placeFind();
  const skyline = mountSkyline({
    canvas: sky,
    data: c,
    reducedMotion,
    coarse,
    onHover(member, x, y) {
      if (member >= 0 && member !== current()) showTip(member, x, y);
      else tip.hidden = true;
    },
    onPick(member) {
      noteInteraction();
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
      placeFind();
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
    page: { foot, head },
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
    } catch {
      arcs = null;
    }
  });
  const relayout = () => {
    arcs?.setLayout(skyline.layout!());
  };
  relayout();

  // ---------- Months ----------
  // Under the timeline: the month shown, and how many members and connections the city had by
  // then (counting up during the opening).
  const dateLabel = $("date");
  const growthLabel = $("growth");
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
    keepClear = [intro, bar, panelElement, $("find"), zoomControls]
      .filter(element => !element.hidden)
      .map(element => element.getBoundingClientRect())
      .filter(rect => rect.width > 0 && rect.height > 0);
  };

  // ---------- Looking at someone ----------
  const focusOn = (member: number, options: { push?: boolean } = {}) => {
    if (member < 0 || member >= c.count) return;
    finishIntro();
    if (month < c.months) showMonth(c.months);
    if (options.push && current() !== member) selected.push(member);
    else selected = [member];
    tip.hidden = true;
    const wasHidden = panelElement.hidden;
    panel.show(member);
    // Each person gets their own address, so back and forward walk between them.
    const hash = c.linked[member] ? `#${c.linked[member]}` : "";
    if (location.hash !== hash)
      history.pushState(null, "", hash || location.pathname + location.search);
    city.classList.add("focused");
    sheet.open(wasHidden);
    city.style.setProperty(
      "--sheet-peek",
      `${Math.round(sheet.peekHeight())}px`
    );
    // Beside the panel, the city keeps to the room the panel leaves.
    skyline.setInset!(
      isPhone() ? 0 : city.clientWidth - panelElement.getBoundingClientRect().left + 18
    );
    skyline.highlight(member, true);
    chips.show(member, neighbours(member));
    refreshKeepClear();
  };

  const clearFocus = () => {
    selected = [];
    chips.show(-1, []);
    panel.hide();
    city.classList.remove("focused");
    skyline.setInset!(0);
    skyline.highlight(-1);
    if (location.hash)
      history.pushState(null, "", location.pathname + location.search);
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
    chips.show(-1, []);
    panel.hide();
    city.classList.remove("focused");
    skyline.setInset!(0);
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
    if (event.key === "Escape") {
      if (document.activeElement === findInput) search.leave();
      else if (current() >= 0) clearFocus();
    } else if (event.key === "/" && document.activeElement !== findInput) {
      event.preventDefault();
      findInput.focus();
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
    showMonth(Number(monthInput.value));
    setPlayLabel();
  });
  playButton.addEventListener("click", () => {
    noteInteraction();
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
    // Someone with a name and at least one connection.
    for (let attempt = 0; attempt < 50; attempt++) {
      const member = c.ranked[Math.floor(Math.random() * c.ranked.length)];
      if (c.names[member]) {
        focusOn(member);
        return;
      }
    }
  };
  const search = attachSearch(findInput, $("find-list"), c, t, {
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

  // ---------- Frames ----------
  // The serif title and numerals can change size once their font arrives, and with them the room
  // for the city.
  document.fonts?.ready.then(() => {
    placeFind();
    skyline.relayout!();
  });

  let odd = false;
  let wasNear = false;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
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
    // Phones draw the sky every other frame: its lights move slowly.
    odd = !odd;
    const view = skyline.view!();
    // Magnified, the picture has the page: its title and timeline stand back.
    const near = view.zoom > 1.25;
    if (near !== wasNear) {
      wasNear = near;
      city.classList.toggle("near", near);
    }
    if (arcs && !(coarse && odd && !introRunning && !playing))
      arcs.draw(view, now, reducedMotion, skyline.roofline!);
    if (current() >= 0)
      chips.place(
        skyline.locate,
        `${view.zoom.toFixed(4)} ${Math.round(view.pan)} ${Math.round(view.panY)} ${city.clientWidth} ${city.clientHeight} ${sheet.peekHeight() | 0}`,
        keepClear,
        city.clientWidth,
        city.clientHeight
      );
  };

  // ---------- Addresses ----------
  const linkedIndex = new Map(c.linked.map((uid, i) => [uid, i]));
  // Back and forward (or an edited address) move between people.
  window.addEventListener("hashchange", () => {
    const uid = decodeURIComponent(location.hash.replace(/^#/, ""));
    const member = linkedIndex.get(uid);
    if (member !== undefined && member !== current()) focusOn(member);
    else if (!uid && current() >= 0) clearFocus();
  });
  const fromHash = decodeURIComponent(location.hash.replace(/^#/, ""));
  // A recording or a test can ask for the city already built (development only).
  const skipIntro =
    import.meta.env?.DEV &&
    (window as unknown as { __cityTune?: { skipIntro?: boolean } }).__cityTune
      ?.skipIntro;
  updateTimeLabels();
  if (fromHash && linkedIndex.has(fromHash)) {
    setPlayLabel();
    requestAnimationFrame(() => focusOn(linkedIndex.get(fromHash)!));
  } else if (reducedMotion || skipIntro) {
    setPlayLabel();
  } else {
    startIntro();
  }
  requestAnimationFrame(frame);
}

loadCommunity().then(community => {
  if (community) start(community);
  else fail(t.failed);
});
