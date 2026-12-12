import { TINT } from "./relationships";
import type { Tower } from "./skyline";
import type { Community } from "./data";
import type { SkylineLayout } from "./embed";

type Brush = CanvasRenderingContext2D;
function noise(k: number) {
  const v = Math.sin(k * 3.683 + 7.54) * 7835.751;
  return v - Math.floor(v);
}

function halo(g: Brush, x: number, y: number, r: number, color: string) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, "rgba(245,181,88,0)");
  g.fillStyle = light;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// Kept underneath the real buildings. The sweep of light is broken into
// pools along the shore, so the same window can be found at any scale.
export function atmosphere(
  g: Brush,
  ground: number,
  scale: number,
  close: boolean
) {
  const w = g.canvas.width;
  g.save();
  for (let k = 0; k < (w * ground) / 3600; k++) {
    const x = w * noise(k),
      y = ground * noise(k + 2345);
    g.fillStyle = "rgba(255,245,202," + (0.08 + noise(k * 7) * 0.32) + ")";
    const size = scale * (k % 41 ? 0.48 : 0.96);
    g.fillRect(x, y, size, size);
  }
  // The harbour print on the homepage and the live city share the
  // same light. Keep the distant ridges behind the measured buildings.
  if (close) {
    const sky = g.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, "#21866b00");
    sky.addColorStop(0.34, "#34876a8c");
    sky.addColorStop(0.68, "#b7b168ac");
    sky.addColorStop(1, "#d18c33");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, ground);
    halo(g, w * 0.82, ground * 0.72, ground * 0.66, "#ffdf889e");
    halo(g, w * 0.23, ground * 0.87, ground * 0.81, "#fcdf8f84");
  }
  const air = g.createRadialGradient(
    w * 0.6,
    ground * 0.88,
    0,
    w * 0.6,
    ground * 0.88,
    Math.min(w * 0.73, ground * 0.82)
  );
  air.addColorStop(0, "#edd48388");
  air.addColorStop(0.42, "#52b8994f");
  air.addColorStop(1, "#39977b00");
  g.fillStyle = air;
  g.fillRect(0, 0, w, ground);
  for (let layer = 0; layer < 3; layer++) {
    g.beginPath();
    g.moveTo(0, ground);
    let drift = 0;
    for (let x = 0; x <= w + 2; x += 2) {
      const u = x / w;
      drift = 0.974 * drift + (noise(x + 96 * layer) - 0.5) * 0.009;
      const h =
        (close ? 0.46 - 0.085 * layer : 0.275 - 0.054 * layer) +
        0.055 * Math.sin(u * 16 + layer * 3.1) +
        0.023 * Math.sin(u * 42 + layer) +
        drift;
      g.lineTo(x, ground * (1 - h));
    }
    g.lineTo(w, ground);
    g.closePath();
    g.fillStyle = close
      ? ["#0c4c455f", "#0a403f80", "#0b3338b8"][layer]
      : ["#0c4c4544", "#0a403f66", "#0b333894"][layer];
    g.fill();
  }
  g.scale(1, 0.64);
  for (const [x, r, a] of [
    [0.09, 0.33, 0.3],
    [0.43, 0.52, 0.43],
    [0.95, 0.42, 0.17],
  ]) {
    halo(
      g,
      x * w,
      ground / 0.64,
      r * Math.min(w * 1.65, ground * 1.16),
      `rgba(255,186,98,${a})`
    );
  }
  g.restore();
}

// Facets and mullions are independent of occupancy. The lights still
// correspond one-for-one with the members assigned by the skyline layout.
export function facade(
  g: Brush,
  t: Tower,
  left: number,
  y: number,
  w: number,
  h: number,
  pitchX: number,
  pitchY: number,
  dpr: number
) {
  const shade = left + w * (t.month % 3 === 1 ? 0.26 : 0.73);
  const gradient = g.createLinearGradient(left, 0, left + w, 0);
  gradient.addColorStop(0, "#205448");
  gradient.addColorStop(0.08, "#103532");
  gradient.addColorStop(0.42, "#082522");
  gradient.addColorStop(0.96, "#041917");
  gradient.addColorStop(1, "#26483a");
  g.fillStyle = gradient;
  g.fillRect(left, y, w, h);
  g.fillStyle = "#030e17a3";
  if (t.month % 3 === 1) g.fillRect(left, y, shade - left, h);
  else g.fillRect(shade, y, left + w - shade, h);
  g.fillStyle = "#ffe6a45c";
  g.fillRect(shade, y, dpr * 0.34, h);
  g.fillStyle = "#dec7853a";
  g.fillRect(left, y, dpr * 0.58, h);
  // Catch the harbour light on selected ribs and the edge of each setback.
  if (w > 10 * dpr) {
    const edge = t.month % 2 ? left : left + w;
    const brass = g.createLinearGradient(0, y, 0, y + h);
    brass.addColorStop(0, "#ffce85bd");
    brass.addColorStop(1, "#c878340d");
    g.fillStyle = brass;
    g.fillRect(edge, y, dpr * 0.58, h);
    if (t.month % 3 !== 1)
      g.fillRect(
        edge + (t.month % 2 ? 1 : -1) * pitchX * 2,
        y,
        dpr * 0.38,
        h * 0.68
      );
  }
  g.fillStyle = "#ffe7ac1a";
  for (
    let x = left + pitchX * 4;
    x < left + w - 1;
    x += pitchX * (t.month % 2 ? 4 : 6)
  )
    g.fillRect(x, y, 0.38 * dpr, h);
  for (let dy = h; dy > 0; dy -= pitchY * (5 + (t.month % 6)))
    g.fillRect(left, y + dy, w, 0.36 * dpr);
  g.fillStyle = "#fbe2a67d";
  g.fillRect(left, y, w, 0.48 * dpr);
}

