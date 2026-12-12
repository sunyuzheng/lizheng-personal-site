// Offline prints for the homepage. Bundle this module with esbuild (browser,
// IIFE, globalName Harbour) and call Harbour.harbour(graph, mobile) in a
// Chromium tab with the same public snapshot for both widths. Export the
// canvas as WebP (.884) and save the two returned paths as {wide,narrow}
// in harbour-paths.json. No profile IDs are shipped with the illustration.
// The interactive maps read the daily graph independently of this print.
import { TINT, FOCUS } from "../client/community-app/relationships.ts";

export function harbour(data, mobile = false) {
  const W = mobile ? 960 : 1600,
    H = mobile ? 808 : 1000;
  const shore = mobile ? 620 : 823,
    peak = mobile ? 642 : 1230;
  const canvas = document.createElement("canvas");
  canvas.width = W * 1.6;
  canvas.height = H * 1.6;
  const g = canvas.getContext("2d");
  const scale = canvas.width / W;
  g.scale(scale, scale);
  let seed = 1415237;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rect = (color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const line = (color, width, ...p) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  };
  const disc = (color, x, y, r) => {
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
  };
  const grad = (gr, ...colors) => {
    colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c));
    return gr;
  };
  const halo = (x, y, r, c, aspect = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(1, aspect);
    const light = g.createRadialGradient(0, 0, 0, 0, 0, r);
    light.addColorStop(0, c);
    light.addColorStop(1, c.slice(0, 7) + "00");
    rect(light, -r, -r, r * 2, r * 2);
    g.restore();
  };
  const star = (x, y, r) => {
    halo(x, y, r * 7, "#ffb94b77");
    halo(x, y, r * 2.9, "#ffcc6eb5");
    disc("#fff9d9", x, y, r * 0.68);
    line("#fff5d590", 0.6, x - r * 3.4, y, x + r * 3.4, y);
    line("#fff5d583", 0.6, x, y - r * 4.6, x, y + r * 4.6);
  };
  // Air, then the light reflected off the mist beyond the far bank.
  rect(
    grad(
      g.createLinearGradient(0, 0, 0, H),
      "#041f1e",
      "#0a342e",
      "#105043",
      "#467b5b",
      "#0c3831"
    ),
    0,
    0,
    W,
    H
  );
  halo(peak - 90, shore - 260, 795, "#268774d5");
  halo(peak - 128, shore - 60, 655, "#eece73df", 0.73);
  halo(peak - 200, shore + 14, 590, "#ffbc5ddd", 0.46);
  halo(peak + 308, shore - 115, 240, "#efd28666", 1.2);
  for (let j = 0; j < 1550; j++) {
    const x = rand() * W,
      y = rand() * shore;
    const r = 0.2 + rand() ** 6 * 0.88;
    g.globalAlpha = rand() * 0.62;
    disc("#fcf0c8", x, y, r);
  }
  g.globalAlpha = 1;
  // Several ridges in progressively warmer, lower bands.
  for (let i = 0; i < 5; i++) {
    const h = 180 - i * 25;
    let wander = 0;
    for (let x = 0; x < W; x += 2) {
      wander = wander * 0.98 + (rand() - 0.5) * 4;
      const height =
        h *
          (1 +
            0.21 * Math.sin(x * 0.01 + i * 4.2) +
            0.09 * Math.sin(x * 0.03 + i) +
            0.06 * Math.sin(x * 0.06 - i)) +
        wander;
      rect(
        ["#2061553c", "#1c60545c", "#18564c70", "#194e4788", "#18483f9a"][i],
        x,
        shore - height,
        2.1,
        height
      );
    }
  }
  // Each cohort stands in its own tower. The smaller cohorts fill the old
  // waterfront; the larger ones form two groups around a stepped spire.
  const members = Array.from({ length: data.months }, () => []);
  data.joined.forEach((m, i) => members[Math.max(0, m)].push(i));
  const plots = [
    [2, 0, 60, 84],
    [8, 62, 52, 65],
    [10, 120, 62, 61],
    [6, 182, 63, 103],
    [13, 250, 48, 78],
    [9, 306, 37, 46],
    [7, 352, 71, 85],
    [12, 431, 50, 61],
    [11, 490, 48, 97],
    [15, 551, 37, 79],
    [1, 593, 51, 110],
    [3, 649, 34, 83],
    [14, 688, 44, 126],
    [16, 736, 55, 190],
    [5, 797, 63, 248],
    [18, 863, 51, 174],
    [22, 917, 75, 363],
    [0, 996, 58, 219],
    [19, 1061, 67, 414],
    [17, 1133, 41, 261],
    [27, 1178, 91, 526],
    [20, 1274, 69, 320],
    [4, 1349, 58, 206],
    [21, 1413, 57, 380],
    [24, 1478, 68, 269],
    [28, 1551, 55, 168],
    [25, 873, 88, 165],
    [26, 1114, 86, 231],
    [23, 1321, 82, 143],
  ];
  if (plots.length !== members.length)
    throw Error("Provide a plot for every month in the snapshot");
  const points = [];
  for (const [index, origin, width, height] of plots) {
    const list = members[index];
    const x = mobile ? origin * 0.605 : origin;
    const w = mobile ? width * 0.605 : width;
    const h = mobile ? height * 0.81 : height;
    const top = shore - h,
      side = w * (0.24 + 0.17 * rand()),
      cx = x + w * 0.5;
    const large = h > 270;
    const sw = large ? 2 : 1;
    const lamp = large && index !== 20;
    const at = Math.min(0.95, Math.max(0, (origin - 590) / 470));
    const leftEdge = origin > 1060;
    const gold = leftEdge ? "#fbda8e" : "#b7f3d4";
    const floors = Math.ceil(Math.sqrt((list.length * h) / (w * 1.2)));
    const columns = Math.ceil(list.length / floors);
    const dx = w / columns,
      dy = h / floors;
    // The crown, its setbacks and the vertical lines of the curtain wall.
    const crown = (mx, y, mw, mh) => {
      rect("#0b2728", mx, y, mw, mh);
      rect("#205048", mx, y, mw * 0.3, mh);
      line("#fbe3a778", 1.1, mx, y + mh, mx, y, mx + mw, y);
      line("#f9db9b94", 0.85, mx + mw * 0.3, y, mx + mw * 0.3, y + mh);
      for (let k = 0; k < mw - 2; k += 4)
        rect(k % 12 ? "#0e3832" : "#e9bd6f7a", mx + k, y + 1, 1, mh - 1);
    };
    if (lamp || index === 18 || index === 5) {
      const unit = index === 27 ? 15 : 6;
      for (let i = 0; i < 3; i++) {
        const size = w * (0.82 - i * 0.24);
        crown(cx - size / 2, top - (i + 1) * unit, size, unit + 0.5);
      }
      const base = top - unit * 3,
        m = index === 27 ? 77 : 26 * rand() + 12;
      line("#0b2927", 2, cx, base, cx, base - m);
      line("#f3d28fba", 0.9, cx - 0.8, base, cx - 0.8, base - m);
      star(cx, base - m, index === 27 ? 2.6 : 1.5);
    } else {
      crown(x + w * 0.12, top - 3, w * 0.62, 4);
      if (index % 2 === 0) line("#103e34", 1, cx, top, cx, top - 10);
    }
    const face = grad(
      g.createLinearGradient(x, 0, x + w, 0),
      "#163e38",
      "#0e302d",
      "#041d21",
      "#082424"
    );
    rect(face, x, top, w, h);
    rect("#2d776047", x, top, side, h);
    line(gold + "99", 1.05, x, shore, x, top, x + w, top);
    line("#ebcb897a", sw * 0.78, x + side, shore, x + side, top);
    for (let k = 0; k < columns; k++) {
      const u = x + k * dx;
      rect(k % 4 === 0 ? "#dccc851e" : "#000e126e", u, top, dx * 0.21, h);
    }
    const band = 5 + Math.floor(rand() * 4);
    for (let k = 0; k < floors; k++) {
      const v = top + k * dy;
      rect(
        k % band === 0 ? "#f0bc6240" : "#081b1b67",
        x,
        v,
        w,
        Math.max(0.4, 0.17 * dy)
      );
    }
    const strips = Array.from({ length: columns }, () => rand());
    for (let k = 0; k < list.length; k++) {
      const member = list[k];
      const col = k % columns,
        row = Math.floor(k / columns);
      const px = x + (col + 0.5) * dx,
        py = top + (0.55 + row) * dy;
      points[member] = [px, py];
      const active = Number(data.heat[member]);
      const c = rand(),
        tint = rand() + strips[col] * 0.27;
      const lit = c < 0.12 + active * 0.077 + (strips[col] > 0.93 ? 0.26 : 0);
      const color =
        tint > 0.99
          ? "#ccf4d9"
          : tint > 0.56
            ? "#ffebae"
            : tint > 0.3
              ? "#f6bc64"
              : "#e69142";
      const light = lit ? 0.4 + rand() * 0.58 : 0.03 + rand() * 0.13;
      g.globalAlpha = light * (0.62 + at * 0.38);
      if (lit && rand() > 0.7) halo(px, py, dx * 1.8, "#ffb95368");
      rect(color, px - dx * 0.31, py - dy * 0.34, dx * 0.61, dy * 0.67);
      if (lit && rand() < 0.022) star(px, py, 1.3);
    }
    g.globalAlpha = 1;
    if (large) {
      for (let k = 1; k < 8; k++) {
        line(
          "#f9d4774a",
          0.8,
          x + (w * k) / 8,
          top,
          x + (w * k) / 8,
          top + h * 0.88
        );
      }
      for (let j = 0; j < 4; j++) {
        line("#f6ce797a", 0.9, x, top + j * 2.1, x + w, top + j * 2.1);
      }
      halo(cx, top + 5, w * 1.35, "#f8b65242", 0.75);
    }
  }
  // The quay and broken reflections in the water.
  for (let k = 0; k < 340; k++) {
    const x = rand() * W,
      v = shore - rand() ** 2 * 18;
    rect("#112f2d", x, v, rand() * 18, shore - v);
    const r = rand() * 1.65;
    halo(x, v + 3, 3 + r * 4, "#f7b64484");
    rect("#ffea9b", x, v + 2, r * 2, 1.5);
  }
  line("#f9d780a0", 1.2, 0, shore, W, shore);
  rect(
    grad(
      g.createLinearGradient(0, shore, 0, H),
      "#174f42",
      "#0a342e",
      "#072621"
    ),
    0,
    shore + 1,
    W,
    H - shore
  );
  const bank = document.createElement("canvas");
  bank.width = canvas.width;
  bank.height = canvas.height;
  bank.getContext("2d").drawImage(canvas, 0, 0);
  for (let i = 0; i < 23000; i++) {
    const u = rand(),
      y = shore + u * (H - shore);
    const w = (1 + rand() * 13) * (1 + u),
      x = rand() * W;
    g.globalAlpha = rand() * (0.61 - 0.49 * u);
    g.drawImage(
      bank,
      Math.max(0, x + (rand() - 0.5) * 28) * scale,
      (shore - 2 - u ** 1.65 * 324) * scale,
      Math.max(1, w * 0.33) * scale,
      1.2,
      x,
      y,
      w,
      rand() * 2.1 + 0.3
    );
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 900; i++) {
    const x = rand() * W,
      u = rand() ** 3;
    g.globalAlpha = rand() * (0.64 - u * 0.61);
    rect("#f8d071", x, shore + u * (H - shore), 0.7 + rand() * 6, 0.8);
  }
  g.globalAlpha = 1;
  // Every arc, including the animated one, belongs to a recorded pair.
  // Choose the foreground by its space in the print, not by member identity.
  const pairs = [];
  const staff = new Set(data.staff);
  let from = 0;
  const records = data.pairs;
  for (let id = 0; id < records.a.length; id++) {
    from += records.a[id];
    const to = records.b[id];
    if (staff.has(from) || staff.has(to)) continue;
    const [left, right] =
      points[from][0] < points[to][0] ? [from, to] : [to, from];
    const a = points[left],
      b = points[right];
    if (a[0] < W * (mobile ? 0.03 : 0.3) || b[0] - a[0] < W * 0.07) continue;
    pairs.push({ id, left, right, a, b, tie: Number(records.tie[id]) });
  }
  const score = ({ a, b }) =>
    Math.abs(a[0] / W - (mobile ? 0.12 : 0.505)) +
    Math.abs(b[0] / W - 0.89) +
    Math.abs(a[1] / H - (mobile ? 0.686 : 0.6)) * 0.6 +
    Math.abs(b[1] / H - (mobile ? 0.46 : 0.495)) * 0.5;
  const focus = pairs
    .filter(
      p =>
        p.tie === 3 &&
        records.comments[p.id] >= 2 &&
        records.likes[p.id] &&
        p.a[0] > W * (mobile ? 0.06 : 0.47) &&
        p.b[0] > W * 0.825
    )
    .sort((a, b) => score(a) - score(b))[0];
  if (!focus) throw Error("No conversation in the clear area of the skyline");
  const linked = p =>
    [p.left, p.right].some(i => i === focus.left || i === focus.right);
  function thread(p, layer) {
    const { a, b, tie } = p;
    const main = layer === 2,
      branch = layer === 1;
    const y = main
      ? mobile
        ? H * 0.074
        : H * 0.105
      : Math.max(
          H * (mobile ? 0.11 : 0.15),
          Math.min(a[1], b[1]) - (b[0] - a[0]) * (0.35 + 0.45 * rand())
        );
    const m =
      (a[0] + b[0]) / 2 + (main ? 0 : (rand() - 0.5) * (b[0] - a[0]) * 0.24);
    const xy = [
      ...a,
      m * 0.56 + a[0] * 0.44,
      y,
      m * 0.56 + b[0] * 0.44,
      y,
      ...b,
    ];
    const d =
      "M" +
      xy.slice(0, 2).map(Math.round).join(" ") +
      "C" +
      xy.slice(2).map(Math.round).join(" ");
    const path = new Path2D(d);
    const color = main ? FOCUS : TINT[tie];
    g.save();
    if (main) {
      g.shadowColor = "#ffbe54";
      g.shadowBlur = 8;
      g.strokeStyle = "rgba(255,187,74,.18)";
      g.lineWidth = 5;
      g.stroke(path);
    }
    const alpha = main
      ? 0.98
      : branch
        ? [0, 0.34, 0.48, 0.65][tie]
        : [0, 0.21, 0.28, 0.32][tie];
    g.strokeStyle = "rgba(" + color + "," + alpha + ")";
    g.lineWidth = main ? 2.1 : branch ? 0.7 + tie * 0.18 : 0.48 + tie * 0.09;
    g.stroke(path);
    g.restore();
    if (branch) {
      const point = [focus.left, focus.right].includes(p.left) ? b : a;
      disc("rgba(" + color + ",.95)", ...point, 2.2);
    }
    if (main)
      for (const point of [a, b]) {
        halo(...point, 24, "#ffd05acc");
        disc("#ffdd89", ...point, 6.5);
        disc("#fff9df", ...point, 4);
        g.strokeStyle = "#fff2b9e0";
        g.lineWidth = 1.45;
        g.beginPath();
        g.arc(...point, 11, 0, 2 * Math.PI);
        g.stroke();
      }
    return d;
  }
  // Faint skyline context, a fan of contacts, and one focused conversation.
  const background = pairs.filter(p => !linked(p));
  for (const tie of [1, 2, 3]) {
    const pool = background.filter(p => p.tie === tie);
    const count = Math.min(pool.length, [0, 26, 28, 16][tie]);
    for (let i = 0; i < count; i++)
      thread(pool[Math.floor((i * pool.length) / count)], 0);
  }
  const adjacent = pairs
    .filter(p => p !== focus && linked(p))
    .sort(
      (a, b) => b.tie - a.tie || records.comments[b.id] - records.comments[a.id]
    );
  for (const p of adjacent.slice(0, 10)) thread(p, 1);
  const path = thread(focus, 2);
  if (!mobile) {
    rect(
      grad(
        g.createLinearGradient(0, 0, W * 0.72, 0),
        "#041f1ded",
        "#052822eb",
        "#052622b0",
        "#09272614",
        "#01211700"
      ),
      0,
      0,
      W,
      H
    );
  } else {
    rect(
      grad(
        g.createLinearGradient(0, 0, 0, 200),
        "#062b25",
        "#062b2580",
        "#062b2500"
      ),
      0,
      0,
      W,
      200
    );
  }
  return { canvas, path };
}
