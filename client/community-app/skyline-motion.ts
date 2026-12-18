import { type Community, neighboursOf } from "./data";
import { FOCUS, beam, strengthOf } from "./relationships";

export type WindowPoint = [number, number];
type WindowPosition = (member: number) => WindowPoint;
type Link = { member: number; pair: number };
export interface Crossing {
  source: number;
  main: Link;
  branches: Link[];
}

// Keep the light in view even on a panned phone. A featured connection has a
// comment or reply. Side arcs also include contacts with likes only.
export function selectCrossing(
  c: Community,
  source: number,
  position: WindowPosition,
  width: number,
  top: number,
  bottom: number,
  limit: number,
  dpr: number,
  mode: "tour" | "handoff" = "tour"
) {
  const [x, y] = position(source);
  if (c.staff.has(source)) return null;
  const contacts = neighboursOf(c, source);
  const visible: Link[] = [];
  let main: Link | undefined;
  const inset = mode === "handoff" ? 12 * dpr : width * 0.04;
  let score = -Infinity;
  for (const contact of contacts) {
    const { member, pair } = contact;
    if (c.staff.has(member)) continue;
    const [u, v] = position(member);
    const span = Math.abs(u - x) / width;
    if (
      u < inset ||
      u > width - inset ||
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
      !c.names[member] ||
      !c.linked[member] ||
      c.names[member] === c.names[source] ||
      c.pairFirst[pair] < Math.max(c.joined[member], c.joined[source])
    )
      continue;
    // A short screen may put a real conversation closer to the shore.
    // Relax only the framing on a second pass, never the data checks.
    if (
      mode === "tour" &&
      (span < 0.32 ||
        v > bottom - 44 * dpr ||
        (width < 700 * dpr && v > y + 7 * dpr))
    )
      continue;
    const rank =
      1 -
      Math.abs(0.54 - span) * 1.6 +
      (c.pairLast[pair] >= c.months - 2 ? 0.18 : 0) +
      strengthOf(c, pair) * 0.38 +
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

// The same parabola in device, print and SVG coordinates. The lifted
// fraction preserves headroom on a short screen without clipping the arc.
function apex(x: number, y: number, a: number, b: number, ceiling: number) {
  const room = Math.max(0, Math.min(y, b) - ceiling);
  const span = Math.abs(x - a);
  return (
    Math.min(y, b) - room * (1 - Math.exp((-1.85 * span) / Math.max(1, room)))
  );
}
export function flightPath(
  x: number,
  y: number,
  a: number,
  b: number,
  ceiling: number
) {
  const top = apex(x, y, a, b, ceiling);
  const cy = top - Math.sqrt(Math.max(0, (y - top) * (b - top)));
  return [
    x,
    y,
    (2 * x + a) / 3,
    (y + 2 * cy) / 3,
    (x + 2 * a) / 3,
    (b + 2 * cy) / 3,
    a,
    b,
  ];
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

// The academy chapter opens once, in the same clock as the real connections.
// Only attenuate the background, never recolour the data or move a window.
export const LIGHT_UP = { lines: 170, name: 460, full: 1150 } as const;

export function lightFromWindow(g: Brush, [x, y]: WindowPoint, age: number) {
  const t = clamp(age / LIGHT_UP.full);
  if (t >= 1) return;
  const { width, height } = g.canvas;
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const radius = Math.max(1, reach * 1.46 * (1 - (1 - t) ** 1.6));
  const night = g.createRadialGradient(x, y, 0, x, y, radius);
  night.addColorStop(0, "rgba(5,37,31,0)");
  night.addColorStop(0.52, "rgba(5,37,31,0)");
  night.addColorStop(0.76, "rgba(5,37,31,.18)");
  night.addColorStop(1, "rgba(5,37,31,.66)");
  g.save();
  g.globalAlpha = clamp((1 - t) * 4);
  g.fillStyle = night;
  g.fillRect(0, 0, width, height);
  g.restore();
}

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
  const lead = beam(strengthOf(c, shot.main.pair));
  const { rgb } = lead;
  const peak = apex(...origin, ...target, ceiling);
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

  // One cascade from the selected window.
  // Direction and speed are choreography, not counts or timestamps.
  shot.branches.forEach(({ member, pair }, i) => {
    const t = still ? 1 : sweep((age - 160 - i * 94) / 490);
    if (!t) return;
    const end = position(member);
    const high = apex(...origin, ...end, ceiling + (i + 1) * 13 * dpr);
    const trail = skyArc(origin, end, high);
    const light = beam(strengthOf(c, pair));
    stroke(g, trail, 0, t, light.rgb, light.width * unit, light.alpha);
    if (t < 1)
      stroke(
        g,
        trail,
        Math.max(0, t - 0.18),
        t,
        light.rgb,
        (light.width + 1) * unit,
        0.88
      );
    spark(trail(t), light.rgb, t < 1 ? 13 : 5 + light.width * 2.8, light.alpha);
  });

  stroke(g, path, 0, out, rgb, lead.width * 4 * unit, 0.09 * lead.alpha);
  stroke(g, path, 0, out, rgb, lead.width * unit, lead.alpha);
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
