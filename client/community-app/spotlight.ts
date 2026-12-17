import { placeLabel } from "./place-label";
import {
  levelOf,
  sampledFirst,
  beam,
  strengthOf,
  interactions,
  HOT,
  GOLD,
} from "./relationships";
import { flightPath, selectCrossing, type WindowPoint } from "./skyline-motion";
import { attachTour } from "./member-tour";
import { activeMembers, drawOrder, rememberIntro } from "./discovery";
import { personHash, resolvePair, resolvePerson } from "./pair-link";
import { neighboursOf, type Community } from "./data";
import type { SkylineLayout } from "./embed";
import type { Copy } from "./copy";

// Do the composition check once, before drawing lots. A member should
// have enough visible connections to show the scale in different parts
// of the skyline. Never move a window to improve the composition.
export function featuredMembers(c: Community, map: SkylineLayout) {
  const pool = activeMembers(c);
  const clear = pool.filter(member => {
    const x = map.winX[member] / map.width,
      y = map.winY[member] / map.ground;
    if (x < 0.11 || x > 0.89 || y < 0.49 || y > 0.963) return false;
    let low = 1,
      high = 0,
      strong = 0;
    for (let k = c.offsets[member]; k < c.offsets[member + 1]; k++) {
      const pair = c.adjacency[k];
      const other = c.pairA[pair] === member ? c.pairB[pair] : c.pairA[pair];
      const u = map.winX[other] / map.width;
      low = Math.min(low, u);
      high = Math.max(high, u);
      if (interactions(c, pair) >= 4) strong++;
    }
    return high - low >= 0.52 && strong >= 2;
  });
  return clear.length >= 2 ? clear : pool;
}

export function fanFor(
  c: Community,
  member: number,
  map: SkylineLayout,
  limit: number
) {
  const links = neighboursOf(c, member).map(n => ({
    ...n,
    level: levelOf(c, n.pair),
    count: interactions(c, n.pair),
  }));
  return sampledFirst(
    links,
    limit,
    link => map.winX[link.member] / map.width
  ).slice(0, limit);
}

