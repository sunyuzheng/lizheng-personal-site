import {
  levelOf,
  sampledFirst,
  beam,
  strengthOf,
  interactions,
  HOT,
  GOLD,
} from "./relationships";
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
  open: (member: number) => void,
  reducedMotion: boolean
) {
  const city = document.getElementById("city")!;
  const host = document.getElementById("spotlight")!;
  const svg = host.querySelector("svg")!;
  const label = host.querySelector("button")!;
  const activity = document.getElementById("activity")!;
  const idFor = (i: number) => personHash(c.linked[i]);
  const surface = "city";
  const candidates = featuredMembers(c, initial);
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
  host.onanimationend = e => {
    if (e.target === host) host.classList.remove("changing");
  };
  // Bookmarks and navigation through the project wall must never be
  // treated as random draws. Defer creating that deck until it is used.
  let choices: number[] = [];
  const shuffle = () => drawOrder(candidates, idFor, surface);

  let map = initial,
    visible = false,
    index = -1,
    member = -1;
  function restore(hash: string) {
    const id = resolvePerson(c, hash);
    const pick = id >= 0 ? id : resolvePair(c, hash)?.a;
    if (pick === undefined) return false;
    member = pick;
    tour.reset();
    index = choices.indexOf(member);
    if (visible) draw();
    return true;
  }
  restore(location.hash);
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
  // A tap on the actual ring or strand has the same target as its label.
  // The empty space around it stays transparent to window gestures.
  svg.onclick = () => open(member);
  function draw() {
    const { winX, winY, dpr, width, ground } = map;
    const w = width / dpr,
      x = winX[member] / dpr,
      y = winY[member] / dpr;
    const compact = w <= 760;
    label.querySelector("b")!.textContent = c.names[member];
    label.querySelector("span")!.textContent =
      (t.htmlLang === "en"
        ? c.degree[member] + (c.degree[member] === 1 ? " person" : " people")
        : t.connected(c.degree[member])) + "  →";
    const half = label.offsetWidth / 2;
    const mid = Math.min(w - half - 12, Math.max(half + 12, x));
    const above = activity.getBoundingClientRect();
    const top = Math.max(
      above.right > mid - half - 12 ? above.bottom + 12 : 78,
      Math.min(y - 130, (ground / dpr) * 0.34)
    );
    label.style.left = mid + "px";
    label.style.top = top + "px";
    const start = top + label.offsetHeight;
    // Text uses textContent. Only numeric values and palette constants enter the SVG.
    const paths = fanFor(c, member, map, compact ? 10 : 16)
      .reverse()
      .map(({ member: to, count, pair }, i) => {
        const a = winX[to] / dpr,
          b = winY[to] / dpr;
        const room = Math.min(y, b) - start - 8;
        const rise = Math.min(
          Math.max(12, room),
          Math.abs(x - a) * 0.35 +
            (compact ? 42 : 70) +
            (pair % 53) +
            room * (compact ? 0.19 : 0.1)
        );
        const peak = Math.min(y, b) - rise;
        const offset =
          Math.abs(x - a) < 44
            ? (x < w * 0.5 ? 1 : -1) * (35 + (pair % 45))
            : 0;
        const path = `M${x} ${y} C${x + (a - x) * 0.16} ${peak},${a + (x - a) * 0.16 + offset} ${peak},${a} ${b}`;
        const s = strengthOf(c, pair);
        const { rgb, width: weight, alpha } = beam(s);
        const glow =
          s > 0.55
            ? `<path d="${path}" stroke-width="${weight * 3.4}" opacity="${0.09 * s}"/>`
            : "";
        return `<g style="color:rgb(${rgb})" data-count="${count}">
        <path class="strand-target" d="${path}" stroke-width="9" opacity="0"/>
        <g opacity="${alpha}">${glow}<path class="strand" d="${path}" stroke-width="${weight}" pathLength="1"/>
        ${i % 3 === 0 ? `<path class="glint" style="animation-delay:${(i / 3) * -0.74}s" d="${path}" stroke-width="${weight + 1}" pathLength="1"/>` : ""}
        <circle cx="${a}" cy="${b}" r="${1.65 + 1.6 * s}" fill="currentColor"/></g></g>`;
      });
    svg.innerHTML =
      paths.join("") +
      `<path d="M${mid} ${start} L${x} ${y}" stroke-dasharray="2 4" opacity=".44"/>
    <circle cx="${x}" cy="${y}" r="17" fill="#08292288"/>
    <circle cx="${x}" cy="${y}" r="11" fill="none" stroke="white" stroke-width="2"/>
    <circle cx="${x}" cy="${y}" r="4" fill="${c.degree[member] >= HOT ? "rgb(" + GOLD + ")" : "white"}"/>
    <circle class="origin-target" cx="${x}" cy="${y}" r="20" fill="transparent"/>`;
  }
  const observer = new ResizeObserver(() => {
    if (visible) draw();
  });
  observer.observe(activity);
  observer.observe(label);
  return {
    available: member >= 0 || candidates.length > 0,
    canSwap: candidates.length > 1,
    restore,
    resize(next: SkylineLayout) {
      map = next;
      if (visible) draw();
    },
    next() {
      advance();
      if (visible) {
        draw();
        if (!reducedMotion) host.classList.add("changing");
      }
    },
    due(now: number, reading: boolean) {
      if (!visible || candidates.length < 2) return false;
      return tour.tick(
        now,
        reading ||
          pressing ||
          label.matches(":focus-visible") ||
          (hover.matches && (label.matches(":hover") || svg.matches(":hover")))
      );
    },
    show(on: boolean) {
      if (on && member < 0) advance();
      const show = on && member >= 0;
      if (show === visible) return;
      visible = show;
      control.hidden = !show || candidates.length < 2;
      if (show) tour.reset();
      else host.classList.remove("changing");
      host.hidden = !show;
      city.classList.toggle("featured", show);
      if (visible) draw();
    },
  };
}
