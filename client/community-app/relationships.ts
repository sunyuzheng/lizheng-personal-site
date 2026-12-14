import { type Community } from "./data";

// Selection is independent of reach (window) and frequency (link).
export const FOCUS = "246, 255, 252";
export const GOLD = "255, 201, 86";
export const HOT = 50;
// One light scale across the whole city. Each doubling advances a quarter
// of the range; 16 or more is the top 1% of public edges in December 2026.
export const SATURATION = 16;
export function interactions(c: Community, pair: number) {
  return c.likes[pair] + c.pairComments[pair];
}
export function strength(count: number) {
  return Math.min(1, Math.log2(Math.max(1, count)) / Math.log2(SATURATION));
}
export function strengthOf(c: Community, pair: number) {
  return strength(interactions(c, pair));
}
const beamStyles = Array.from({ length: 257 }, (_, i) => {
  const t = i / 256;
  return {
    rgb: `255, ${Math.round(238 - 37 * t)}, ${Math.round(210 - 124 * t)}`,
    width: 0.9 + 1.65 * t,
    alpha: 0.38 + 0.62 * t,
  };
});
export function beam(s: number) {
  return beamStyles[Math.round(Math.max(0, Math.min(1, s)) * 256)];
}

// Group exact counts in the controls; the line itself is continuous up to the cap.
export const FREQUENCY_BANDS = [1, 2, 4, 8];
export function levelOf(c: Community, pair: number) {
  const n = interactions(c, pair);
  return n >= FREQUENCY_BANDS[3]
    ? 4
    : n >= FREQUENCY_BANDS[2]
      ? 3
      : n >= FREQUENCY_BANDS[1]
        ? 2
        : 1;
}

// One window per member. Unique neighbours include the team and count once
// even after a hundred exchanges. No per-screen rescaling or random colour.
export const LAMPS = [
  "rgba(156, 200, 183, .18)",
  "rgba(245, 217, 172, .50)",
  "rgba(250, 228, 188, .72)",
  "rgba(255, 239, 201, .93)",
  "#fff8da",
  "rgb(" + GOLD + ")",
];
export function lampLevel(people: number) {
  return people >= HOT
    ? 5
    : people >= 20
      ? 4
      : people >= 8
        ? 3
        : people >= 3
          ? 2
          : people > 0
            ? 1
            : 0;
}
export function shaderColour(s: number) {
  return (
    "vec3(" +
    beam(s)
      .rgb.split(",")
      .map(n => (Number(n) / 255).toFixed(4))
      .join(",") +
    ")"
  );
}

/** Lines with at least a comment that were busy in the last two months. */
export function busyPairs(c: Community) {
  const pairs: number[] = [];
  for (let k = 0; k < c.pairCount; k++)
    if (
      c.pairLast[k] >= c.months - 2 &&
      c.tie[k] >= 2 &&
      !c.staff.has(c.pairA[k]) &&
      !c.staff.has(c.pairB[k])
    )
      pairs.push(k);
  return pairs;
}

export const LINE_LIMIT = 24;
export function tally(c: Community, member: number) {
  const counts = [c.degree[member], 0, 0, 0, 0];
  for (let k = c.offsets[member]; k < c.offsets[member + 1]; k++)
    counts[levelOf(c, c.adjacency[k])]++;
  return counts;
}

// Approximate the mix of the whole neighbourhood when only a sample fits.
// Reserve one slot per non-empty category, then fill by largest deficit.
// Callers supply strongest first. When given a horizontal position, keep
// the strongest in each band and spread the rest across the skyline before
// repeating a column. Never move endpoints or alter frequency counts.
export function sampledFirst<T extends { level: number }>(
  links: T[],
  limit: number,
  position?: (link: T) => number
) {
  if (links.length <= limit) return links;
  const groups = [4, 3, 2, 1]
    .map(level => links.filter(link => link.level === level))
    .filter(group => group.length);
  const taken = groups.map(() => 0);
  for (let i = 0; i < limit; i++) {
    let best = -1,
      score = -Infinity;
    groups.forEach((group, k) => {
      if (taken[k] >= group.length) return;
      const deficit =
        taken[k] === 0
          ? Infinity
          : (limit * group.length) / links.length - taken[k];
      if (deficit > score) {
        best = k;
        score = deficit;
      }
    });
    taken[best]++;
  }

  const front: T[] = [],
    rest: T[] = [];
  groups.forEach((group, k) => {
    const quota = taken[k];
    if (!position || quota <= 1 || quota === group.length) {
      front.push(...group.slice(0, quota));
      rest.push(...group.slice(quota));
      return;
    }

    // Size sectors by this band's quota. If all 24 slots were used as
    // sectors for a band with just four slots, early months would dominate.
    const bins = new Set<number>();
    const later: T[] = [];
    for (const item of group) {
      const bin = Math.min(quota - 1, Math.floor(position(item) * quota));
      if (bins.has(bin)) later.push(item);
      else {
        bins.add(bin);
        front.push(item);
      }
    }
    const extra = quota - bins.size;
    front.push(...later.slice(0, extra));
    rest.push(...later.slice(extra));
  });
  return front.concat(rest);
}
