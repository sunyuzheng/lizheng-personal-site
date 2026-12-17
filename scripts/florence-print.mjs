// Offline engraving in local architectural units. No image processing on the visitor’s device.
// Scale the whole elevation together, keeping the drum and belfry in proportion.
function cathedral() {
  const out = document.createElement("canvas");
  out.className = "firenze";
  out.setAttribute("aria-hidden", "true");
  const k = 3;
  out.width = out.height = 320 * k;
  const g = out.getContext("2d");
  g.scale(k, k);
  g.translate(138, 32);
  g.lineJoin = "round";
  const box = (c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const path = (d, c, s, t = 0.9) => {
    const shape = typeof d === "string" ? new Path2D(d) : d;
    if (c) {
      g.fillStyle = c;
      g.fill(shape);
    }
    if (s) {
      g.lineWidth = t;
      g.strokeStyle = s;
      g.stroke(shape);
    }
  };
  const line = (c, t, ...l) => {
    g.beginPath();
    g.moveTo(l[0], l[1]);
    for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]);
    g.lineWidth = t;
    g.strokeStyle = c;
    g.stroke();
  };
  const grad = (x, y, x2, y2, ...cc) => {
    const a = g.createLinearGradient(x, y, x2, y2);
    cc.forEach((col, i) => a.addColorStop(i / (cc.length - 1), col));
    return a;
  };
  const ring = (c, x, y, rx, ry, s, t) => {
    let d = new Path2D();
    d.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    path(d, c, s, t);
  };
  let seed = 1917;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ink = "#122d2b",
    cream = "#efd6a1";
  function frieze(x, y, w, base, edge, num) {
    box(ink, x, y, w, 4);
    box(base, x, y, w, 2.6);
    box(edge, x, y, w, 0.75);
    for (let i = 0; i < num; i++)
      box(edge, x + ((i + 0.15) * w) / num, y + 2, (0.4 * w) / num, 1);
  }
  function arch(x, y, w, h, trim, fill) {
    const p = new Path2D();
    p.moveTo(x, y + h);
    p.lineTo(x, y + w * 0.53);
    p.bezierCurveTo(x, y - w * 0.15, x + w, y - w * 0.15, x + w, y + w * 0.53);
    p.lineTo(x + w, y + h);
    path(p, fill, trim, 0.87);
    box(trim, x - 0.6, y + w * 0.54, w + 1.2, 0.56);
    box(trim, x + w / 2 - 0.31, y + w * 0.23, 0.62, h - w * 0.23);
  }
  // Nave continuing behind the street on the left.
  box(
    grad(-135, 124, 108, 163, "#10312c", "#2c483c", "#364737", "#213e34"),
    -128,
    135,
    235,
    116
  );
  path("M-128 135 L-113 123 H-58 L-43 135Z", "#6b412b", "#d69c63", 0.9);
  path("M-128 135 L-113 123 L-108 135Z", "#323d30");
  for (let z = -109; z < -62; z += 3)
    line("#efab653e", 0.8, z, 124, z + 4, 135);
  line("#e3c68a", 0.85, -113, 123, -52, 123);
  frieze(-128, 135, 87, "#826f50", "#e3c895", 24);
  for (let i = 0; i < 7; i++)
    arch(-126 + i * 11, 141, 8, 13, "#8d8e6b", "#132f2d");
  // Octagonal drum and its blind tracery.
  box("#1c3a32", -50, 84, 100, 168);
  const faces = [
    [-50, -23, "#2e4239", "#9f8963"],
    [-23, 18, "#526153", "#d4be8d"],
    [18, 50, "#73705a", "#efd399"],
  ];
  for (const [x, r, body, trim] of faces) {
    const w = r - x,
      mid = (x + r) / 2;
    box(body, x, 87, w, 72);
    box("#213b34", x + 2, 90, w - 4, 20);
    box(trim, x + 2, 91, w - 4, 17);
    box(body, x + 3.5, 92, w - 7, 15);
    for (const l of [x + 1, r - 2]) box(trim, l, 89, 1.35, 37);
    const rx = w * 0.174;
    ring("#1a342f", mid, 99, rx, 6.8, trim, 1.25);
    ring("#0b2523", mid, 99, rx * 0.68, 4.6, "#987947", 0.65);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      line(
        "#e0c18d59",
        0.6,
        mid,
        99,
        mid + rx * 0.66 * Math.sin(a),
        99 + 4.5 * Math.cos(a)
      );
    }
    for (let j = 0; j < 3; j++) {
      const tx = x + 3 + (j * (w - 4)) / 3;
      arch(tx, 114, (w - 6) * 0.27, 20, trim, ink);
    }
  }
  frieze(-52, 107, 104, "#455244", "#cfb07c", 32);
  // Tile courses follow the meridian of the octagonal vault. Four ribs
  // share the same spring line as the drum, with the warm light from right.
  const points = [
    [-7, -50, -51],
    [-5.5, -36, -37],
    [-2.5, -19, -21],
    [2.5, 19, 19],
    [5.5, 38, 37],
    [7, 50, 51],
  ];
  const shades = [
    ["#734730", "#402e25", "#233530"],
    ["#a06038", "#77412d", "#4b3327"],
    ["#bb6c3d", "#aa522e", "#733823"],
    ["#d9844b", "#c16237", "#954725"],
    ["#e9a464", "#d58145", "#aa592f"],
  ];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c] = points[i],
      [d, e, f] = points[i + 1];
    const p = new Path2D(
      "M" +
        a +
        " 19Q" +
        b +
        " 50 " +
        c +
        " 86H" +
        f +
        "Q" +
        e +
        " 50 " +
        d +
        " 19Z"
    );
    const surface = grad(0, 18, 5, 88, ...shades[i]);
    path(p, surface, surface, 0.45);
    g.save();
    g.clip(p);
    for (let j = 0; j < 36; j++) {
      const y = 20 + j * 1.86;
      line(j % 3 ? "#35181532" : "#ffd69436", 0.38, -52, y, 52, y);
      for (let x = -53 + (j % 2) * 1.7; x < 53; x += 3.1) {
        box(rnd() > 0.48 ? "#ffd28e1c" : "#350d0d1f", x, y, 2.6, 1.35);
      }
    }
    g.restore();
  }
  points.forEach(([a, b, c], i) => {
    const rib = "M" + a + " 19Q" + b + " 50 " + c + " 86";
    path(rib, null, "#412e23c9", i === 0 ? 1.4 : 2.65);
    path(
      rib,
      null,
      ["#b39668", "#b79765", "#f2cf93", "#efd197", "#edc586", "#ffe6a8"][i],
      i === 0 ? 0.8 : 1.58
    );
  });
  frieze(-53, 85, 106, "#5b5140", "#f8d89b", 44);
  box("#edcd8e5a", -48, 89, 97, 0.58);
  // Lantern. No flare at the finial: only data windows carry live light.
  path(
    "M-8 19L-6 14V6H-7L-4 3L-1 -4H1L4 3L7 6H6V14L8 19Z",
    "#626451",
    "#edc88c",
    0.78
  );
  box("#22362c", -5.2, 6, 10.4, 10);
  for (let x of [-5.5, -2.1, 1.1, 4.8])
    box(x < 0 ? "#b09f73" : "#ffe1a7", x, 6, 1.13, 10.8);
  box("#d7b37c", -7, 4.7, 14, 1.26);
  frieze(-9, 16.8, 18, "#524535", "#f9dc9e", 8);
  line("#c49858", 1, 0, -3, 0, -11);
  ring("#dba65c", 0, -7.1, 1.85, 1.85, "#ffdfa4", 0.65);
  line("#efd598", 0.86, -1.9, -9.8, 1.9, -9.8);
  // Polychrome mouldings of the three lower apses.
  function chapel(x, y, w, bright) {
    g.save();
    g.translate(x, y);
    g.scale(w / 48, w / 48);
    box(
      grad(-25, 0, 25, 0, "#18362d", "#495348", bright ? "#695b44" : "#384e3d"),
      -24,
      13,
      48,
      128
    );
    path(
      "M-25 15Q-23 3 0 0Q22 3 25 15Z",
      grad(-24, 4, 18, 15, "#303e30", "#8d452b", "#b76839"),
      "#e9b373",
      0.68
    );
    for (let j of [-1, -0.53, 0.44, 0.9])
      path("M0 0Q" + j * 17 + " 3 " + j * 22 + " 15", null, "#ecd39c", 0.86);
    frieze(-26, 14, 52, "#3b4939", "#d4b577", 17);
    for (let j = -22; j <= 14; j += 12) {
      arch(j, 21, 9, 17, bright ? "#dbbd86" : "#a79569", "#162f2b");
      box("#dfbb7769", j - 1.5, 18, 1, 25);
    }
    frieze(-24, 39, 48, "#41544b", "#9f9c70", 14);
    g.restore();
  }
  chapel(-50, 110, 47, false);
  chapel(50, 111, 44, true);
  chapel(-2, 108, 61, true);
  // Continue the apse down to the river. The cropped view starts
  // at the edge of the nave, with a flat Florentine belfry in front.
  for (const [x, w] of [
    [-69, 36],
    [-32, 60],
    [29, 40],
  ]) {
    box(grad(x, 0, x + w, 0, "#203b32", "#727458", "#324736"), x, 151, w, 42);
    frieze(x, 151, w, "#475241", "#d0af72", 13);
    for (let j = x + 2; j < x + w - 6; j += 8)
      arch(j, 157, 5.5, 15, "#a6a178", "#0c2c28");
  }
  const bell = -113;
  g.save();
  g.translate(bell, 0);
  box("#122f2b", -3, 38, 34, 148);
  box(grad(0, 0, 30, 0, "#716b50", "#a89569", "#a39572"), 5, 39, 25, 141);
  box("#404e42", -3, 38, 8, 138);
  for (const x of [-3, 4, 28]) {
    box("#dfc897", x, 38, 1.5, 139);
    box("#304437", x + 1.6, 38, 1.1, 140);
  }
  for (let j = 41; j < 166; j += 3.25) box("#273e336a", -2, j, 31, 1.1);
  for (const y of [37, 71, 96, 120, 143]) {
    frieze(-4, y, 36, "#4d5945", "#dec28b", 16);
    box("#354634", 0, y + 4.1, 29, 1.1);
    if (y === 37) {
      arch(8, 44, 18, 24, cream, ink);
      for (let j = 0; j < 4; j++)
        arch(9 + 4 * j, 50, 3.1, 17, "#cfb681", "#092523");
      ring("#cea469", 17, 47, 1.65, 1.65);
    } else {
      for (let j = 0; j < 2; j++) {
        arch(8 + 10 * j, y + 6, 8, 15, cream, ink);
        box("#bf915450", 9 + 10 * j, y + 11, 2, 8);
      }
    }
    arch(-1, y + 6, 4, y === 37 ? 24 : 15, "#838263", "#0c2622");
  }
  frieze(-6, 33, 39, "#51604c", "#e9cc89", 16);
  for (let j = -4; j < 33; j += 2.5) box("#ddbf85", j, 31, 1.3, 2);
  line(cream, 0.7, -5, 31, 32, 31);
  g.restore();
  function tree(x, y, h) {
    box("#122822", x - 1, y - h, 2, h);
    const d = new Path2D();
    d.moveTo(x, y - h);
    d.bezierCurveTo(x - 3, y - h + 2, x - 7, y - 1, x, y - 3);
    d.bezierCurveTo(x + 6, y - 1, x + 3, y - h + 4, x, y - h);
    path(d, "#0b2722", "#516047", 0.5);
  }
  for (const [x, h] of [
    [-123, 36],
    [-115, 27],
    [80, 45],
    [87, 32],
    [120, 55],
    [128, 43],
    [163, 44],
  ])
    tree(x, 178, h);
  // The eastward stepping of the block, into shadow.
  box(grad(65, 105, 137, 166, "#58634b", "#1b372d"), 92, 137, 51, 49);
  path("M91 137L99 132H122L132 137Z", "#6a412d", "#e09352", 0.7);
  box("#173731", 125, 124, 30, 63);
  for (const x of [93, 101, 110, 120, 128, 137, 146]) {
    for (let y = x > 123 ? 128 : 141; y < 165; y += 8) {
      arch(x, y, 4.2, 6, "#93805c", "#192c25");
      if (rnd() > 0.6) box("#c09051", x + 1, y + 2, 1, 3);
    }
  }
  frieze(123, 121, 34, "#675e42", "#b4985c", 10);
  for (const x of [125, 130, 135, 140, 145, 150]) box("#987f56", x, 118, 3, 3);
  tree(100, 176, 54);
  tree(110, 172, 39);
  tree(161, 179, 63);
  // Riverfront facades; stagger the eaves to retain the rhythm at small sizes.
  const houses = [
    [-143, 151, 25],
    [-118, 162, 31],
    [-87, 158, 20],
    [-67, 172, 34],
    [-33, 163, 37],
    [4, 167, 21],
    [25, 159, 29],
    [54, 151, 20],
    [74, 166, 36],
    [110, 158, 27],
    [137, 168, 25],
    [162, 157, 24],
  ];
  for (const [x, y, w] of houses) {
    const value = rnd();
    const light =
      x === -87 || x === 4 || x === 74
        ? "#85a595"
        : value < 0.33
          ? "#8d7144"
          : value < 0.66
            ? "#ae9060"
            : "#726644";
    box(grad(x, y, x + 4, 193, light, "#4b4e37", "#20362b"), x, y, w, 196 - y);
    box("#11282583", x + w * 0.79, y, w * 0.21, 195 - y);
    box("#192f26", x, y, w, 3.2);
    const top = y - 4 - rnd() * 3;
    path(
      "M" +
        (x - 1) +
        " " +
        y +
        " L" +
        (x + 5) +
        " " +
        top +
        " H" +
        (x + w - 4) +
        " L" +
        (x + w + 1) +
        " " +
        y +
        " Z",
      value > 0.43 ? "#89462c" : "#673d2a",
      "#ba814c",
      0.8
    );
    line("#f4b369", 0.7, x + 5, top, x + w - 4, top);
    if (value > 0.46) {
      box("#594632", x + 6, top - 5, 2.6, 6);
      box("#c5945c", x + 5, top - 5, 4.5, 1);
    }
    const n = Math.round(w / 5.6);
    for (let yy = y + 5; yy < 185; yy += 8) {
      for (let j = 0; j < n; j++) {
        const xx = x + ((j + 0.5) * w) / n - 1;
        box("#112720", xx - 0.6, yy - 0.55, 3.1, 4.8);
        if (rnd() > 0.69) box("#ffcf7ddd", xx, yy, 1.5, 3);
        line("#c5a76e", 0.5, xx - 1, yy + 4, xx + 2.3, yy + 4);
      }
    }
    for (let j = 1.4; j < w - 5; j += 6.3)
      arch(x + j, 186, 4.3, 8, "#86764a", "#0c2924");
  }
  return out;
}
// A separate elevation in the water prevents historical buildings from
// introducing spurious data points. The Duomo and Giotto's tower are a unit.
export function etching() {
  const w = 2304,
    h = 264,
    k = 2;
  const city = document.createElement("canvas");
  city.width = w * k;
  city.height = h * k;
  const g = city.getContext("2d");
  g.scale(k, k);
  let seed = 17031;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const box = (color, x, y, a, b) => {
    g.fillStyle = color;
    g.fillRect(x, y, a, b);
  };
  const ink = "#08231f",
    bronze = "#926332",
    edge = "#dbb36e";
  function arch(x, y, b, a) {
    g.beginPath();
    g.moveTo(x, y + a);
    g.lineTo(x, y + b * 0.46);
    g.bezierCurveTo(x, y - b * 0.17, x + b, y - b * 0.17, x + b, y + b * 0.46);
    g.lineTo(x + b, y + a);
    g.fillStyle = ink;
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 0.95;
    g.stroke();
  }
  function house(x, y, b, a, lit) {
    box(lit ? "#856342" : "#503f2c", x, y, b, a);
    box("#27372d", x, y, b * 0.24, a);
    box("#152c27", x, y + 4, b, 3);
    box(edge, x - 1, y, b + 2, 1.6);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 6, y - 7);
    g.lineTo(x + b - 7, y - 7);
    g.lineTo(x + b, y);
    g.closePath();
    g.fillStyle = "#8a4b26";
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = bronze;
    g.stroke();
    const count = Math.max(2, Math.floor(b / 9));
    for (let j = 0; j < count; j++) {
      const u = x + ((j + 0.5) * b) / count;
      for (let i = y + 10; i < y + a - 8; i += 13) {
        box(ink, u - 2.4, i, 5, 8);
        box(edge, u - 3, i + 8, 6, 0.9);
        if (rand() < 0.19) box("#dbab5e", u - 1.3, i + 1, 2, 6);
      }
    }
  }
  // Palazzo Vecchio on the far bank.
  function clock(x, y) {
    house(x - 49, y + 100, 104, 110, false);
    box("#8b6135", x - 11, y + 16, 25, 95);
    box("#1b3026", x - 11, y + 16, 8, 95);
    box(edge, x + 13, y + 16, 1, 95);
    for (let j = 0; j < 3; j++) arch(x - 10 + j * 8, y + 5, 6.5, 14);
    for (let i = -14; i <= 14; i += 4) box(edge, x + i, y + 24, 2, 5);
    box(edge, x - 15, y + 20, 32, 2);
    box(edge, x - 15, y + 3, 32, 2);
    for (let i = 0; i < 3; i++) box("#183026", x + 2, y + 40 + i * 22, 4, 7);
    for (let i = -49; i < 55; i += 7) box(edge, x + i, y + 88, 4, 12);
    box("#94724a", x - 49, y + 94, 104, 15);
    box(ink, x - 49, y + 107, 104, 3);
    for (let i = -46; i < 50; i += 8) arch(x + i, y + 96, 5, 10);
  }
  clock(548, 82);
  for (let x = -10; x < w; ) {
    const b = 24 + rand() * 38,
      a = 36 + rand() * 51;
    house(x, h - a, b, a, rand() > 0.6);
    x += b;
  }
  g.save();
  g.translate(w * 0.71 + 138 * 1.56, -22);
  g.scale(-1.56, 1.27);
  g.drawImage(cathedral(), 0, 0, 320, 320);
  g.restore();
  // Ponte Vecchio with three wide segmental arches and a broken skyline of stalls.
  const left = 834;
  box(ink, left, 159, 510, 120);
  for (let x = left; x < left + 490; ) {
    const b = 25 + rand() * 28,
      a = 14 + rand() * 23;
    house(x, 214 - a, b, a, true);
    x += b;
  }
  box("#825f33", left, 213, 501, 50);
  box(edge, left, 213, 501, 2.4);
  for (let j = 0; j < 3; j++) {
    const x = left + 5 + j * 166;
    g.beginPath();
    g.moveTo(x, h);
    g.bezierCurveTo(x + 24, h - 49, x + 130, h - 49, x + 155, h);
    g.fillStyle = ink;
    g.fill();
    g.lineWidth = 2.7;
    g.strokeStyle = edge;
    g.stroke();
    for (let i = 0; i < 5; i++) arch(x + 46 + i * 14, 193, 11, 18);
    box(edge, x - 5, 214, 1, 44);
  }
  // Ink goes to alpha. Carve the reflection into broken horizontal
  // strokes, leaving a thin band of real reflected windows at the bank.
  const out = document.createElement("canvas");
  out.width = w * k;
  out.height = (h + 18) * k;
  const c = out.getContext("2d", { willReadFrequently: true });
  for (let j = 0; j < h * k; j++) {
    const z = j / (h * k);
    const shift =
      (Math.sin(j * 0.19) + Math.sin(j * 0.059)) * 0.42 +
      (rand() - 0.5) * (z < 0.2 ? 8 : 2.2);
    c.globalAlpha = (j % 9 === 0 ? 0.47 : 1) * (0.76 + 0.24 * rand());
    c.drawImage(
      city,
      0,
      h * k - 1 - j,
      w * k,
      1,
      shift * k,
      j + 18 * k,
      w * k,
      1
    );
  }
  const pixels = c.getImageData(0, 0, out.width, out.height);
  for (let y = 0; y < out.height; y++) {
    const ripple = rand();
    for (let x = 0; x < out.width; x++) {
      const i = (y * out.width + x) * 4;
      const u = x / out.width,
        v = y / out.height;
      const lum = pixels.data[i];
      const silhouette = Math.min(1, Math.max(0, (lum - 29) / 125));
      const emphasis = 0.43 + 0.57 * Math.exp(-((u - 0.71) ** 2) / 0.024);
      pixels.data[i + 3] *=
        silhouette * emphasis * Math.min(1, v * 6) * (ripple < 0.12 ? 0.45 : 1);
      pixels.data[i] = Math.min(255, lum * 1.2 + 39);
      pixels.data[i + 1] *= 1.23;
      pixels.data[i + 2] *= 1.05;
    }
  }
  c.putImageData(pixels, 0, 0);
  return out;
}
