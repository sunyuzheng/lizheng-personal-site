// Offline prints for the homepage. Bundle this module with esbuild (browser,
// IIFE, globalName Harbour) and call Harbour.harbour(graph, mobile) in a
// Chromium tab with the same public snapshot for both widths. Export the
// canvas as WebP (.884) and save the two returned scenes as {wide,narrow}
// in harbour-paths.json. No profile IDs are shipped with the illustration.
// The interactive maps read the daily graph independently of this print.
import { decode } from "../client/community-app/data.ts";
import { beacon } from "../client/community-app/nightscape.ts";
import { personHash } from "../client/community-app/pair-link.ts";
import {
  HOT,
  LAMPS,
  TINT,
  lampLevel,
  levelOf,
} from "../client/community-app/relationships.ts";

export function harbour(data, mobile = false) {
  // Decode every pair, including staff, before filtering any visible arcs.
  const graph = decode(data);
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
  ].map(([index, left, width, height]) => [
    index,
    mobile ? left * 0.605 : left,
    mobile ? width * 0.605 : width,
    mobile ? height * 0.81 : height,
  ]);
  if (plots.length !== members.length)
    throw Error("Provide a plot for every month in the snapshot");
  const points = [],
    crowns = [],
    litWindows = [],
    visible = new Set();
  for (const [plot, [index, x, w, h]] of plots.entries()) {
    const list = members[index];
    const top = shore - h,
      side = w * (0.24 + 0.17 * rand()),
      cx = x + w * 0.5;
    const large = h > 270;
    const sw = large ? 2 : 1;
    const lamp = large && index !== 20;
    const leftEdge = x > (mobile ? 1060 * 0.605 : 1060);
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
      beacon(g, cx, base - m, index === 27 ? 1.95 : 1.1);
      crowns.push([Math.round(cx), Math.round(base - m)]);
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
    // A few towers sit in front of others. Do not animate hidden windows.
    const foreground = plots.slice(plot + 1);
    for (let k = 0; k < list.length; k++) {
      const member = list[k];
      const col = k % columns,
        row = Math.floor(k / columns);
      const px = x + (col + 0.5) * dx,
        py = top + (0.55 + row) * dy;
      points[member] = [px, py];
      const degree = graph.degree[member];
      const colour = LAMPS[lampLevel(degree)];
      rect(colour, px - dx * 0.31, py - dy * 0.34, dx * 0.61, dy * 0.67);
      if (degree >= HOT) {
        // Keep adjacent gold windows legible on the most crowded facades.
        const r = Math.max(1.4, Math.min(2.2, 0.56 * dx, 0.56 * dy));
        halo(px, py, r * 3.75, "#ffac3688");
        disc(colour, px, py, r);
      }
      if (
        py >= shore - 19 ||
        px >= W - 4 ||
        foreground.some(
          ([, left, width, height]) =>
            px >= left && px <= left + width && py > shore - height - 4
        )
      )
        continue;
      visible.add(member);
      if (degree >= HOT && (mobile || px > W * 0.44))
        litWindows.push([Math.round(px), Math.round(py)]);
    }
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
  const { staff, pairA, pairB, pairComments } = graph;
  for (let id = 0; id < graph.pairCount; id++) {
    const from = pairA[id],
      to = pairB[id];
    if (
      staff.has(from) ||
      staff.has(to) ||
      !visible.has(from) ||
      !visible.has(to)
    )
      continue;
    const [left, right] =
      points[from][0] < points[to][0] ? [from, to] : [to, from];
    const a = points[left],
      b = points[right];
    if (a[0] < W * (mobile ? 0.03 : 0.3) || b[0] - a[0] < W * 0.07) continue;
    pairs.push({ id, left, right, a, b, level: levelOf(graph, id) });
  }
  // Normalised composition targets, not fabricated endpoints. Pick different
  // real conversations in the open sky above the map link. No staff links.
  const targets = mobile
    ? [
        [0.12, 0.67, 0.89, 0.43, 0.074],
        [0.735, 0.315, 0.27, 0.59, 0.05],
        [0.41, 0.575, 0.96, 0.545, 0.138],
        [0.08, 0.64, 0.68, 0.5, 0.095],
      ]
    : [
        [0.513, 0.75, 0.89, 0.49, 0.074],
        [0.775, 0.345, 0.474, 0.655, 0.085],
        [0.58, 0.526, 0.945, 0.6, 0.165],
        [0.494, 0.66, 0.704, 0.455, 0.122],
      ];
  const seen = new Set();
  const clear = ([x, y]) =>
    mobile
      ? x < W * 0.13 || x > W * 0.89 || y < H * 0.62
      : x < W * 0.56 || x > W * 0.94 || y < H * 0.615;
  const eligible = pairs.filter(
    p =>
      pairComments[p.id] >= 2 &&
      graph.likes[p.id] &&
      graph.pairFirst[p.id] >=
        Math.max(data.joined[p.left], data.joined[p.right]) &&
      data.names[p.left] &&
      data.names[p.right] &&
      data.linked[p.left] &&
      data.linked[p.right] &&
      p.a[0] > W * (mobile ? 0.055 : 0.47) &&
      p.b[0] < 0.97 * W &&
      p.b[0] - p.a[0] >= W * (mobile ? 0.375 : 0.205) &&
      clear(p.a) &&
      clear(p.b)
  );
  const curve = (a, b, cy, skew = 0) => {
    const mid = (a[0] + b[0]) / 2 + (b[0] - a[0]) * skew;
    return [
      ...a,
      mid * 0.56 + a[0] * 0.44,
      cy,
      mid * 0.56 + b[0] * 0.44,
      cy,
      ...b,
    ].map(Math.round);
  };
  const used = new Set();
  const scenes = targets.map(([x0, y0, x1, y1, lift]) => {
    const reverse = x0 > x1;
    const distance = (xy, x, y) =>
      Math.abs(xy[0] / W - x) + 0.62 * Math.abs(xy[1] / H - y);
    const score = ({ a, b, level }) =>
      (level >= 3 ? 0 : 0.08) +
      distance(reverse ? b : a, x0, y0) +
      distance(reverse ? a : b, x1, y1);
    const focus = eligible
      .filter(p => !seen.has(p.left) && !seen.has(p.right))
      .sort((a, b) => score(a) - score(b))[0];
    if (!focus)
      throw Error(
        "Not enough public conversations in the clear part of the skyline"
      );
    seen.add(focus.left);
    seen.add(focus.right);
    used.add(focus.id);
    const source = reverse ? focus.right : focus.left;
    const origin = points[source];
    const arc = curve(origin, reverse ? focus.a : focus.b, lift * H);
    const neighbours = [];
    for (const p of pairs) {
      if (p === focus || (p.left !== source && p.right !== source)) continue;
      const other = p.left === source ? p.b : p.a;
      if ((!mobile && other[0] < 0.435 * W) || !clear(other)) continue;
      neighbours.push({ p, other });
    }
    neighbours.sort(
      (a, b) =>
        b.p.level - a.p.level || pairComments[b.p.id] - pairComments[a.p.id]
    );
    // Prefer distinct landing windows spread over the waterfront.
    const bins = new Set(),
      first = [],
      rest = [];
    for (const n of neighbours) {
      const bin = Math.floor((n.other[0] / W) * 20);
      (bins.has(bin) ? rest : first).push(n);
      bins.add(bin);
    }
    const branches = first
      .concat(rest)
      .slice(0, mobile ? 8 : 11)
      .map(({ p, other }) => {
        used.add(p.id);
        const y = Math.max(
          H * (lift + 0.07),
          Math.min(origin[1], other[1]) -
            Math.abs(origin[0] - other[0]) * (0.29 + 0.48 * rand())
        );
        return [p.level, ...curve(origin, other, y, (rand() - 0.5) * 0.24)];
      });
    const link = personHash(data.linked[source]);
    if (!link) throw Error("Missing public link for a harbour scene");
    return { level: focus.level, arc, branches, link };
  });
  // Distant conversations stay on the print. Foreground threads and glints
  // are drawn at runtime. Both layers use the same measured window positions.
  for (const level of [1, 2, 3, 4]) {
    const pool = pairs.filter(p => p.level === level && !used.has(p.id));
    const count = Math.min(pool.length, [0, 26, 28, 14, 2][level]);
    for (let i = 0; i < count; i++) {
      const { a, b } = pool[Math.floor((i * pool.length) / count)];
      const y = Math.max(
        H * (mobile ? 0.11 : 0.15),
        Math.min(a[1], b[1]) - (b[0] - a[0]) * (0.35 + 0.45 * rand())
      );
      const xy = curve(a, b, y, (rand() - 0.5) * 0.24);
      g.beginPath();
      g.moveTo(xy[0], xy[1]);
      g.bezierCurveTo(...xy.slice(2));
      g.strokeStyle =
        "rgba(" + TINT[level] + "," + [0, 0.21, 0.28, 0.32, 0.34][level] + ")";
      g.lineWidth = 0.48 + level * 0.09;
      g.stroke();
    }
  }
  const lamps = [];
  const sampleCount = Math.min(litWindows.length, mobile ? 170 : 242);
  for (let i = 0; i < sampleCount; i++) {
    lamps.push(
      ...litWindows[
        Math.floor(((i + rand()) * litWindows.length) / sampleCount)
      ]
    );
  }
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
  return {
    canvas,
    scene: { width: W, height: H, shore, crowns, lamps, scenes },
  };
}
