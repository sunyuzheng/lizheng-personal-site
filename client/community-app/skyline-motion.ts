import { type Community, neighboursOf } from "./data";
import { FOCUS, TINT, levelOf } from "./relationships";

export type WindowPoint = [number, number];
type WindowPosition = (member: number) => WindowPoint;
type Link = { member: number; pair: number };
export interface Crossing {
  source: number;
  main: Link;
  branches: Link[];
}

// Keep the light in view even on a panned phone. A featured connection has a
// comment or reply. Likes alone can appear in their own colour on side arcs.
export function selectCrossing(
  c: Community,
  source: number,
  position: WindowPosition,
  width: number,
  top: number,
  bottom: number,
  limit: number,
  dpr: number
) {
  const [x, y] = position(source);
  if (c.staff.has(source)) return null;
  const contacts = neighboursOf(c, source);
  const visible: Link[] = [];
  let main: Link | undefined;
  let score = -Infinity;
  for (const contact of contacts) {
    const { member, pair } = contact;
    if (c.staff.has(member)) continue;
    const [u, v] = position(member);
    const span = Math.abs(u - x) / width;
    if (
      u < width * 0.04 ||
      u > width * 0.96 ||
      v < top ||
      v > bottom ||
      // Leave the nameplate under the source clear, including its tap target.
      (v > y + 7 * dpr && Math.abs(x - u) < 185 * dpr) ||
      span < 0.08
    )
      continue;
    visible.push(contact);
    if (
      !c.pairComments[pair] ||
      span < 0.32 ||
      !c.names[member] ||
      !c.linked[member] ||
      c.names[member] === c.names[source] ||
      v > bottom - 44 * dpr ||
      c.pairFirst[pair] < Math.max(c.joined[member], c.joined[source])
    )
      continue;
    // On a small screen, send the main light up and away from the name.
    if (width < 700 * dpr && v > y + 7 * dpr) continue;
    const rank =
      1 -
      Math.abs(0.54 - span) * 1.6 +
      (c.pairLast[pair] >= c.months - 2 ? 0.18 : 0) +
      (c.tie[pair] === 3 ? 0.1 : 0) +
      (c.pairComments[pair] >= 2 && c.likes[pair] > 0 ? 0.48 : 0);
    if (rank > score) {
      score = rank;
      main = contact;
    }
  }
  if (!main) return null;
  // Strongest first, one destination per stretch of skyline. Never fill
  // unused slots with unrelated connections.
  const destinations = [position(main.member)[0]];
  const branches: Link[] = [];
  for (const contact of visible) {
    const u = position(contact.member)[0];
    if (destinations.some(other => Math.abs(u - other) < width / (limit * 3)))
      continue;
    destinations.push(u);
    branches.push(contact);
    if (branches.length >= limit) break;
  }
  return { source, main, branches };
}