export function beacon(g: Brush, x: number, y: number, scale: number) {
  halo(g, x, y, scale * 11, "#ffbf5485");
  halo(g, x, y, scale * 3, "#ffc770ce");
  g.fillStyle = "#ffe8af8a";
  g.fillRect(x - scale * 4, y, scale * 8, scale * 0.4);
  g.fillRect(x, y - scale * 6, scale * 0.36, scale * 9);
  g.fillStyle = "#ffde94";
  g.fillRect(x - scale * 0.55, y - scale, scale * 1.1, scale * 1.35);
}

export function harbour(
  g: Brush,
  lights: HTMLCanvasElement,
  ground: number,
  dpr: number,
  columns: Tower[],
  pitchX: number
) {
  const w = g.canvas.width,
    height = g.canvas.height - ground;
  const water = g.createLinearGradient(0, ground, 0, ground + height);
  water.addColorStop(0, "#1c4239");
  water.addColorStop(0.43, "#0c302b");
  water.addColorStop(1, "#051e1b");
  g.fillStyle = water;
  g.fillRect(0, ground, w, height);
  g.save();
  // Reflections are strips at varying depths, individually offset on a ripple.
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < height * 0.72; i++) {
    const u = i / (height * 0.72);
    g.globalAlpha = (0.23 + 0.48 * noise(9 * i + 3)) * Math.pow(1 - u, 2);
    const src =
      ground -
      1 -
      Math.floor((0.015 + u * 0.32 + noise(i + 77) * 0.04) * ground);
    const dx = (noise(i + 8) - 0.5) * dpr * (4 + u * 30);
    g.drawImage(lights, 0, src, w, 1.2, dx, ground + i, w, 1);
  }
  // Beads of light under the roof lines, broken up by the water.
  for (const t of columns) {
    const x0 = t.x + t.cols * pitchX * noise(t.month + 9);
    const n = t.month % 4 === 0 ? 95 : 38;
    for (let k = 0; k < n; k++) {
      const u = noise(k + t.month * 79) ** 2;
      const x = x0 + (noise(11 * k + 0.2) - 0.5) * (4 + 19 * u) * dpr;
      g.globalAlpha = (1 - u) ** 2 * 0.38;
      g.fillStyle = k % 2 ? "#ffd582" : "#ffe7a0";
      g.fillRect(
        x,
        ground + u * height * 0.56,
        dpr * (1 + noise(k + 91) * 4),
        0.48 * dpr
      );
    }
  }
  g.globalAlpha = 1;
  const quay = g.createLinearGradient(0, ground - dpr * 4, 0, ground + dpr * 4);
  quay.addColorStop(0, "#ffb65600");
  quay.addColorStop(0.5, "#ffcb7059");
  quay.addColorStop(1, "#ffb65600");
  g.fillStyle = quay;
  g.fillRect(0, ground - dpr * 4, w, dpr * 8);
  g.fillStyle = "#ffdea266";
  g.fillRect(0, ground - 0.6 * dpr, w, 0.58 * dpr);
  g.restore();
}

// Only the closest non-team relationships describe the middle distance.
// The complete network remains on the WebGL layer in the overview.
export function distantPaths(
  canvas: HTMLCanvasElement,
  c: Community,
  l: SkylineLayout,
  featured: ReadonlySet<number>
) {
  const { width, height, dpr, ground, winX, roofY } = l;
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d")!;
  g.lineWidth = dpr * (width < 1300 ? 0.44 : 0.6);
  for (let i = 0; i < c.pairCount; i++) {
    if (c.tie[i] !== 3 || featured.has(i)) continue;
    const a = c.pairA[i],
      b = c.pairB[i];
    if (c.staff.has(a) || c.staff.has(b) || c.joined[a] === c.joined[b])
      continue;
    const x1 = winX[a],
      x2 = winX[b],
      y1 = roofY[a],
      y2 = roofY[b];
    const rise =
      (0.045 + 0.45 * Math.pow(Math.abs(x2 - x1) / width, 0.72)) *
      ground *
      (0.5 + 0.5 * noise(i));
    const peak = Math.max(ground * 0.39, Math.min(y1, y2) - rise);
    const cx = (x1 + x2) * 0.5 + (noise(i + 55) - 0.5) * width * 0.05;
    const cy = peak * 2 - (y1 + y2) * 0.5;
    g.beginPath();
    g.moveTo(x1, y1);
    g.quadraticCurveTo(cx, cy, x2, y2);
    g.strokeStyle = `rgba(${TINT[3]},0.09)`;
    g.stroke();
    if (noise(i + 123) > 0.85) {
      const t = 0.1 + 0.8 * noise(i + 95),
        u = 1 - t;
      const x = u * u * x1 + 2 * t * u * cx + t * t * x2,
        y = u * u * y1 + 2 * t * u * cy + t * t * y2;
      halo(g, x, y, 3.4 * dpr, "#ffdf8577");
      g.fillStyle = "#ffecb397";
      g.fillRect(x, y, dpr, dpr);
    }
  }
}
