import { neighboursOf, type Neighbour, type Community } from "./data";

// Values 1–3 come directly from tieOf in scripts/community/graph.ts.
// The bright gold stroke is an interaction state, never a fourth kind of tie.
export const FOCUS = "255, 215, 125";
export const TINT = [
  "",
  "232, 151, 99",
  "255, 242, 215",
  "101, 239, 188",
] as const;
export function shaderColour(level: 1 | 2 | 3) {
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

// Sample independently around each of the two actual windows. Give stronger
// ties priority, then spread the sample spatially so adjacent windows don't
// collapse into one broad stripe. Never pad an isolated person's fan.
export function neighboursForPair(
  c: Community,
  pair: number,
  positions: ArrayLike<number>,
  width: number,
  limit: number
) {
  const links: { from: number; to: number; pair: number; tie: number }[] = [];
  for (const from of [c.pairA[pair], c.pairB[pair]]) {
    const bins = new Set<number>();
    const rest: Neighbour[] = [];
    const sample: Neighbour[] = [];
    for (const entry of neighboursOf(c, from)) {
      if (entry.pair === pair || c.staff.has(entry.member)) continue;
      const bin = Math.floor((positions[entry.member] / width) * limit * 1.4);
      if (bins.has(bin)) rest.push(entry);
      else {
        bins.add(bin);
        sample.push(entry);
      }
      if (sample.length === limit) break;
    }
    for (const { member: to, pair: id } of sample.concat(rest).slice(0, limit))
      links.push({ from, to, pair: id, tie: c.tie[id] });
  }
  return links;
}
