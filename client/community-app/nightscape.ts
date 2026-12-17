import type { Tower } from "./skyline";

type Brush = CanvasRenderingContext2D;
function noise(k: number) {
  const v = Math.sin(k * 3.683 + 7.54) * 7835.751;
  return v - Math.floor(v);
}

function halo(
  g: Brush,
  x: number,
  y: number,
  r: number,
  color: string,
  fade = "rgba(245,181,88,0)"
) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, fade);
  g.fillStyle = light;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// Kept underneath the real buildings. The sweep of light is broken into
// pools along the shore, so the same window can be found at any scale.
export function atmosphere(
  g: Brush,
  ground: number,
  scale: number,
  _close: boolean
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
  const air = g.createLinearGradient(0, 0, 0, ground);
  air.addColorStop(0, "#2c987600");
  air.addColorStop(0.42, "#23604921");
  air.addColorStop(1, "#46746068");
  g.fillStyle = air;
  g.fillRect(0, 0, w, ground);
  for (const [x, spread] of [
    [0.14, 0.66],
    [0.53, 0.88],
    [0.88, 0.92],
  ]) {
    halo(g, w * x, ground, Math.min(ground * spread, w * 0.43), "#e5ad5225");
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
  g.fillStyle = "#0214139e";
  if (t.month % 3 === 1) g.fillRect(left, y, shade - left, h);
  else g.fillRect(shade, y, left + w - shade, h);
  g.fillStyle = "#ffe6a45c";
  g.fillRect(shade, y, dpr * 0.34, h);
  g.fillStyle = "#dec78579";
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
  halo(g, x, y, scale * 11, "#ffc77085", "#ffc77000");
  halo(g, x, y, scale * 3, "#fff7bace", "#fff7ba00");
  g.fillStyle = "#f4ffff8a";
  g.fillRect(x - scale * 4, y, scale * 8, scale * 0.4);
  g.fillRect(x, y - scale * 6, scale * 0.36, scale * 9);
  g.fillStyle = "#ffffed";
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
  water.addColorStop(0, "#103631");
  water.addColorStop(0.43, "#062822");
  water.addColorStop(1, "#05251f");
  g.fillStyle = water;
  g.fillRect(0, ground, w, height);
  g.save();
  // Reflections are strips at varying depths, individually offset on a ripple.
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < height * 0.72; i++) {
    const u = i / (height * 0.72);
    g.globalAlpha = (0.14 + 0.29 * noise(9 * i + 3)) * Math.pow(1 - u, 2);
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
  g.fillStyle = "#ffdf98bf";
  g.fillRect(0, ground - 0.6 * dpr, w, 0.58 * dpr);
  g.restore();
}
