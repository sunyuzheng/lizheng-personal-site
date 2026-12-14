import { levelOf, sampledFirst, TINT, HOT, GOLD } from "./relationships";
import { resolvePair, resolvePerson } from "./pair-link";
import { neighboursOf, type Community } from "./data";
import type { SkylineLayout } from "./embed";
import type { Copy } from "./copy";

// Select windows with room on both sides. The selection score never
// changes a relationship level or normalises it against this person's best tie.
export function featuredMembers(c: Community, map: SkylineLayout) {
  const options: { member: number; score: number }[] = [];
  for (let i = 0; i < c.count; i++) {
    const n = c.degree[i];
    if (n < 6 || n > 90 || !c.linked[i] || !c.names[i] || c.staff.has(i))
      continue;
    const x = map.winX[i] / map.width,
      y = map.winY[i] / map.ground;
    const score =
      Math.abs(x - 0.56) + Math.abs(y - 0.76) * 0.55 + Math.abs(n - 23) * 0.002;
    options.push({ member: i, score });
  }
  return options
    .sort((a, b) => a.score - b.score)
    .slice(0, 36)
    .map(o => o.member);
}

// Keep every tie for a small network. In a crowded one, reserve space
// for the sustained links, then favour distinct parts of the skyline.
export function fanFor(
  c: Community,
  member: number,
  map: SkylineLayout,
  limit: number
) {
  const links = neighboursOf(c, member)
    .map(n => ({ ...n, level: levelOf(c, n.pair) }))
    .sort((a, b) => b.level - a.level);
  const bins = new Set<number>();
  const front: typeof links = [],
    rest: typeof links = [];
  for (const link of links) {
    const bin = Math.floor((map.winX[link.member] / map.width) * limit * 1.5);
    (link.level === 4 || !bins.has(bin) ? front : rest).push(link);
    bins.add(bin);
  }
  return sampledFirst(front.concat(rest), limit).slice(0, limit);
}

export function mountSpotlight(
  c: Community,
  t: Copy,
  initial: SkylineLayout,
  open: (member: number) => void
) {
  const city = document.getElementById("city")!;
  const host = document.getElementById("spotlight")!;
  const svg = host.querySelector("svg")!;
  const label = host.querySelector("button")!;
  const activity = document.getElementById("activity")!;
  const choices = featuredMembers(c, initial);
  let map = initial,
    visible = false,
    index = 0,
    member = choices[0];
  function restore(hash: string) {
    const id = resolvePerson(c, hash);
    const pick = id >= 0 ? id : resolvePair(c, hash)?.a;
    if (pick === undefined) return false;
    member = pick;
    index = choices.indexOf(member);
    if (visible) draw();
    return true;
  }
  restore(location.hash);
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
      .map(({ member: to, level, pair }, i) => {
        const a = winX[to] / dpr,
          b = winY[to] / dpr;
        const room = Math.min(y, b) - start - 8;
        const rise = Math.min(
          Math.max(12, room),
          Math.abs(x - a) * 0.28 + (compact ? 36 : 70) + (pair % 33)
        );
        const peak = Math.min(y, b) - rise;
        const offset =
          Math.abs(x - a) < 44
            ? (x < w * 0.5 ? 1 : -1) * (35 + (pair % 45))
            : 0;
        const path = `M${x} ${y} C${x + (a - x) * 0.16} ${peak},${a + (x - a) * 0.16 + offset} ${peak},${a} ${b}`;
        const weight = [0, 1, 1.2, 1.55, 2.35][level];
        return `<g style="color:rgb(${TINT[level]})" data-level="${level}">
        <path class="strand-target" d="${path}" stroke-width="9" opacity="0"/>
        <path class="strand" d="${path}" opacity="${[0, 0.52, 0.75, 0.88, 1][level]}" stroke-width="${weight}" pathLength="1"/>
        ${i % 3 === 0 ? `<path class="glint" style="animation-delay:${(i / 3) * -0.68}s" d="${path}" stroke-width="${weight + 1.35}" pathLength="1"/>` : ""}
        <circle cx="${a}" cy="${b}" r="${weight + 1.35}" fill="currentColor"/></g>`;
      });
    svg.innerHTML =
      paths.join("") +
      `<path d="M${mid} ${start} L${x} ${y}" stroke-dasharray="2 4" opacity=".65"/>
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
    available: member !== undefined,
    canSwap: choices.length > 1,
    restore,
    resize(next: SkylineLayout) {
      map = next;
      if (visible) draw();
    },
    next() {
      if (!choices.length) return;
      index = (index + 1) % choices.length;
      member = choices[index];
      if (visible) draw();
    },
    show(on: boolean) {
      const show = on && member !== undefined;
      if (show === visible) return;
      visible = show;
      host.hidden = !show;
      city.classList.toggle("featured", show);
      if (visible) draw();
    },
  };
}