// Quadratic curve with an exact apex, even when the two windows are at
// very different heights. The control point may be outside the viewport.
export function skyArc([x, y]: WindowPoint, [u, v]: WindowPoint, apex: number) {
  const top = Math.min(apex, y, v);
  const cy = top - Math.sqrt((y - top) * (v - top));
  return (t: number): WindowPoint => [
    x + (u - x) * t,
    (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * v,
  ];
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const sweep = (value: number) => {
  const t = clamp(value);
  return t * (0.62 + 0.38 * t * (3 - 2 * t));
};
type Arc = ReturnType<typeof skyArc>;
type Brush = CanvasRenderingContext2D;

// Drawing a sub-arc from its endpoints and midpoint keeps the tail attached
// to the same curve as the permanent line in either direction.
function stroke(
  g: Brush,
  path: Arc,
  a: number,
  b: number,
  rgb: string,
  width: number,
  opacity: number
) {
  if (a === b || opacity <= 0) return;
  const [x, y] = path(a),
    [u, v] = path(b);
  const [, mid] = path((a + b) * 0.5);
  g.strokeStyle = "rgba(" + rgb + "," + opacity + ")";
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo((x + u) * 0.5, 2 * mid - (y + v) * 0.5, u, v);
  g.stroke();
}

export function paintCrossing(
  g: Brush,
  c: Community,
  shot: Crossing,
  position: WindowPosition,
  dpr: number,
  shore: number,
  age: number,
  alpha: number,
  named: boolean,
  still: boolean
) {
  const w = g.canvas.width;
  const narrow = w < 700 * dpr;
  const skyline = Math.min(shore, g.canvas.height);
  const ceiling = (narrow ? 74 : 58) * dpr;
  const origin = position(shot.source);
  const target = position(shot.main.member);
  const lead = levelOf(c, shot.main.pair);
  const rgb = TINT[lead];
  const peak = Math.max(
    ceiling,
    skyline * 0.115,
    Math.min(origin[1], target[1]) -
      Math.abs(origin[0] - target[0]) * (narrow ? 0.92 : 0.55)
  );
  const path = skyArc(origin, target, peak);
  const duration = narrow ? 700 : 830;
  const out = still ? 1 : sweep(age / duration);
  const unit = dpr * (narrow ? 0.88 : 1);

  g.save();
  g.lineCap = "round";
  g.globalAlpha = alpha;
  function spark(
    [x, y]: WindowPoint,
    tint: string,
    r: number,
    strength: number
  ) {
    const size = r * unit;
    const glow = g.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, "rgba(" + tint + "," + strength + ")");
    glow.addColorStop(0.26, "rgba(" + tint + "," + 0.42 * strength + ")");
    glow.addColorStop(1, "rgba(" + tint + ",0)");
    g.fillStyle = glow;
    g.fillRect(x - size, y - size, size * 2, size * 2);
    g.fillStyle = "rgba(" + tint + "," + strength + ")";
    g.beginPath();
    g.arc(x, y, size * 0.155, 0, 2 * Math.PI);
    g.fill();
  }

  // One cascade, then a return glint while the name stays still to read.
  // Direction and speed are choreography, not counts or timestamps.
  shot.branches.forEach(({ member, pair }, i) => {
    const t = still ? 1 : sweep((age - 255 - i * 165) / 490);
    if (!t) return;
    const end = position(member);
    const span = Math.abs(end[0] - origin[0]) / w;
    const high = Math.max(
      peak + 18 * dpr,
      Math.min(origin[1], end[1]) - skyline * (0.13 + 0.72 * span)
    );
    const trail = skyArc(origin, end, high);
    const tie = levelOf(c, pair);
    stroke(
      g,
      trail,
      0,
      t,
      TINT[tie],
      (0.72 + 0.22 * tie) * unit,
      0.36 + 0.094 * tie
    );
    if (t < 1)
      stroke(g, trail, Math.max(0, t - 0.18), t, TINT[tie], 2 * unit, 0.76);
    spark(trail(t), TINT[tie], t < 1 ? 13 : 9, 0.9);
  });

  stroke(g, path, 0, out, rgb, 11 * unit, 0.105);
  stroke(g, path, 0, out, rgb, 5 * unit, 0.23);
  stroke(g, path, 0, out, rgb, (lead === 4 ? 2.15 : 1.42) * unit, 0.89);
  const head = out;
  if (head > 0 && head < 1) {
    for (let j = 1; j <= 7; j++)
      stroke(
        g,
        path,
        clamp(head - j * 0.028),
        head,
        "255,252,225",
        unit * (4.6 - 0.32 * j),
        0.25
      );
    const point = path(head);
    spark(point, rgb, 31, 1);
    spark(point, "255,253,233", 21, 1);
  }
  for (const [point, at] of [
    [origin, 0],
    [target, duration],
  ] as const) {
    const [x, y] = point;
    const hit = still
      ? 0
      : clamp(1 - (age - at) / 480) * clamp(1 + (age - at) / 90);
    const power = point === origin ? 1 : 0.38 + 0.62 * out;
    spark(
      point,
      point === origin ? FOCUS : rgb,
      (point === origin ? 21 : 10) + 10 * hit,
      power
    );
    if (named && point === origin) {
      g.lineWidth = 1.45 * unit;
      g.strokeStyle = "rgba(" + FOCUS + "," + power + ")";
      g.beginPath();
      g.arc(x, y, 8 * unit, 0, Math.PI * 2);
      g.stroke();
    }
    if (hit > 0 && point === origin) {
      g.strokeStyle = "rgba(" + rgb + "," + hit * 0.75 + ")";
      g.lineWidth = unit * 1.55;
      g.beginPath();
      g.arc(x, y, (8 + 26 * (1 - hit)) * unit, 0, Math.PI * 2);
      g.stroke();
    }
    // A few broken reflections directly below the two real windows.
    const depth = Math.min(64 * dpr, g.canvas.height - shore - 1);
    if (depth <= 0) continue;
    g.fillStyle = "rgb(" + rgb + ")";
    for (let n = 1; n < 39; n++) {
      const z = n / 39;
      const wave = Math.sin(n * 53.2 + (still ? 0 : age * 0.005));
      const drift = wave * (6 + 26 * z) * unit * Math.cos(n * 13.6);
      g.globalAlpha =
        alpha * power * (1 - z) * (0.25 + 0.42 * hit) * (0.7 + 0.3 * wave);
      g.fillRect(
        x + drift - unit * 4,
        shore + depth * z * z,
        (5 + z * 12) * unit,
        unit
      );
    }
    g.globalAlpha = alpha;
  }
  g.restore();
  // Hit-test the exact illuminated portion, not the bounding rectangle.
  if (!named) return null;
  const hit = new Path2D();
  const [u, v] = path(out);
  const [, mid] = path(out * 0.5);
  hit.moveTo(...origin);
  hit.quadraticCurveTo(
    (origin[0] + u) * 0.5,
    2 * mid - (origin[1] + v) * 0.5,
    u,
    v
  );
  return hit;
}
