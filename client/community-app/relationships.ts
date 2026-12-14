import { type Community } from "./data";

// A ring means "selected". It is independent of window brightness and of
// the colour of each relationship. Level 4 is a subset of graph level 3.
export const FOCUS = "246, 255, 252";
export const GOLD = "255, 201, 86";
export const TINT = [
  "",
  "148, 193, 209",
  "246, 238, 218",
  "97, 236, 184",
  GOLD,
];
export const HOT = 50;
export const MIN_REPLIES = 4;
export const MONTH_GAP = 2;
export function lineLevel(
  tie: number,
  comments: number,
  first: number,
  last: number
) {
  return tie === 3 && comments >= MIN_REPLIES && last - first >= MONTH_GAP
    ? 4
    : tie;
}
export function levelOf(c: Community, pair: number) {
  return lineLevel(
    c.tie[pair],
    c.pairComments[pair],
    c.pairFirst[pair],
    c.pairLast[pair]
  );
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
export function shaderColour(level: 1 | 2 | 3 | 4) {
  return (
    "vec3(" +
    TINT[level]
      .split(",")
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
// Order within each group is supplied by the caller (e.g. physical spread).
export function sampledFirst<T extends { level: number }>(
  links: T[],
  limit: number
) {
  if (links.length <= limit) return links;
  const groups = [4, 3, 2, 1]
    .map(level => links.filter(link => link.level === level))
    .filter(group => group.length);
  const taken = groups.map(() => 0),
    front: T[] = [];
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
    front.push(groups[best][taken[best]++]);
  }
  return front
    .sort((a, b) => b.level - a.level)
    .concat(...groups.map((group, k) => group.slice(taken[k])));
}