export function mountSpotlight(
  c: Community,
  t: Copy,
  initial: SkylineLayout,
  open: (member: number, contact?: number) => void,
  reducedMotion: boolean
) {
  const city = document.getElementById("city")!;
  const host = document.getElementById("spotlight")!;
  const svg = host.querySelector("svg")!;
  const label = host.querySelector("button")!;
  const activity = document.getElementById("activity")!;
  const idFor = (i: number) => personHash(c.linked[i]);
  const surface = "city";
  let candidates = featuredMembers(c, initial);
  const control = document.querySelector<HTMLButtonElement>("#member-tour")!;
  const tour = attachTour(control, t.htmlLang === "en", reducedMotion);
  const hover = window.matchMedia("(hover: hover)");
  let pressing = false;
  const release = () => {
    pressing = false;
  };
  host.addEventListener("pointerdown", () => {
    pressing = true;
  });
  window.addEventListener("pointerup", release, true);
  window.addEventListener("pointercancel", release, true);
  window.addEventListener("blur", release);
  // Bookmarks and navigation through the project wall must never be
  // treated as random draws. Defer creating that deck until it is used.
  let choices: number[] = [];
  // Rank the actual fan, since some strong contacts can be staff members
  // or too close together to be distinct on the current screen. Recently
  // seen people stay at the back even when their composition is good.
  function shuffle() {
    const { width, ground, skyTop, winX, winY, dpr } = map;
    const limit = width / dpr <= 760 ? 3 : 4;
    const visible = candidates.filter(
      i => winX[i] > width * 0.04 && winX[i] < width * 0.96
    );
    const preferred = new Set(
      visible.filter(source => {
        const shot = selectCrossing(
          c,
          source,
          i => [winX[i], winY[i]],
          width,
          skyTop,
          ground - 6 * dpr,
          limit,
          dpr
        );
        if (!shot || shot.branches.length < 2) return false;
        return [shot.main, ...shot.branches].some(
          link =>
            interactions(c, link.pair) >= 6 &&
            Math.abs(winX[link.member] - winX[source]) > 0.32 * width
        );
      })
    );
    return drawOrder(
      visible.length ? visible : candidates,
      idFor,
      surface,
      Math.random,
      i => preferred.has(i)
    );
  }

  let map = initial,
    visible = false,
    index = -1,
    member = -1;
  function restore(hash: string) {
    const id = resolvePerson(c, hash);
    const pick = id >= 0 ? id : resolvePair(c, hash)?.a;
    if (pick === undefined) return false;
    member = pick;
    if (hash.endsWith("?paused=1")) tour.setPaused(true);
    tour.reset();
    index = choices.indexOf(member);
    if (visible) draw();
    return true;
  }
  function advance() {
    if (!candidates.length) return;
    if (index + 1 >= choices.length) {
      choices = shuffle();
      index = -1;
      // A visitor who arrived via a member link has already seen that
      // person. Put them last without storing the link in the history.
      const seen = choices.indexOf(member);
      if (seen >= 0) choices.push(...choices.splice(seen, 1));
    }
    member = choices[++index];
    tour.reset();
    rememberIntro(surface, idFor(member));
  }
  label.onclick = () => open(member);
  // An individual strand also identifies the other end in the panel.
  // Empty space remains transparent to window gestures.
  svg.onclick = event => {
    const pair = (event.target as Element).closest<SVGGElement>(
      "[data-contact]"
    );
    open(member, pair ? Number(pair.dataset.contact) : undefined);
  };
  function draw() {
    const { winX, winY, dpr, width, ground } = map;
    const w = width / dpr;
    const shore = ground / dpr;
    const compact = w <= 760;
    const point = (i: number): WindowPoint => [winX[i] / dpr, winY[i] / dpr];
    const [x, y] = point(member);
    const top = Math.max(
      66,
      map.skyTop / dpr,
      activity.getBoundingClientRect().bottom + 12
    );
    const limit = compact ? 3 : 4;
    const crossing = selectCrossing(
      c,
      member,
      point,
      w,
      top,
      shore - 6,
      limit,
      1
    );
    const links = crossing
      ? [crossing.main, ...crossing.branches]
      : fanFor(c, member, map, limit + 1);
    const curves = links.map(({ member: to }, i) =>
      flightPath(x, y, ...point(to), top + i * 13)
    );

    const name = label.querySelector("b")!;
    const detail = label.querySelector("span")!;
    name.textContent = c.names[member];
    const en = t.htmlLang === "en";
    const total = c.degree[member];
    detail.textContent =
      (en
        ? total + (total === 1 ? " person" : " people")
        : t.connected(total)) + " →";
    label.setAttribute(
      "aria-label",
      c.names[member] + " · " + t.connected(total)
    );
    if (name.scrollWidth > name.clientWidth)
      detail.textContent = total + (en ? "" : "人") + " →";
    const at = placeLabel(
      x,
      y,
      w,
      top,
      shore,
      label.offsetWidth,
      label.offsetHeight,
      curves
    );
    label.style.left = at.left + "px";
    label.style.top = at.top + "px";
    // Text uses textContent. Only geometry, counts and palette constants enter SVG.
    const paths = links.map(({ pair, member: contact }, i) => {
      const curve = curves[i];
      const [a, b] = curve.slice(6);
      const d = `M${x} ${y} C${curve.slice(2).join(" ")}`;
      const light = beam(strengthOf(c, pair));
      const weight = light.width * (compact ? 0.86 : 1);
      const glow =
        light.alpha > 0.65
          ? `<path class="strand" d="${d}" stroke-width="${weight * 3.4}" opacity=".14" pathLength="1"/>`
          : "";
      return `<g style="color:rgb(${light.rgb});--delay:${180 + 65 * i}ms" data-contact="${contact}" data-count="${interactions(c, pair)}">
        <path class="strand-target" d="${d}" stroke-width="9" opacity="0"/>
        <g opacity="${light.alpha}">
          ${glow}<path class="strand" d="${d}" stroke-width="${weight}" pathLength="1"/>
          <rect class="destination" x="${a - weight - 1}" y="${b - weight - 1}" width="${2 + 2 * weight}" height="${2 + 2 * weight}" fill="currentColor"/>
        </g></g>`;
    });
    const r = compact ? 9 : 12;
    svg.innerHTML =
      paths.reverse().join("") +
      `<circle class="window-ring" cx="${x}" cy="${y}" r="${r}" fill="#08292255" stroke="white" stroke-width="2"/>
    <rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" fill="${total >= HOT ? "rgb(" + GOLD + ")" : "white"}"/>
    <circle class="origin-target" cx="${x}" cy="${y}" r="18" fill="transparent"/>`;
  }
  // Reposition only on geometry changes, never once per frame. Replacing
  // SVG nodes on every resize notification would restart the entrance.
  document.fonts?.ready.then(() => {
    if (visible) draw();
  });
  return {
    available: member >= 0 || candidates.length > 0,
    canSwap: candidates.length > 1,
    restore,
    resize(next: SkylineLayout) {
      const changed = map.total > map.width !== next.total > next.width;
      map = next;
      if (changed) {
        candidates = featuredMembers(c, next);
        choices = [];
        index = -1;
        if (next.winX[member] > next.width) advance();
      }
      if (visible) draw();
    },
    next() {
      advance();
      if (visible) draw();
    },
    due(now: number, reading: boolean) {
      if (!visible || candidates.length < 2) return false;
      const held =
        reading ||
        pressing ||
        label.matches(":focus-visible") ||
        (hover.matches && (label.matches(":hover") || svg.matches(":hover")));
      const change = tour.tick(now, held);
      const retiring =
        !held && !reducedMotion && !tour.paused && tour.progress > 0.9;
      const opacity = retiring ? String(10 * (1 - tour.progress)) : "";
      if (svg.style.opacity !== opacity) svg.style.opacity = opacity;
      return change;
    },
    show(on: boolean) {
      if (on && member < 0) advance();
      const show = on && member >= 0;
      if (show === visible) return;
      visible = show;
      control.hidden = !show || candidates.length < 2;
      if (show) tour.reset();
      else svg.style.opacity = "";
      host.hidden = !show;
      city.classList.toggle("featured", show);
      if (visible) draw();
    },
  };
}
