/**
 * The homepage's picture of Superlinear Academy as a city at night, seen from across the water
 * (docs/community-graph.md). Every month since the community opened is a building, and every
 * member a window in the building of the month they joined, so the skyline is the community's
 * growth. A window's brightness counts distinct contacts. The building on the right is this
 * month's: its top floor is unfinished, and a crane stands on it.
 *
 * Pointing at a window lights the windows of everyone that member has been in touch with and
 * draws the way to the closest of them; the page around the canvas shows the member's card.
 * The one named window is the origin of every foreground line. A click keeps the
 * chosen member in focus. On narrow screens the city can be dragged
 * sideways, like walking along the waterfront.
 *
 * Drawn on a 2D canvas: the finished skyline is kept as a picture and only what moves is drawn
 * each frame. It answers to the same handle as the aerial window (embed.ts), so the page's card,
 * search and "meet someone" work with either.
 */
import {
  busyPairs,
  beam,
  strengthOf,
  interactions,
  FOCUS,
  LAMPS,
  lampLevel,
  levelOf,
  HOT,
  LINE_LIMIT,
  sampledFirst,
} from "./relationships";
import { attachTour } from "./member-tour";
import { activeMembers, drawOrder, rememberIntro } from "./discovery";
import { personHash } from "./pair-link";
import { selectCrossing, paintCrossing, type Crossing } from "./skyline-motion";
import { atmosphere, facade, beacon, harbour } from "./nightscape";
import { otherOf, type Community } from "./data";
import type {
  CityWindow,
  CityWindowOptions,
  SkylineLayout,
  SkylineView,
} from "./embed";

/** One month's building. */
export interface Tower {
  month: number;
  /** The first member of the month, and how many joined in it. */
  first: number;
  count: number;
  /** How many members its ground plan is laid out for: more than `count` while it is being built. */
  plot: number;
  /** Windows across at the widest floor, and floors. */
  cols: number;
  rows: number;
  /** The top `steps` × `stepRows` floors narrow by one window each side per step. */
  steps: number;
  stepRows: number;
  /** What stands on the roof: nothing, a plant room, or a plant room and a mast. */
  roof: 0 | 1 | 2;
  /** Members before each floor (floor 0 is the ground floor), with the total at the end. */
  floorStart: Uint32Array;
  /** Left edge, in device pixels from the skyline's left end. */
  x: number;
}

/** How strongly the water gives the city's light back. */
const SHINE = 2.6;
// Time to a complete skyline. A partial first wave is already visible on entry.
const INTRO_SECONDS = 1.05;
const INTRO_SECONDS_NARROW = 0.8;
/** From this magnification on, the buildings in view are painted again at their size. */
const SHARP = 1.3;
const INK = "244, 239, 228";
const NIGHT = "5, 35, 30";

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
/** A small deterministic hash, for variety that stays the same from day to day. */
function hash(i: number) {
  const n = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return n - Math.floor(n);
}

/** How many columns in from the edge a floor is, counted from the top of its building. */
export function inset(tower: Tower, row: number) {
  const fromTop = tower.rows - 1 - row;
  const step = Math.floor(fromTop / tower.stepRows);
  return step < tower.steps ? tower.steps - step : 0;
}

/**
 * Shapes one month's building so that it holds exactly its members. The month that is still
 * running is a building site: its ground plan is laid out for `plot` members (a month like the
 * last one), and it has only as many floors as its members fill so far.
 */
export function shape(
  month: number,
  first: number,
  count: number,
  aspect: number,
  plot = count
): Tower {
  // No two months are built to the same proportions: some slimmer, some broader. Which is
  // fixed by the month, not by chance, so the skyline is the same tomorrow.
  const lean = 0.8 + 0.45 * hash(month * 3.1 + 2);
  const cols = Math.max(
    5,
    Math.round(aspect * lean * Math.sqrt(Math.max(count, plot)))
  );
  const plain = Math.ceil(count / cols);
  // Taller buildings step in towards the top, each in its own way.
  const kind = hash(month * 5.7 + 9);
  const steps =
    plain > 60 ? (kind > 0.3 ? 3 : 2) : plain > 26 ? (kind > 0.5 ? 2 : 1) : 0;
  const stepRows = Math.max(
    2,
    Math.round(plain * (0.03 + 0.035 * hash(month + 4)))
  );
  const tower: Tower = {
    month,
    first,
    count,
    plot: Math.max(count, plot),
    cols,
    rows: plain,
    steps: cols > 10 ? steps : cols > 7 ? Math.min(1, steps) : 0,
    stepRows,
    roof: plain > 44 && kind > 0.42 ? 2 : plain > 18 && kind > 0.2 ? 1 : 0,
    floorStart: new Uint32Array(0),
    x: 0,
  };
  // The narrower top holds fewer people, so the building gains floors until everyone fits. If
  // that leaves the top floor with nobody on it, the crown loses a step and the count starts
  // again: a plain building always comes out exact.
  for (;;) {
    let room = 0;
    for (let row = 0; row < tower.rows; row++)
      room += cols - 2 * inset(tower, row);
    if (room < count) {
      tower.rows++;
      continue;
    }
    const top = cols - 2 * inset(tower, tower.rows - 1);
    if (room - top < count || !tower.steps) break;
    tower.steps--;
    tower.rows = plain;
  }
  tower.floorStart = new Uint32Array(tower.rows + 1);
  for (let row = 0; row < tower.rows; row++)
    tower.floorStart[row + 1] =
      tower.floorStart[row] + cols - 2 * inset(tower, row);
  return tower;
}

export function mountSkyline(options: CityWindowOptions): CityWindow {
  const { canvas, data: c, reducedMotion, coarse } = options;
  // As a page of its own (city.lizheng.ai) the skyline fills the window, is built month by month
  // as the page's timeline says, and can be magnified and dragged on any screen.
  const page = options.page;
  const ctx = canvas.getContext("2d")!;
  const base = document.createElement("canvas");
  const baseCtx = base.getContext("2d")!;
  // The windows alone, and two smaller copies of them: the glow comes from the lights only.
  const lights = document.createElement("canvas");
  const lightsCtx = lights.getContext("2d")!;
  const half = document.createElement("canvas");
  const halfCtx = half.getContext("2d")!;
  const soft = document.createElement("canvas");
  const softCtx = soft.getContext("2d")!;
  // The light the city throws on the water: one row, a value for each stretch of shore.
  const shine = document.createElement("canvas");
  const shineCtx = shine.getContext("2d")!;

  // Members are in joining order, so each month is one run of them.
  const runs: { month: number; first: number; count: number; plot: number }[] =
    [];
  for (let i = 0; i < c.count; i++) {
    const month = c.joined[i];
    const last = runs[runs.length - 1];
    if (last && last.month === month) last.count++;
    else runs.push({ month, first: i, count: 1, plot: 0 });
  }
  // The month that is still running is laid out for as many people as the month before it.
  if (runs.length > 1 && runs[runs.length - 1].month === c.months - 1)
    runs[runs.length - 1].plot = runs[runs.length - 2].count;

  // ---------- Geometry (device pixels) ----------
  let dpr = 1;
  let width = 1; // CSS pixels
  let height = 1;
  let towers: Tower[] = [];
  let pitchX = 4;
  let pitchY = 5;
  let winW = 2;
  let winH = 3;
  let ground = 0;
  let total = 0; // the skyline's whole width
  let margin = 0;
  let gap = 0;
  let pannable = false;
  let pan = 0; // device pixels the skyline is shifted by
  let panMin = 0; // how far it may be shifted, as laid out (not magnified)
  let panMax = 0;
  // Where the skyline is wider than the picture (a phone), the picture can be magnified. A
  // point of the picture is projected with zoom along the shore and scaleY vertically.
  let zoom = 1;
  let panY = 0;
  let zoomMin = 1; // the whole skyline across the picture
  let zoomMax = 1; // a window the size of a fingertip
  let family = "sans-serif";
  /** Each member's window: left and top in device pixels (before the pan), tower and floor. */
  const winX = new Float32Array(c.count);
  const winY = new Float32Array(c.count);
  const towerOf = new Uint8Array(c.count);
  const floorOf = new Uint16Array(c.count);
  /** The roof straight above each member's window, and the highest a line between two may rise. */
  const roofY = new Float32Array(c.count);
  let skyTop = 0;
  /** As a page: the month shown (fractional). Buildings after it are not built yet. */
  let month = c.months;

  function layout() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    width = rect.width;
    height = rect.height;
    dpr = page ? 2 : Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    family = getComputedStyle(canvas).fontFamily || family;
    pannable = !page && width < 700;
    margin = Math.round(
      (page ? width * 0.026 : pannable ? 14 : Math.max(20, width * 0.022)) * dpr
    );

    // The water takes the bottom of the picture; the tallest building most of the rest. As a
    // page, the page's bar lies over the water, and the city keeps to the lower part of the
    // window: the sky above it is where the lines between people run.
    const water = Math.round(
      (page
        ? Math.max(
            clamp(height * 0.19, 58, 110),
            // (Wider than the screen, there is a line of advice on the water above the bar.)
            page.foot() +
              (height < 600
                ? 22
                : width <= 760
                  ? 40
                  : Math.min(88, height * 0.09))
          )
        : clamp(height * 0.19, 58, 110)) * dpr
    );
    ground = canvas.height - water;
    // The skyline fits as a whole. On narrow screens each window has the
    // same address as on desktop, with a tighter horizontal pitch.
    skyTop = page ? Math.round(ground * (width <= 760 ? 0.28 : 0.25)) : 0;
    // Compute both pitches in continuous canvas coordinates. Rounding the
    // pitch down a fraction of a pixel used to cost a hundred-storey tower
    // close to half its height on some phones. Snap only when drawing.
    const tallest = page
      ? Math.max(24 * dpr, Math.min(ground * 0.39, canvas.width * 0.62))
      : Math.max(24 * dpr, ground - (pannable ? 93 : 72) * dpr);
    total = pannable
      ? Math.round(Math.min(width * 2.15, 1080) * dpr)
      : canvas.width;
    const room = total - 2 * margin;
    towers = runs.map(r =>
      shape(
        r.month,
        r.first,
        r.count,
        (0.53 / (0.89 + 0.23 * hash(r.month * 3.1 + 2))) *
          [1.06, 1.2, 0.79, 1.19, 0.93][r.month % 5],
        r.plot
      )
    );
    const highest = Math.max(1, ...towers.map(t => t.rows));
    for (const t of towers) if (t.rows === highest) t.roof = 2;
    gap = Math.max(2, Math.round(room * 0.005));
    const columns = towers.reduce((n, tower) => n + tower.cols, 0);
    pitchX = (room - (towers.length - 1) * gap) / Math.max(1, columns);
    pitchY = tallest / highest;
    winW = Math.max(0.55, pitchX * 0.65);
    winH = Math.max(0.65, pitchY * 0.64);
    let x = margin;
    towers.forEach((tower, index) => {
      tower.x = x;
      x += tower.cols * pitchX + gap;
      const side = (pitchX - winW) / 2;
      for (let row = 0; row < tower.rows; row++) {
        const start = tower.floorStart[row];
        const end = Math.min(tower.count, tower.floorStart[row + 1]);
        const left = tower.x + inset(tower, row) * pitchX + side;
        const top = ground - (row + 1) * pitchY + (pitchY - winH);
        for (let k = start; k < end; k++) {
          const member = tower.first + k;
          winX[member] = left + (k - start) * pitchX;
          winY[member] = top;
          towerOf[member] = index;
          floorOf[member] = row;
          // The roof above this column: where the building steps in, the lower roof beside the crown.
          const column = inset(tower, row) + (k - start);
          const fromEdge = Math.min(column, tower.cols - 1 - column);
          const floors =
            tower.rows - Math.max(0, tower.steps - fromEdge) * tower.stepRows;
          roofY[member] = ground - Math.max(row + 1, floors) * pitchY;
        }
      }
    });
    // The mobile homepage starts among the early cohorts. Keep the panorama
    // and the standalone map in their original coordinate systems.
    panMax = total <= canvas.width ? Math.round((canvas.width - total) / 2) : 0;
    panMin = total <= canvas.width ? panMax : canvas.width - total;
    if (pannable) insetRight = 0;
    zoomMin = pannable
      ? Math.min(1, canvas.width / total)
      : Math.min(1, (canvas.width - insetRight) / total);
    zoomMax = pannable
      ? Math.max(1, (13 * dpr) / pitchX)
      : page
        ? Math.max(1, (18 * dpr) / pitchX)
        : 1;
    zoom = clamp(zoom, zoomMin, zoomMax);
    if (!settled || (page && !moved)) {
      const early = pannable && options.introductions;
      zoom = early ? Math.min(1.2, zoomMax) : page && !pannable ? zoomMin : 1;
      pan = early ? panMax : panMin;
      panY = early ? ground * (1 - zoom) : 0;
    }
    keepInside();
    base.width = lights.width = total;
    base.height = lights.height = canvas.height;
    half.width = Math.max(1, Math.ceil(total / 2.5));
    half.height = Math.max(1, Math.ceil(canvas.height / 2.5));
    soft.width = Math.max(1, Math.ceil(total / 6));
    soft.height = Math.max(1, Math.ceil(canvas.height / 6));
    // One row, coarser than a window's width: the light on the water has no windows in it.
    shine.width = Math.max(1, Math.ceil(total / (9 * dpr)));
    shine.height = 1;
    baseBuilt = -1;
    told = "";
    return true;
  }

  // Fitting all months on a phone reduces the horizontal spacing more
  // than the height. Use the same projection for drawing, hit tests and
  // gesture anchors. Above 1x and in standalone City it stays isotropic.
  const scaleY = (z = zoom) => (pannable && z < 1 ? 0.65 + 0.35 * z : z);

  /**
   * How far the view may be shifted at a magnification. Smaller than the picture, the city is
   * centred and stays on its waterline; larger, any part of it can be brought into view.
   */
  const limits = (z: number) => {
    const wide = total * z;
    // Beside the page's panel, the city keeps to the room the panel leaves.
    const room = canvas.width - insetRight;
    const fits = wide <= room;
    const x0 = fits ? (room - wide) / 2 : room - wide;
    const y0 = z <= 1 ? ground * (1 - scaleY(z)) : canvas.height * (1 - z);
    return { x0, x1: fits ? x0 : 0, y0, y1: z <= 1 ? y0 : 0 };
  };
  function keepInside() {
    const edge = limits(zoom);
    pan = clamp(pan, edge.x0, edge.x1);
    panY = clamp(panY, edge.y0, edge.y1);
  }
  /** Where the waterline is on the screen. */
  const shore = () => ground * scaleY() + panY;

  // ---------- Colours ----------
  const styles = LAMPS;
  const byStyle: number[][] = styles.map(() => []);
  const styleOf = new Uint8Array(c.count);
  const buckets: number[][] = styles.map(() => []);
  for (let i = 0; i < c.count; i++) {
    styleOf[i] = lampLevel(c.degree[i]);
    byStyle[styleOf[i]].push(i);
  }
  // Render the halo once on the cached lights layer. At phone scale a
  // single window can be subpixel, so its centre has a minimum diameter.
  const hot = byStyle[lampLevel(HOT)];
  function hotspots(
    g: CanvasRenderingContext2D,
    members: number[],
    magnified = false
  ) {
    const r = Math.max(1.3 * dpr, Math.min(2.2 * dpr, winW * 0.72));
    g.save();
    g.fillStyle = "#ffc24d";
    g.shadowColor = "#ffab29";
    g.shadowBlur = 4.6 * dpr;
    g.beginPath();
    for (const i of members) {
      const [x, y] = magnified
        ? centre(i)
        : [winX[i] + winW / 2, winY[i] + winH / 2];
      if (x < 0 || x > g.canvas.width || y < 0 || y > g.canvas.height) continue;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, Math.PI * 2);
    }
    g.fill();
    g.restore();
  }

  // ---------- The skyline as a picture ----------
  /** Floors of each building that stand, while the city is going up (all of them afterwards). */
  const standing = (tower: Tower, built: number) => {
    // As a page, a building goes up during its own month.
    if (page) return tower.rows * clamp(month - tower.month);
    if (built >= 1) return tower.rows;
    const index = towers.indexOf(tower);
    // Across a wide screen the city is built from its first month to this one. On a phone the
    // view is at this month's end, so it is built from there back.
    const order = pannable ? towers.length - 1 - index : index;
    const start = (order / towers.length) * 0.57;
    return tower.rows * ease(clamp((built - start) / 0.43));
  };

  /** One building, as far up as it stands: its body, its roof line and what is on the roof. */
  function paintBody(
    g: CanvasRenderingContext2D,
    tower: Tower,
    index: number,
    up: number
  ) {
    const line = Math.max(1, Math.round(dpr * 0.75));
    if (up <= 0) return;
    const full = tower.cols * pitchX;
    const top = ground - up * pitchY;
    for (let row = 0; row < Math.ceil(up); ) {
      // One rectangle per run of floors of the same width.
      const inside = inset(tower, row);
      let end = row;
      while (end < tower.rows && inset(tower, end) === inside) end++;
      const from = ground - Math.min(up, end) * pitchY;
      const to = ground - row * pitchY;
      const left = tower.x + inside * pitchX - 1;
      const wide = full - 2 * inside * pitchX + 2;
      facade(g, tower, left, from, wide, to - from, pitchX, pitchY, dpr);
      if (up >= end) {
        g.fillStyle = `rgba(${INK}, 0.16)`;
        g.fillRect(left, from, wide, line);
      }
      row = end;
    }
    // What stands on a finished roof.
    if (up < tower.rows || !tower.roof || index === towers.length - 1) return;
    const crown = full - 2 * tower.steps * pitchX;
    const box = Math.max(
      2 * pitchX,
      Math.round((crown * 0.4) / pitchX) * pitchX
    );
    const boxLeft = tower.x + Math.round((full - box) / 2 / pitchX) * pitchX;
    const boxTall = Math.max(2, Math.round(pitchY * 1.6));
    g.fillStyle = "#0a2421";
    g.fillRect(boxLeft, top - boxTall, box, boxTall);
    g.fillStyle = `rgba(${INK}, 0.16)`;
    g.fillRect(boxLeft, top - boxTall, box, line);
    if (tower.roof === 2) {
      const mast = Math.round(pitchY * (6 + 7 * hash(tower.month + 31)));
      // Lanterns, then a narrow spire, above the occupied floors.
      for (let step = 0; step < 3; step++) {
        const w = box * (0.82 - step * 0.21);
        const y = top - boxTall - mast * 0.16 * (step + 1);
        const left = boxLeft + (box - w) / 2;
        g.fillStyle = "#09231e";
        g.fillRect(left, y, w, mast * 0.16);
        g.fillStyle = "#ffd88680";
        g.fillRect(left, y, w, 0.52 * dpr);
        g.fillRect(left, y, 0.5 * dpr, mast * 0.16);
        g.fillRect(left + w, y, 0.5 * dpr, mast * 0.16);
      }
      beacon(g, boxLeft + box / 2, top - boxTall - mast, dpr);
      g.fillStyle = `rgba(${INK}, 0.34)`;
      g.fillRect(
        boxLeft + Math.round(box / 2),
        top - boxTall - mast,
        line,
        mast
      );
    }
  }

  // A sample of recent links in map coordinates, behind the buildings.
  // Batch background strokes by brightness, independent of the window layer.
  let paths: Path2D[] = [];
  function buildRecent() {
    paths = Array.from({ length: 9 }, () => new Path2D());
    const samples = Math.min(recent.length, 70);
    for (let j = 0; j < samples; j++) {
      const k = recent[Math.floor((j * recent.length) / samples)];
      const a = c.pairA[k],
        b = c.pairB[k];
      const x1 = winX[a],
        x2 = winX[b],
        span = Math.abs(x2 - x1);
      if (span < total * 0.08 || span > total * 0.68) continue;
      const y1 = roofY[a],
        y2 = roofY[b];
      const peak = Math.max(
        ground * (0.07 + 0.16 * hash(k + 12)),
        Math.min(y1, y2) - ground * (0.04 + hash(k + 5) * 0.27)
      );
      const cy = 2 * peak - (y1 + y2) / 2;
      const path = paths[Math.round(strengthOf(c, k) * 8)];
      path.moveTo(x1, y1);
      path.quadraticCurveTo((x1 + x2) / 2, cy, x2, y2);
    }
  }

  // Paint the hills once for the short reveal so the sky doesn't flash into
  // existence on the frame the final tower is finished.
  let risingSky: HTMLCanvasElement | null = null;
  function paintBase(built: number) {
    const g = baseCtx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, base.width, base.height);
    const floors = towers.map(tower => standing(tower, built));
    const whole = page ? month >= c.months - 0.001 : built >= 1;
    crane = null;

    // The glow a city puts into the air above it, which is what its buildings stand against.
    const tallest =
      towers.reduce((most, tower) => Math.max(most, tower.rows), 1) * pitchY;
    const haze = g.createLinearGradient(0, ground - tallest * 0.9, 0, ground);
    haze.addColorStop(0, "rgba(40, 122, 78, 0)");
    haze.addColorStop(
      1,
      `rgba(40, 122, 78, ${0.26 * (page ? clamp(month / 3) : Math.min(1, built * 1.4))})`
    );
    g.fillStyle = haze;
    g.fillRect(0, ground - tallest, base.width, tallest);

    if (!page && !whole) {
      if (
        !risingSky ||
        risingSky.width !== base.width ||
        risingSky.height !== base.height
      ) {
        risingSky = document.createElement("canvas");
        risingSky.width = base.width;
        risingSky.height = base.height;
        atmosphere(risingSky.getContext("2d")!, ground, dpr, true);
      }
      g.globalAlpha = ease(built);
      g.drawImage(risingSky, 0, 0);
      g.globalAlpha = 1;
    } else if (whole) {
      risingSky = null;
      atmosphere(g, ground, dpr, !page);
      if (!page) buildRecent();
    }
    // Buildings: darker than the lit air behind them, with a roof line that catches the light.
    towers.forEach((tower, index) => paintBody(g, tower, index, floors[index]));

    // Windows, one colour at a time, on a layer of their own.
    const l = lightsCtx;
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.clearRect(0, 0, lights.width, lights.height);
    for (let style = 0; style < styles.length; style++) {
      const members = byStyle[style];
      if (!members.length) continue;
      l.fillStyle = authors || (page && !whole) ? styles[1] : styles[style];
      for (const member of members)
        if (floorOf[member] < floors[towerOf[member]])
          l.fillRect(winX[member], winY[member], winW, winH);
    }
    if (whole && !authors) hotspots(l, hot);
    g.globalAlpha = page ? 0.94 : 1;
    g.drawImage(lights, 0, 0);
    g.globalAlpha = 1;

    if (whole) paintCrane(g);

    // Smaller copies of the lights: their glow in the air, and their reflection in the water.
    // (Halved twice, so the small copy is an average and not a sample.)
    halfCtx.clearRect(0, 0, half.width, half.height);
    halfCtx.imageSmoothingEnabled = true;
    halfCtx.drawImage(lights, 0, 0, half.width, half.height);
    softCtx.clearRect(0, 0, soft.width, soft.height);
    softCtx.imageSmoothingEnabled = true;
    softCtx.drawImage(half, 0, 0, soft.width, soft.height);

    // The lights on the water. Each stretch of the shore throws its light straight down as one
    // long smear, the way still water gives back a city at night. (It used to be the skyline
    // upside down, windows and all, and on a phone that read as more buildings under the
    // waterline, ones that could not be tapped: Yuzheng, 2026-12-01.)
    const water = base.height - ground;
    shineCtx.globalCompositeOperation = "source-over";
    shineCtx.globalAlpha = 1;
    shineCtx.clearRect(0, 0, shine.width, 1);
    shineCtx.imageSmoothingEnabled = true;
    // How much light stands above each stretch of shore: levels of the city, added up.
    shineCtx.globalCompositeOperation = "lighter";
    const LEVELS = 20;
    shineCtx.globalAlpha = SHINE / LEVELS;
    for (let k = 0; k < LEVELS; k++)
      shineCtx.drawImage(
        soft,
        0,
        ((ground / 6) * (k + 0.5)) / LEVELS,
        soft.width,
        1,
        0,
        0,
        shine.width,
        1
      );
    g.save();
    g.imageSmoothingEnabled = true;
    g.drawImage(shine, 0, 0, shine.width, 1, 0, ground, base.width, water);
    g.restore();
    g.save();
    g.globalCompositeOperation = "destination-out";
    const fade = g.createLinearGradient(0, ground, 0, base.height);
    fade.addColorStop(0, "rgba(0, 0, 0, 0.15)");
    fade.addColorStop(0.6, "rgba(0, 0, 0, 0.9)");
    fade.addColorStop(1, "rgba(0, 0, 0, 1)");
    g.fillStyle = fade;
    g.fillRect(0, ground, base.width, water);
    // Ripples: thin lines of darker water.
    g.fillStyle = "rgba(0, 0, 0, 0.3)";
    const ripple = Math.max(2, Math.round(3 * dpr));
    for (let y = ground + ripple; y < base.height; y += ripple)
      g.fillRect(0, y, base.width, Math.max(1, Math.round(dpr * 0.75)));
    g.restore();

    if (whole) {
      harbour(g, lights, ground, dpr, towers, pitchX);
      if (!page) {
        g.save();
        g.globalCompositeOperation = "destination-out";
        const falloff = g.createLinearGradient(0, ground, 0, base.height);
        falloff.addColorStop(0, "#0000");
        falloff.addColorStop(0.48, "#0000");
        falloff.addColorStop(1, "#000");
        g.fillStyle = falloff;
        g.fillRect(0, ground, base.width, water);
        g.restore();
      }
    }
    baseBuilt = page ? month : built;
  }

  /**
   * The waterline and the years along it, straight onto the screen: the same size and as sharp
   * at any magnification.
   */
  function paintShore(g: CanvasRenderingContext2D, built: number) {
    const line = Math.max(1, Math.round(dpr * 0.75));
    const y = Math.round(shore());
    if (y > canvas.height) return;
    g.fillStyle = `rgba(${INK}, 0.2)`;
    g.fillRect(0, y, canvas.width, line);
    if (page && month >= c.months - 0.001) return;
    g.font = `500 ${Math.round(11.5 * dpr)}px ${family}`;
    g.textAlign = "left";
    g.textBaseline = "top";
    towers.forEach((tower, index) => {
      const monthOfYear = (c.startMonth - 1 + tower.month) % 12;
      if (index && monthOfYear) return;
      if (standing(tower, built) <= 0 || zoom >= SHARP) return;
      const x = Math.round(tower.x * zoom + pan);
      if (x < -60 * dpr || x > canvas.width) return;
      const year =
        c.startYear + Math.floor((c.startMonth - 1 + tower.month) / 12);
      g.fillStyle = `rgba(${INK}, 0.32)`;
      g.fillRect(x - 1, y, line, 7 * dpr);
      g.fillStyle = `rgba(${INK}, 0.5)`;
      g.fillText(String(year), x + 5 * dpr, y + 7 * dpr);
    });
  }

  /**
   * Magnified, the buildings in view are painted again at that size, so a window stays a sharp
   * square however large it gets (the picture kept from before would only blur).
   */
  function paintMagnified(g: CanvasRenderingContext2D) {
    const left = -pan / zoom;
    const right = (canvas.width - pan) / zoom;
    const top = -panY / zoom;
    const bottom = (canvas.height - panY) / zoom;
    g.save();
    g.setTransform(zoom, 0, 0, zoom, pan, panY);
    const seen: number[] = [];
    towers.forEach((tower, index) => {
      if (tower.x + tower.cols * pitchX < left - gap || tower.x > right + gap)
        return;
      const up = page ? standing(tower, built) : tower.rows;
      if (up <= 0) return;
      seen.push(index);
      paintBody(g, tower, index, up);
    });
    if (
      seen.includes(towers.length - 1) &&
      (!page || month >= c.months - 0.001)
    )
      paintCrane(g);
    g.restore();
    // The windows, on whole pixels of the screen.
    const wide = Math.max(1, Math.round(winW * zoom));
    const tall = Math.max(1, Math.round(winH * zoom));
    for (const bucket of buckets) bucket.length = 0;
    for (const index of seen) {
      const tower = towers[index];
      const from = Math.max(0, Math.floor((ground - bottom) / pitchY) - 1);
      const to = Math.min(
        (page ? Math.ceil(standing(tower, built)) : tower.rows) - 1,
        Math.ceil((ground - top) / pitchY)
      );
      for (let row = from; row <= to; row++) {
        const start = tower.first + tower.floorStart[row];
        const end =
          tower.first + Math.min(tower.count, tower.floorStart[row + 1]);
        for (let member = start; member < end; member++) {
          const x = winX[member];
          if (x + winW < left || x > right) continue;
          buckets[styleOf[member]].push(member);
        }
      }
    }
    for (let style = 0; style < styles.length; style++) {
      const bucket = buckets[style];
      if (!bucket.length) continue;
      g.fillStyle =
        authors || (page && month < c.months) ? styles[1] : styles[style];
      for (const member of bucket)
        g.fillRect(
          Math.round(winX[member] * zoom + pan),
          Math.round(winY[member] * zoom + panY),
          wide,
          tall
        );
    }
  }

  /**
   * This month's building is still going up: a bare frame stands above its last floor, and a
   * crane on it, kept within the building's own width.
   */
  function paintCrane(g: CanvasRenderingContext2D) {
    const tower = towers[towers.length - 1];
    if (!tower) return;
    const line = Math.max(1, Math.round(dpr * 0.75));
    const inside = inset(tower, tower.rows - 1) * pitchX;
    const left = tower.x + inside;
    const span = tower.cols * pitchX - 2 * inside;
    const roof = ground - tower.rows * pitchY;
    // The frame of the floors to come: columns and slabs, no walls yet. Early in the month,
    // when few floors are built, more of the frame stands above them.
    const planned = Math.ceil(tower.plot / tower.cols);
    const frame =
      Math.max(
        3,
        Math.round(tower.rows * 0.06),
        Math.min(10, Math.round((planned - tower.rows) * 0.14))
      ) * pitchY;
    g.fillStyle = `rgba(${INK}, 0.26)`;
    const bay = Math.max(2, Math.round(tower.cols / 7)) * pitchX;
    for (let x = left; x <= left + span + 1; x += bay)
      g.fillRect(Math.min(x, left + span) - 1, roof - frame, line, frame);
    for (let y = roof - frame; y < roof; y += pitchY * 2)
      g.fillRect(left - 1, y, span + 2, line);

    const top = roof - frame;
    const mastX = Math.round(left + span * 0.72);
    const mast = Math.max(22 * dpr, pitchY * 7);
    const jib = Math.min(
      Math.max(40 * dpr, span * 0.9),
      mastX - tower.x + gap * 0.4
    );
    const tail = Math.min(jib * 0.3, tower.x + tower.cols * pitchX - mastX);
    const peak = top - mast - 6 * dpr;
    g.save();
    g.strokeStyle = `rgba(${INK}, 0.55)`;
    g.lineWidth = Math.max(1, dpr * 0.9);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(mastX, top);
    g.lineTo(mastX, peak);
    g.moveTo(mastX - jib, top - mast);
    g.lineTo(mastX + tail, top - mast);
    g.moveTo(mastX, peak);
    g.lineTo(mastX - jib * 0.7, top - mast);
    g.moveTo(mastX, peak);
    g.lineTo(mastX + tail, top - mast);
    // The hook, hanging over the unfinished floors.
    g.moveTo(mastX - jib * 0.62, top - mast);
    g.lineTo(mastX - jib * 0.62, top - mast * 0.45);
    g.stroke();
    g.fillStyle = `rgba(${INK}, 0.6)`;
    g.fillRect(mastX + tail - 5 * dpr, top - mast, 5 * dpr, 4 * dpr);
    g.restore();
    crane = { x: mastX, y: peak };
  }

  // ---------- What moves ----------
  let crane: { x: number; y: number } | null = null;
  let baseBuilt = -1;
  let settled = false;
  let built = 0; // 0 before the city is first seen, 1 once it stands
  let introStart = -1;

  // A few lit windows shimmer.
  const shimmer: { member: number; rate: number; phase: number }[] = [];
  if (!reducedMotion) {
    const lit: number[] = [];
    for (let i = 0; i < c.count; i++) if (c.degree[i] >= HOT) lit.push(i);
    for (let k = 0; k < Math.min(90, lit.length); k++)
      shimmer.push({
        member: lit[Math.floor(hash(k * 7.3 + 1) * lit.length)],
        rate: 0.5 + hash(k + 11) * 1.4,
        phase: hash(k + 23) * 6.28,
      });
  }

  // Lights travel between members who were in touch in the last two months.
  const recent = page ? [] : busyPairs(c);
  let ambient: { shot: Crossing; start: number } | null = null;
  let nextFlight = 0;
  let flightSeed = 1;

  const centre = (member: number): [number, number] => [
    (winX[member] + winW / 2) * zoom + pan,
    (winY[member] + winH / 2) * scaleY() + panY,
  ];
  /** The way from one window to another: up over the roofs and down again. */
  const arc = (from: number, to: number) => {
    const [x0, y0] = centre(from);
    const [x2, y2] = centre(to);
    const reach = Math.abs(x2 - x0);
    const lift =
      page && held
        ? Math.min(
            canvas.height * 0.65,
            (64 + hash(to) * 118) * dpr + reach * 0.48
          )
        : Math.min(canvas.height * 0.4, 26 * dpr + reach * 0.3);
    const bend =
      reach < 48 * dpr
        ? (x0 > canvas.width * 0.55 ? -1 : 1) * (28 + hash(to + 89) * 65) * dpr
        : 0;
    const x1 = (x0 + x2) / 2 + bend;
    const y1 = Math.max(
      (page && held ? (height < 490 ? 106 : 156) : 10) * dpr,
      Math.min(y0, y2) - lift
    );
    return { x0, y0, x1, y1, x2, y2, bend };
  };
  // When a visitor has already opened a profile, let the skyline keep moving
  // without bringing the automatic name plates back. Only visible recent pairs.
  const nextCrossing = () => {
    const edge = 12 * dpr;
    const inView = ([x, y]: [number, number]) =>
      x > edge &&
      x < canvas.width - edge &&
      y > (pannable ? 74 : 42) * dpr &&
      y < Math.min(shore(), canvas.height) - edge;
    for (let i = 0; i < Math.min(recent.length, 96); i++) {
      const pair = recent[Math.floor(hash(flightSeed++ * 3.7) * recent.length)];
      const a = c.pairA[pair],
        b = c.pairB[pair];
      const start = centre(a),
        end = centre(b);
      if (
        !inView(start) ||
        !inView(end) ||
        Math.abs(start[0] - end[0]) < canvas.width * 0.29
      )
        continue;
      const [source, member] = flightSeed % 2 ? [a, b] : [b, a];
      return { source, main: { member, pair }, branches: [] };
    }
    return null;
  };

  // ---------- The city introduces its people ----------
  // Rotate only while the visitor is browsing the map.
  let authors: readonly number[] | null = null;
  let lensSince = -Infinity;
  const touring = Boolean(options.onGuest) && !page;
  let guest = -1; // the member being introduced
  let featured: Crossing | null = null; // also draws the outgoing introduction
  let hitArc: Path2D | null = null;
  let guestSince = 0;
  let guestLevel = 0; // 0–1, how far the introduction has faded in
  let overGuest = false;
  const controls = options.introductions;
  const tour = controls
    ? attachTour(controls.toggle, controls.en, reducedMotion, () => run())
    : null;
  let nextGuest = Infinity;
  let lastMove = -Infinity;
  const pickGuest = () => {
    const side = canvas.width * (pannable ? 0.12 : 0.08);
    const minY = (pannable ? 76 : 60) * dpr;
    const bottom = Math.min(canvas.height, shore());
    const visible = activeMembers(c).filter(member => {
      if (member === guest) return false;
      const [x, y] = centre(member);
      return (
        x >= side &&
        x <= canvas.width - side &&
        y >= minY &&
        y <= bottom - 53 * dpr
      );
    });
    if (!visible.length) return null;
    const key = (member: number) => personHash(c.linked[member]);
    // Start on the older, denser side, then vary the opening point
    // without moving the map or repeating the previous member.
    const from = guest < 0 ? null : centre(guest)[0];
    const preferred = (member: number) => {
      const x = centre(member)[0];
      return from === null
        ? x < canvas.width * 0.42
        : Math.abs(x - from) > canvas.width * 0.2;
    };
    const sequence = drawOrder(visible, key, "window", Math.random, preferred);
    let fallback: Crossing | null = null;
    for (const member of sequence) {
      const shot = selectCrossing(
        c,
        member,
        centre,
        canvas.width,
        minY,
        bottom - 10 * dpr,
        pannable ? 6 : 9,
        dpr
      );
      if (!shot) continue;
      if (!fallback || shot.branches.length > fallback.branches.length)
        fallback = shot;
      if (shot.branches.length >= (pannable ? 2 : 4)) return shot;
    }
    return fallback;
  };
  const introduce = (now: number) => {
    const shot = pickGuest();
    tour?.reset();
    if (!shot && guest >= 0) return;
    if (!shot) {
      // Nothing suitable in the current viewport. Try again after a gesture.
      nextGuest = reducedMotion ? Infinity : now + 1500;
      return;
    }
    featured = shot;
    const member = shot.source;
    rememberIntro("window", personHash(c.linked[member]));
    guest = member;
    guestSince = now;
    guestLevel = 0;
    overGuest = false;
    hitArc = null;
    const point = (member: number) => {
      const [x, y] = centre(member);
      return { member, x: x / dpr, y: y / dpr };
    };
    options.onGuest?.({
      source: point(member),
    });
  };
  // A generous hit area around the one subject. Other windows retain their usual targets.
  const guestAt = (sx: number, sy: number) => {
    if (guest < 0 || !featured) return -1;
    const [x, y] = centre(guest);
    return Math.hypot(x / dpr - sx, y / dpr - sy) < (coarse ? 18 : 13)
      ? guest
      : -1;
  };
  const onStrand = (x: number, y: number) => {
    if (guest < 0 || !hitArc || !options.onCrossing) return false;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.lineWidth = (coarse ? 32 : 20) * dpr;
    const hit = ctx.isPointInStroke(hitArc, x * dpr, y * dpr);
    ctx.restore();
    return hit;
  };
  /** The introduction is over; the next may begin after `rest` milliseconds. */
  const dismissGuest = (now: number, rest: number, quick = false) => {
    nextGuest = now + rest;
    if (quick) guestLevel = 0;
    if (guest < 0) return;
    guest = -1;
    options.onGuest?.(null, quick);
  };
  // ---------- Highlight ----------
  let hovered = -1;
  let held = false;
  let dragged = false; // the skyline has been dragged once: no need to say that it can be
  let hintLevel = 0;
  // Where the view is gliding to, to bring a member in.
  let travel: { x: number; y: number } | null = null;
  // The chosen window and how many of its people are past each edge, for the pass after the fade.
  let edges: {
    x: number;
    y: number;
    left: number;
    right: number;
    ready: boolean;
  } | null = null;
  let level = 0; // 0–1, how far the highlight has faded in
  let around: {
    member: number;
    weight: number;
    level: number;
    light: ReturnType<typeof beam>;
  }[] = [];
  let since = 0; // when the highlight last changed: its lines draw themselves from then
  let tieFilter = 0;
  const setHovered = (member: number, force = false) => {
    if (member === hovered && !force) return;
    if (member !== hovered) tieFilter = 0;
    hovered = member;
    since = clock(performance.now());
    around = [];
    // In the wall, highlighted windows always mean authors of matching
    // projects. A person's neighbours belong to the connections view.
    if (member < 0 || authors) return;
    for (let k = c.offsets[member]; k < c.offsets[member + 1]; k++) {
      const pair = c.adjacency[k];
      if (tieFilter && levelOf(c, pair) !== tieFilter) continue;
      around.push({
        member: otherOf(c, pair, member),
        weight: interactions(c, pair),
        light: beam(strengthOf(c, pair)),
        level: levelOf(c, pair),
      });
    }
    around = sampledFirst(
      around.sort((p, q) => q.weight - p.weight),
      LINE_LIMIT,
      link => winX[link.member] / total
    );
  };

  function draw(now: number) {
    const g = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (built <= 0) return;
    if (baseBuilt !== (page ? month : built)) paintBase(built);
    const waterline = shore();
    if (page && zoom < 1) {
      g.fillStyle = "#092923";
      g.fillRect(0, waterline, canvas.width, canvas.height - waterline);
    }
    g.imageSmoothingEnabled = true;
    // A filter shows matching windows, not a claim that the people
    // collaborated. The standalone City has its own network renderer.
    if (!page && !authors && built >= 1 && !held) {
      g.save();
      g.translate(pan, panY);
      g.scale(zoom, scaleY());
      paths.forEach((path, i) => {
        const style = beam(i / 8);
        g.lineWidth = dpr * style.width * 0.52;
        g.strokeStyle = `rgba(${style.rgb},${style.alpha * 0.35})`;
        g.stroke(path);
      });
      g.restore();
    }
    g.drawImage(base, pan, panY, base.width * zoom, base.height * scaleY());
    if (zoom >= SHARP && built >= 1) {
      paintMagnified(g);
      if (!authors && (!page || month >= c.months)) hotspots(g, hot, true);
    }
    // The lights' glow in the air above the water.
    g.save();
    g.beginPath();
    g.rect(0, 0, canvas.width, waterline);
    g.clip();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = page ? 0.46 : zoom >= SHARP ? 0.6 : 0.85;
    g.drawImage(soft, pan, panY, base.width * zoom, base.height * scaleY());
    g.restore();
    paintShore(g, built);
    // While the city is going up (or the timeline is somewhere in its past), nothing else moves.
    if (built < 1 || (page && month < c.months - 0.001)) return;
    const seconds = now / 1000;

    if (crane && !reducedMotion) {
      // The crane's warning light, slow as they are.
      const blink = Math.pow(0.5 + 0.5 * Math.sin(seconds * 2.2), 6);
      g.fillStyle = `rgba(255, 110, 84, ${0.25 + 0.75 * blink})`;
      g.beginPath();
      const cx = crane.x * zoom + pan;
      const cy = crane.y * scaleY() + panY;
      g.arc(cx, cy, 1.7 * dpr * Math.max(1, zoom * 0.6), 0, 6.2832);
      g.fill();
      g.fillStyle = `rgba(255, 110, 84, ${0.16 * blink})`;
      g.beginPath();
      g.arc(cx, cy, 6 * dpr * Math.max(1, zoom * 0.6), 0, 6.2832);
      g.fill();
    }

    g.globalCompositeOperation = "lighter";
    if (!authors)
      for (const light of shimmer) {
        const glow = 0.5 + 0.5 * Math.sin(seconds * light.rate + light.phase);
        g.fillStyle = `rgba(255, 236, 200, ${0.5 * glow})`;
        g.fillRect(
          winX[light.member] * zoom + pan,
          winY[light.member] * scaleY() + panY,
          winW * zoom,
          winH * scaleY()
        );
      }
    g.globalCompositeOperation = "source-over";

    // In the project view, dim every facade equally and put a mint point
    // exactly on the window used for hit testing, including during a pan.
    if (authors) {
      const shade = g.createLinearGradient(0, 0, 0, Math.max(1, waterline));
      shade.addColorStop(0, "#03161100");
      shade.addColorStop(1, "#03161147");
      g.fillStyle = shade;
      g.fillRect(0, 0, canvas.width, waterline);
      const density = pannable && zoom < 1 ? Math.sqrt(scaleY() * zoom) : 1;
      // Thousands of commenters can share the same facade. Cap the point
      // size against the actual window spacing, keeping the hit radius intact.
      const radius =
        authors.length > 1000
          ? clamp(
              Math.sqrt(pitchX * zoom * pitchY * scaleY()) * 0.32,
              0.68 * dpr,
              1.55 * dpr
            )
          : (authors.length > 180
              ? width < 480
                ? 1.55 * density
                : 1.9
              : width < 480
                ? 2.3 * Math.sqrt(density)
                : 2.9) * dpr;
      g.beginPath();
      for (const i of authors) {
        const [x, y] = centre(i);
        if (x < 0 || x > canvas.width || y < 0 || y > waterline) continue;
        g.moveTo(x + radius, y);
        g.arc(x, y, radius, 0, Math.PI * 2);
      }
      g.save();
      g.shadowColor = "#4cf6da";
      g.shadowBlur = (authors.length > 1000 ? 2.6 : width < 480 ? 4 : 6) * dpr;
      g.fillStyle = "#8fffe0";
      // All matches appear immediately. A single glint traverses only the
      // matching windows, with no lines implying that they worked together.
      const progress = (now - lensSince) / 360;
      if (!page && !reducedMotion && progress >= 0 && progress < 1) {
        const x = canvas.width * (1.4 * progress - 0.2);
        const shine = g.createLinearGradient(
          x - canvas.width * 0.2,
          0,
          x + canvas.width * 0.2,
          0
        );
        shine.addColorStop(0, "#8fffe0");
        shine.addColorStop(0.5, "#e4fff6");
        shine.addColorStop(1, "#8fffe0");
        g.fillStyle = shine;
      }
      g.fill();
      if (authors.length <= 6) {
        g.lineWidth = 1.2 * dpr;
        g.strokeStyle = "#8fffe0";
        for (const i of authors) {
          const [x, y] = centre(i);
          g.beginPath();
          g.arc(x, y, dpr * 7.5, 0, Math.PI * 2);
          g.stroke();
        }
      }
      g.restore();
    }

    // Leave the stage immediately to a filter, a gesture or a selected person.
    // The standalone City has its own foreground layer and story clock.
    if (
      !page &&
      !authors &&
      hovered < 0 &&
      !down?.dragging &&
      !pinch &&
      !aim &&
      !glide &&
      !travel
    ) {
      if (featured && guestLevel > 0.01) {
        ambient = null;
        const strength = guestLevel * (1 - level);
        g.fillStyle = `rgba(${NIGHT}, ${0.13 * strength})`;
        g.fillRect(0, 0, canvas.width, waterline);
        hitArc = paintCrossing(
          g,
          c,
          featured,
          centre,
          dpr,
          waterline,
          now - guestSince,
          strength,
          true,
          reducedMotion
        );
      } else if (
        !reducedMotion &&
        recent.length &&
        (ambient || !touring || nextGuest - now > 700 || now - lastMove < 650)
      ) {
        if (!ambient && now >= nextFlight) {
          const shot = nextCrossing();
          if (shot) ambient = { shot, start: now };
          else nextFlight = now + 350;
        }
        if (ambient) {
          const age = now - ambient.start;
          const alpha = clamp(age / 90) * clamp((1370 - age) / 365);
          if (age >= 1370) ambient = null;
          else
            paintCrossing(
              g,
              c,
              ambient.shot,
              centre,
              dpr,
              waterline,
              age,
              alpha,
              false,
              false
            );
        }
      } else ambient = null;
    } else ambient = null;

    // One member and everyone they have been in touch with.
    if (level > 0.01 && hovered >= 0) {
      // The rest of the city steps back, so the people they know stand out. Someone who knows
      // nobody yet has nobody to stand out: the city stays as it is around them.
      g.fillStyle = `rgba(${NIGHT}, ${(authors ? 0.26 : around.length ? 0.5 : 0.12) * level})`;
      g.fillRect(0, 0, canvas.width, waterline);
      // The lines grow out of the window, the closest people first; a window lights as its
      // line arrives. Chosen, they take their time; under a passing pointer they are quick.
      const reveal = reducedMotion
        ? 1
        : clamp((now - since) / (held ? 640 : 280));
      const shown = Math.min(around.length, LINE_LIMIT);
      const reached = (k: number) =>
        k < shown ? ease(clamp(reveal * 1.6 - (k / shown) * 0.6)) : reveal;
      const grow = Math.max(
        1,
        Math.round(dpr * (around.length < 40 ? 1.8 : 0.5))
      );
      let left = 0;
      let right = 0;
      // Of the people past the first lines, the closest ones in view (they are in order of
      // closeness): wherever the skyline is dragged to, some lines arrive there.
      const near: number[] = [];
      for (let k = 0; k < around.length; k++) {
        const other = around[k];
        const at = winX[other.member] * zoom + pan;
        if (at < 0) left++;
        else if (at > canvas.width) right++;
        else if (k >= shown && near.length < 10 && pannable && zoom > 1.2)
          near.push(k);
        const lit = clamp(reached(k) * 3 - 2);
        if (lit <= 0) continue;
        g.fillStyle = `rgba(${other.light.rgb}, ${lit * level * (0.24 + 0.76 * other.light.alpha)})`;
        g.fillRect(
          at - grow,
          winY[other.member] * scaleY() + panY - grow,
          winW * zoom + 2 * grow,
          winH * scaleY() + 2 * grow
        );
      }
      // The way to the people they are closest to.
      g.lineWidth = Math.max(1, dpr * 0.9);
      // A held member uses the same bounded fan with and without WebGL.
      if (reveal >= 1 && (!page || held))
        for (const k of near) {
          const path = arc(hovered, around[k].member);
          g.strokeStyle = `rgba(${around[k].light.rgb}, ${0.5 * level * around[k].light.alpha})`;
          g.lineWidth = around[k].light.width * dpr;
          g.beginPath();
          g.moveTo(path.x0, path.y0);
          g.quadraticCurveTo(path.x1, path.y1, path.x2, path.y2);
          g.stroke();
        }
      for (let k = shown - 1; k >= 0 && (!page || held); k--) {
        const t = reached(k);
        if (t <= 0) continue;
        const path = arc(hovered, around[k].member);
        // The first part of the curve, as far as it has grown.
        const ax = path.x0 + (path.x1 - path.x0) * t;
        const ay = path.y0 + (path.y1 - path.y0) * t;
        const bx = path.x1 + (path.x2 - path.x1) * t;
        const by = path.y1 + (path.y2 - path.y1) * t;
        const light = around[k].light;
        g.lineWidth = Math.max(1, dpr * light.width);
        g.strokeStyle = `rgba(${light.rgb}, ${level * light.alpha})`;
        g.beginPath();
        g.moveTo(path.x0, path.y0);
        if (path.bend && held) {
          // Neighbours can live a pixel apart in the same tower. A single
          // quadratic then folds back on itself. Open a small loop into the
          // available sky, keeping both endpoints on their actual windows.
          const reverse = (path.x2 - path.x0) * path.bend < 0;
          const cx = path.x0 + (reverse ? path.bend : 0),
            dx = path.x2 + (reverse ? 0 : path.bend);
          const px = path.x0 + (cx - path.x0) * t,
            py = ay;
          const qx = cx + (dx - cx) * t;
          const rx = dx + (path.x2 - dx) * t;
          const sx = px + (qx - px) * t,
            sy = py + (path.y1 - py) * t;
          const tx = qx + (rx - qx) * t,
            ty = path.y1 + (by - path.y1) * t;
          g.bezierCurveTo(
            px,
            py,
            sx,
            sy,
            sx + (tx - sx) * t,
            sy + (ty - sy) * t
          );
        } else
          g.quadraticCurveTo(ax, ay, ax + (bx - ax) * t, ay + (by - ay) * t);
        if (light.alpha > 0.72) {
          g.save();
          g.shadowColor = `rgba(${light.rgb}, .64)`;
          g.shadowBlur = 5 * dpr;
          g.stroke();
          g.restore();
        } else g.stroke();
      }
      const [x, y] = centre(hovered);
      const side = Math.max(
        6 * dpr,
        Math.max(winW, winH) * zoom * 1.1 + 2 * dpr
      );
      g.fillStyle = c.degree[hovered] >= HOT ? styles[5] : "#f5fffd";
      g.fillRect(x - side / 2, y - side / 2, side, side);
      // The ring clears the window, however large the window is.
      const ring = Math.max((page ? 12 : 9) * dpr, side * 0.72 + 3 * dpr);

      // Where the card sits under the picture, the picture marks the chosen window itself: a
      // ring that travels with the city, and one ripple when it is chosen.
      if (held) {
        const breath = reducedMotion
          ? 0.5
          : 0.5 + 0.5 * Math.sin(seconds * 2.6);
        g.lineWidth = 1.9 * dpr;
        if (page && !c.degree[hovered]) {
          g.save();
          g.shadowColor = "#bffff7";
          g.shadowBlur = 18 * dpr;
          g.fillStyle = "#bcfff233";
          g.beginPath();
          g.arc(x, y, ring, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#fff9dc";
          g.beginPath();
          g.arc(x, y, 4 * dpr, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        g.strokeStyle = `rgba(${FOCUS}, ${level * (0.7 + 0.3 * breath)})`;
        g.beginPath();
        g.arc(x, y, ring + 1.2 * breath * dpr, 0, 6.2832);
        g.stroke();
        const ripple = reducedMotion ? 1 : clamp((now - since) / 760);
        if (ripple < 1) {
          g.strokeStyle = `rgba(${FOCUS}, ${0.55 * (1 - ripple)})`;
          g.beginPath();
          g.arc(x, y, ring + 30 * ease(ripple) * dpr, 0, 6.2832);
          g.stroke();
        }
        edges = { x, y, left, right, ready: reveal >= 1 };
      }
    }
  }

  /**
   * What is said at the edges of a skyline wider than its picture, drawn after the edges fade so
   * that it stays legible: where the chosen window went, how many of its people are past each
   * edge, and, before the first drag, that the skyline can be dragged.
   */
  /**
   * Magnified, the years along the waterline are usually out of view, so each building in view
   * says its month at the foot of the picture.
   */
  function paintMonths(g: CanvasRenderingContext2D) {
    if (!options.month || zoom < SHARP) return;
    // (As a page, above the page's bar.)
    const y = Math.min(
      shore() + 16 * dpr,
      canvas.height - (page ? page.foot() + 18 : 16) * dpr
    );
    g.font = `500 ${11.5 * dpr}px ${family}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const tower of towers) {
      const left = Math.max(0, tower.x * zoom + pan);
      const right = Math.min(
        canvas.width,
        (tower.x + tower.cols * pitchX) * zoom + pan
      );
      if (right - left < 70 * dpr) continue;
      const at = tower.month + c.startMonth - 1;
      const words = options.month(
        c.startYear + Math.floor(at / 12),
        (at % 12) + 1
      );
      const wide = g.measureText(words).width + 18 * dpr;
      const tall = 22 * dpr;
      const x = (left + right) / 2;
      g.fillStyle = `rgba(${NIGHT}, 0.72)`;
      g.beginPath();
      if (g.roundRect)
        g.roundRect(x - wide / 2, y - tall / 2, wide, tall, tall / 2);
      else g.rect(x - wide / 2, y - tall / 2, wide, tall);
      g.fill();
      g.fillStyle = `rgba(${INK}, 0.82)`;
      g.fillText(words, x, y + dpr * 0.5);
    }
  }

  const footline = () =>
    page
      ? Math.min(
          shore() + (pannable ? 35 : 19) * dpr,
          canvas.height - (page.foot() + (zoom >= SHARP ? 46 : 19)) * dpr
        )
      : Math.min(
          shore() + (canvas.height - ground) * 0.6,
          canvas.height - (zoom >= SHARP ? 44 : 18) * dpr
        );
  function overlay() {
    const g = ctx;
    paintMonths(g);
    if (edges && held && hovered >= 0 && pannable && level > 0.01) {
      const { x, y, left, right, ready } = edges;
      const away = x < 0 ? -1 : x > canvas.width ? 1 : 0;
      if (away) {
        const at = away < 0 ? 16 * dpr : canvas.width - 16 * dpr;
        g.fillStyle = `rgba(255, 250, 235, ${level})`;
        g.fillRect(at - 2 * dpr, y - 2 * dpr, 4 * dpr, 4 * dpr);
        g.lineWidth = 1.5 * dpr;
        g.strokeStyle = `rgba(${FOCUS}, ${level})`;
        g.beginPath();
        g.arc(at, y, 7 * dpr, 0, 6.2832);
        g.stroke();
      }
      if (ready && options.beyond) {
        const middle = footline();
        g.font = `600 ${12.5 * dpr}px ${family}`;
        g.textBaseline = "middle";
        g.fillStyle = `rgba(${FOCUS}, ${0.95 * level})`;
        if (left) {
          g.textAlign = "left";
          g.fillText(`‹ ${options.beyond(left)}`, 14 * dpr, middle);
        }
        if (right) {
          g.textAlign = "right";
          g.fillText(
            `${options.beyond(right)} ›`,
            canvas.width - 14 * dpr,
            middle
          );
        }
      }
    }
    // Wider than the picture and not yet dragged: say that it can be.
    const wanted =
      options.hint && pannable && settled && !dragged && hovered < 0 ? 1 : 0;
    hintLevel += (wanted - hintLevel) * (reducedMotion ? 1 : 0.08);
    if (options.hint && hintLevel > 0.02) {
      // Beside the page's text (a window too narrow for the whole city, on a wide layout) the
      // caption lies over the bottom of the water: there the hint keeps to the top of it.
      const middle =
        options.docked?.() === false
          ? Math.min(footline(), shore() + (canvas.height - ground) * 0.3)
          : footline();
      g.font = `500 ${12.5 * dpr}px ${family}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const wide = g.measureText(options.hint).width + 26 * dpr;
      const tall = 26 * dpr;
      g.fillStyle = `rgba(${NIGHT}, ${0.62 * hintLevel})`;
      g.beginPath();
      if (g.roundRect)
        g.roundRect(
          canvas.width / 2 - wide / 2,
          middle - tall / 2,
          wide,
          tall,
          tall / 2
        );
      else g.rect(canvas.width / 2 - wide / 2, middle - tall / 2, wide, tall);
      g.fill();
      g.fillStyle = `rgba(${INK}, ${0.8 * hintLevel})`;
      g.fillText(options.hint, canvas.width / 2, middle + dpr * 0.5);
    }
  }

  /** Where the skyline runs on past an edge of a narrow screen, it fades out: there is more. */
  function fadeEdges() {
    if (!pannable) return;
    const g = ctx;
    const edge = 15 * dpr;
    g.save();
    g.globalCompositeOperation = "destination-out";
    // Focusing the early cohorts moves the brighter sky toward the top.
    // Blend it back into the section behind the controls.
    if (zoom > 1 && panY < 0) {
      const top = g.createLinearGradient(0, 0, 0, 52 * dpr);
      top.addColorStop(0, "#000");
      top.addColorStop(1, "transparent");
      g.fillStyle = top;
      g.fillRect(0, 0, canvas.width, 52 * dpr);
    }
    const side = limits(zoom);
    if (side.x0 === side.x1) {
      g.restore();
      return;
    }
    if (pan < side.x1 - 1) {
      const fade = g.createLinearGradient(0, 0, edge, 0);
      fade.addColorStop(0, "rgba(0, 0, 0, 1)");
      fade.addColorStop(1, "rgba(0, 0, 0, 0)");
      g.fillStyle = fade;
      g.fillRect(0, 0, edge, canvas.height);
    }
    if (pan > side.x0 + 1) {
      const fade = g.createLinearGradient(
        canvas.width - edge,
        0,
        canvas.width,
        0
      );
      fade.addColorStop(0, "rgba(0, 0, 0, 0)");
      fade.addColorStop(1, "rgba(0, 0, 0, 1)");
      g.fillStyle = fade;
      g.fillRect(canvas.width - edge, 0, edge, canvas.height);
    }
    g.restore();
  }

  // ---------- Pointer ----------
  /** The member whose window is under a point (CSS pixels on the canvas), or -1. */
  const memberAt = (sx: number, sy: number) => {
    if (built < 1) return -1;
    if (authors) {
      let closest = -1;
      const waterline = shore();
      let distance = ((coarse ? 24 : 14) * dpr) ** 2;
      for (const i of authors) {
        const [x, y] = centre(i);
        if (x < 0 || x > canvas.width || y < 0 || y > waterline) continue;
        const d = (x - sx * dpr) ** 2 + (y - sy * dpr) ** 2;
        if (d < distance) {
          closest = i;
          distance = d;
        }
      }
      return closest;
    }
    // A fingertip's reach on the screen, and never less than the way to the nearest window.
    const reach = Math.max(
      ((coarse ? 9 : 4) * dpr) / zoom,
      Math.max(pitchX, pitchY) * 0.75
    );
    const px = (sx * dpr - pan) / zoom;
    const py = (sy * dpr - panY) / scaleY();
    let best = -1;
    let bestDistance = reach * reach;
    for (const tower of towers) {
      if (px < tower.x - reach || px > tower.x + tower.cols * pitchX + reach)
        continue;
      const row = Math.floor((ground - py) / pitchY);
      const up = page ? standing(tower, built) : tower.rows;
      for (let r = row - 1; r <= row + 1; r++) {
        if (r < 0 || r >= tower.rows || r >= up) continue;
        const start = tower.floorStart[r];
        const end = Math.min(tower.count, tower.floorStart[r + 1]);
        const col = Math.floor((px - tower.x) / pitchX) - inset(tower, r);
        for (let k = col - 1; k <= col + 1; k++) {
          if (k < 0 || start + k >= end) continue;
          const member = tower.first + start + k;
          const dx = winX[member] + winW / 2 - px;
          const dy = ((winY[member] + winH / 2 - py) * scaleY()) / zoom;
          const d = dx * dx + dy * dy;
          if (d < bestDistance) {
            bestDistance = d;
            best = member;
          }
        }
      }
    }
    return best;
  };
  const local = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top] as const;
  };
  const locate = (member: number): [number, number] | null => {
    if (member < 0 || member >= c.count || built < 1) return null;
    const [x, y] = centre(member);
    return x >= 0 && x <= canvas.width && y >= 0 && y <= canvas.height
      ? [x / dpr, y / dpr]
      : null;
  };

  // One finger: a press that moves sideways walks along the skyline (where it is wider than the
  // screen), and once it is moving, magnified, it moves the picture up and down as well; a press
  // that does not move is a pick; a swipe that starts up or down scrolls the page, always. Two
  // fingers magnify the picture and move it. A second tap on the same spot magnifies it there.
  let down: {
    id: number;
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    speed: number;
    dragging: boolean;
  } | null = null;
  let glide = 0; // device pixels per second, after a flick
  let moved = false; // the page's visitor has taken the view: a new layout keeps it
  let insetRight = 0; // device pixels at the right that the page's panel covers
  let fingers = 0; // touches on the picture: with two, the one-finger handlers stand aside
  let lastTap: { x: number; y: number; time: number } | null = null;
  // A magnification on its way: a point of the picture is held at a point of the screen.
  let aim: {
    zoom: number;
    wx: number;
    wy: number;
    sx: number;
    sy: number;
  } | null = null;

  // What the buttons beside the picture need to know, told only when it changes.
  let told = "";
  const announce = () => {
    const state = {
      zoomable: zoomMax > 1,
      canGrow: zoom < zoomMax * 0.99,
      canShrink: zoom > zoomMin * 1.01,
    };
    const key = `${state.zoomable}${state.canGrow}${state.canShrink}`;
    if (key === told) return;
    told = key;
    options.onZoom?.(state);
  };
  /** Moves to a magnification, keeping what is at a point of the screen (device pixels) there. */
  const magnify = (to: number, sx: number, sy: number) => {
    glide = 0;
    travel = null;
    moved = to > zoomMin * 1.001 || pannable;
    aim = {
      zoom: clamp(to, zoomMin, zoomMax),
      wx: (sx - pan) / zoom,
      wy: (sy - panY) / scaleY(),
      sx,
      sy,
    };
    run();
  };
  /** The magnifications the buttons and the double tap step through. */
  const stops = () =>
    [zoomMin, 1, Math.min(zoomMax, 2.4), zoomMax].filter(
      (stop, index, all) => index === 0 || stop > all[index - 1] * 1.05
    );
  const step = (direction: 1 | -1, sx: number, sy: number) => {
    const all = stops();
    const next =
      direction > 0
        ? all.find(stop => stop > zoom * 1.03)
        : [...all].reverse().find(stop => stop < zoom * 0.97);
    if (next !== undefined) magnify(next, sx, sy);
  };

  const onMove = (event: PointerEvent) => {
    if (fingers >= 2) return;
    const [x, y] = local(event);
    if (down && event.pointerId === down.id) {
      const dx = x - down.x;
      const roaming = Boolean(page) && zoom > 1.001;
      if (
        (pannable || roaming) &&
        !down.dragging &&
        (roaming
          ? Math.hypot(dx, y - down.y) > 5
          : Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(y - down.y))
      ) {
        down.dragging = true;
        dragged = true;
        moved = true;
        travel = null;
        aim = null;
        canvas.setPointerCapture(event.pointerId);
        options.onTurn?.();
      }
      if (down.dragging) {
        const edge = limits(zoom);
        const move = (x - down.lastX) * dpr;
        pan = clamp(pan + move, edge.x0, edge.x1);
        if (zoom > 1)
          panY = clamp(panY + (y - down.lastY) * dpr, edge.y0, edge.y1);
        const dt = Math.max(1, event.timeStamp - down.lastTime);
        down.speed = 0.8 * (move / dt) + 0.2 * down.speed;
        down.lastX = x;
        down.lastY = y;
        down.lastTime = event.timeStamp;
        run();
        return;
      }
    }
    if (event.pointerType !== "mouse") return;
    if (Math.hypot(event.clientX - seenX, event.clientY - seenY) > 2) {
      seenX = event.clientX;
      seenY = event.clientY;
      lastMove = clock(performance.now());
    }
    const beside = !held && (guestAt(x, y) >= 0 || onStrand(x, y));
    overGuest = beside;
    const member = beside ? -1 : memberAt(x, y);
    canvas.style.cursor =
      member >= 0 || beside
        ? "pointer"
        : pannable || zoom > 1.001
          ? "grab"
          : "default";
    if (held) {
      // As a page, another window can still be pointed at while someone is looked at: the page
      // says who it is, and the lines stay with the one looked at.
      if (page) {
        const at = locate(member);
        if (at) options.onHover(member, at[0], at[1]);
        else options.onHover(-1, x, y);
      }
      return;
    }
    setHovered(member);
    const at = locate(member);
    if (at) options.onHover(member, at[0], at[1]);
    else options.onHover(-1, x, y);
    run();
  };
  let seenX = -1;
  let seenY = -1;
  const onLeave = () => {
    overGuest = false;
    if (held) {
      if (page) options.onHover(-1, 0, 0);
      return;
    }
    setHovered(-1);
    options.onHover(-1, 0, 0);
  };
  const onDown = (event: PointerEvent) => {
    if (fingers >= 2) return;
    const [x, y] = local(event);
    glide = 0;
    down = {
      id: event.pointerId,
      x,
      y,
      lastX: x,
      lastY: y,
      lastTime: event.timeStamp,
      speed: 0,
      dragging: false,
    };
  };
  const onUp = (event: PointerEvent) => {
    if (!down || event.pointerId !== down.id) return;
    const [x, y] = local(event);
    const press = down;
    down = null;
    if (press.dragging) {
      if (event.timeStamp - press.lastTime < 80) glide = press.speed * 1000;
      return;
    }
    if (Math.hypot(x - press.x, y - press.y) > 6) return;
    // A second tap on the same spot magnifies the picture there; at its largest, back it goes.
    const again =
      event.pointerType !== "mouse" &&
      zoomMax > 1 &&
      lastTap &&
      event.timeStamp - lastTap.time < 320 &&
      Math.hypot(x - lastTap.x, y - lastTap.y) < 28;
    if (again) {
      lastTap = null;
      if (zoom >= zoomMax * 0.97) magnify(1, x * dpr, y * dpr);
      else step(1, x * dpr, y * dpr);
      return;
    }
    if (
      page &&
      !authors &&
      coarse &&
      !held &&
      zoom <= 1.01 &&
      month >= c.months &&
      memberAt(x, y) >= 0
    ) {
      magnify(3.6, x * dpr, y * dpr);
      lastTap = null;
      return;
    }
    if (held && hovered >= 0) {
      const [u, v] = centre(hovered);
      if (Math.hypot(x - u / dpr, y - v / dpr) <= 12) return;
    }
    const subject = guestAt(x, y);
    if (subject >= 0) {
      lastTap = null;
      options.onPick(subject);
      return;
    }
    if (onStrand(x, y)) {
      lastTap = null;
      options.onCrossing?.();
      return;
    }
    lastTap = { x, y, time: event.timeStamp };
    options.onPick(memberAt(x, y));
  };
  const onCancel = () => {
    down = null;
  };
  // As a page, the wheel (or two fingers on a trackpad) magnifies around the pointer.
  const onWheel = (event: WheelEvent) => {
    if (!page || zoomMax <= 1) return;
    event.preventDefault();
    const [x, y] = [event.offsetX * dpr, event.offsetY * dpr];
    const to = clamp(
      zoom * Math.exp(-event.deltaY * (event.ctrlKey ? 0.012 : 0.0024)),
      zoomMin,
      zoomMax
    );
    if (to === zoom) return;
    aim = null;
    travel = null;
    glide = 0;
    const wx = (x - pan) / zoom;
    const wy = (y - panY) / scaleY();
    zoom = to;
    pan = x - wx * zoom;
    panY = y - wy * scaleY();
    moved = zoom > zoomMin * 1.001;
    dragged = true;
    keepInside();
    announce();
    run();
  };
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

  // Two fingers. Touch events, because only they can keep the browser from taking a two-finger
  // gesture for itself (its own zoom of the whole page) while one finger still scrolls the page.
  let pinch: { span: number; zoom: number; wx: number; wy: number } | null =
    null;
  // One finger: which way it set off. Sideways, the page must not scroll for the rest of that
  // drag (Safari would follow the drag's every dip and rise with the page), so the picture can
  // be steered up and down too; up or down, the page scrolls and the picture stays out of it.
  let swipe: { x: number; y: number; sideways: boolean | null } | null = null;
  const between = (touches: TouchList) => {
    const rect = canvas.getBoundingClientRect();
    const ax = (touches[0].clientX - rect.left) * dpr;
    const ay = (touches[0].clientY - rect.top) * dpr;
    const bx = (touches[1].clientX - rect.left) * dpr;
    const by = (touches[1].clientY - rect.top) * dpr;
    return {
      x: (ax + bx) / 2,
      y: (ay + by) / 2,
      span: Math.max(1, Math.hypot(bx - ax, by - ay)),
    };
  };
  const onTouchStart = (event: TouchEvent) => {
    fingers = event.touches.length;
    swipe =
      fingers === 1
        ? {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY,
            sideways: null,
          }
        : null;
    if (fingers !== 2 || zoomMax <= 1 || built < 1) return;
    event.preventDefault();
    const mid = between(event.touches);
    pinch = {
      span: mid.span,
      zoom,
      wx: (mid.x - pan) / zoom,
      wy: (mid.y - panY) / scaleY(),
    };
    down = null;
    lastTap = null;
    glide = 0;
    travel = null;
    aim = null;
    dragged = true;
    moved = true;
    options.onTurn?.();
  };
  const onTouchMove = (event: TouchEvent) => {
    if (swipe && pannable && event.touches.length === 1) {
      if (swipe.sideways === null) {
        const dx = event.touches[0].clientX - swipe.x;
        const dy = event.touches[0].clientY - swipe.y;
        if (Math.hypot(dx, dy) >= 4)
          swipe.sideways = Math.abs(dx) > Math.abs(dy);
      }
      if (swipe.sideways && event.cancelable) event.preventDefault();
      return;
    }
    if (!pinch || event.touches.length < 2) return;
    event.preventDefault();
    const mid = between(event.touches);
    zoom = clamp((pinch.zoom * mid.span) / pinch.span, zoomMin, zoomMax);
    pan = mid.x - pinch.wx * zoom;
    panY = mid.y - pinch.wy * scaleY();
    keepInside();
    announce();
    run();
  };
  const onTouchEnd = (event: TouchEvent) => {
    fingers = event.touches.length;
    if (!pinch || fingers >= 2) return;
    pinch = null;
    // Let go almost at the picture as laid out, or almost at either end: make it exactly that.
    if (Math.abs(zoom - 1) < 0.07) magnify(1, canvas.width / 2, shore());
    else if (zoom < zoomMin * 1.1) magnify(zoomMin, canvas.width / 2, shore());
    else if (zoom > zoomMax * 0.94)
      magnify(zoomMax, canvas.width / 2, canvas.height / 2);
  };
  // Safari's own two-finger gesture, which would zoom the page.
  const onGesture = (event: Event) => {
    if (zoomMax > 1) event.preventDefault();
  };
  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onTouchEnd);
  canvas.addEventListener("touchcancel", onTouchEnd);
  canvas.addEventListener("gesturestart", onGesture);

  // A recording can drive the clock by hand (window.__cityTune.clock, in milliseconds;
  // development only), so every frame it captures is the frame it asked for.
  const clock = (now: number) => {
    const manual =
      import.meta.env?.DEV &&
      (window as unknown as { __cityTune?: { clock?: number } }).__cityTune
        ?.clock;
    return typeof manual === "number" ? manual : now;
  };

  // ---------- Frames, only while on screen ----------
  let visible = false;
  let frame = 0;
  let last = performance.now();
  let skip = false;
  let pointed = -1;
  const loop = (time: number) => {
    const now = clock(time);
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (introStart >= 0 && built < 1) {
      const duration = (pannable ? INTRO_SECONDS_NARROW : INTRO_SECONDS) * 1000;
      built = clamp(0.18 + (0.82 * (now - introStart)) / duration, 0.0001, 1);
      if (built >= 1) settled = true;
    }
    // The city introduces someone while nobody is touching it.
    if (touring && !authors && built >= 1) {
      if (nextGuest === Infinity) nextGuest = now;
      // The picture being dragged or magnified takes the name off its window. A finger that
      // only scrolls the page past does not; but nobody is introduced under a finger.
      const moving = Boolean(
        down?.dragging || pinch || aim || glide || travel !== null
      );
      if (guest >= 0) {
        if (moving) dismissGuest(now, reducedMotion ? 0 : 1500, true);
        else if (
          tour?.tick(
            now,
            Boolean(
              down ||
                fingers ||
                hovered >= 0 ||
                held ||
                overGuest ||
                controls?.reading()
            )
          )
        )
          introduce(now);
      } else if (
        now >= nextGuest &&
        !moving &&
        !held &&
        !down &&
        !fingers &&
        hovered < 0 &&
        now - lastMove > 650
      )
        introduce(now);
    }
    guestLevel +=
      ((guest >= 0 ? 1 : 0) - guestLevel) *
      (reducedMotion ? 1 : Math.min(1, dt * (guest >= 0 ? 17 : 15)));
    if (glide) {
      const edge = limits(zoom);
      pan = clamp(pan + glide * dt, edge.x0, edge.x1);
      glide *= Math.exp(-dt * 3.2);
      if (Math.abs(glide) < 8 || pan === edge.x0 || pan === edge.x1) glide = 0;
    }
    if (travel !== null) {
      const k = Math.min(1, dt * 6.5);
      pan += (travel.x - pan) * k;
      panY += (travel.y - panY) * k;
      if (Math.abs(travel.x - pan) < 1 && Math.abs(travel.y - panY) < 1) {
        pan = travel.x;
        panY = travel.y;
        travel = null;
      }
    }
    if (aim) {
      // Magnification is felt in ratios, so it is approached in ratios.
      const k = reducedMotion ? 1 : Math.min(1, dt * 9);
      zoom *= Math.pow(aim.zoom / zoom, k);
      if (Math.abs(aim.zoom / zoom - 1) < 0.004) zoom = aim.zoom;
      pan = aim.sx - aim.wx * zoom;
      panY = aim.sy - aim.wy * scaleY();
      keepInside();
      if (zoom === aim.zoom) aim = null;
      announce();
    }
    // A test can read the view (window.__cityTune.view; development only).
    if (import.meta.env?.DEV) {
      const tune = (
        window as unknown as { __cityTune?: Record<string, unknown> }
      ).__cityTune;
      if (tune) tune.view = { zoom, pan, panY, zoomMin, zoomMax };
    }
    // A recording can point at a member (window.__cityTune.point; development only).
    const point =
      import.meta.env?.DEV &&
      (window as unknown as { __cityTune?: { point?: number } }).__cityTune
        ?.point;
    if (typeof point === "number" && point !== pointed) {
      pointed = point;
      setHovered(point);
      const at = locate(point);
      options.onHover(at ? point : -1, at?.[0] ?? 0, at?.[1] ?? 0);
    }
    level += ((hovered >= 0 ? 1 : 0) - level) * Math.min(1, dt * 9);
    // Standing and untouched, the city draws at half the frame rate.
    const idle =
      built >= 1 &&
      hovered < 0 &&
      level < 0.01 &&
      !ambient &&
      (page || !authors || now - lensSince > 360) &&
      !(guest >= 0 ? now - guestSince < 2600 : guestLevel > 0.01) &&
      !glide &&
      !down &&
      !pinch &&
      !aim &&
      travel === null;
    // City animates the current connection in a separate SVG. Preserve the
    // last canvas frame until the camera, timeline, lens or selection moves.
    // Always paint the final frame before sleeping, including after a zoom.
    skip = idle && !page && !skip;
    if (!skip) {
      draw(now);
      fadeEdges();
      overlay();
    }
    // Once it stands, with nothing moving, there is nothing to draw again.
    const still =
      built >= 1 &&
      (reducedMotion || (page && idle)) &&
      !glide &&
      !aim &&
      travel === null &&
      Math.abs(level - (hovered >= 0 ? 1 : 0)) < 0.01 &&
      Math.abs(guestLevel - (guest >= 0 ? 1 : 0)) < 0.01 &&
      // With reduced motion the visitor can still opt into timed, static changes.
      !(
        touring &&
        !authors &&
        !held &&
        hovered < 0 &&
        ((guest >= 0 && tour && !tour.paused) ||
          (guest < 0 && nextGuest !== Infinity))
      );
    if (!still) frame = requestAnimationFrame(loop);
  };
  const run = () => {
    // Something changed: the next frame is drawn, whatever the idle rhythm was. (It used to be
    // every other frame regardless, so with reduced motion, where one frame is all there is, a
    // picture laid out anew could be left blank.)
    skip = true;
    if (!frame && visible && !document.hidden) {
      last = clock(performance.now());
      frame = requestAnimationFrame(loop);
    }
  };
  const startIntro = () => {
    if (introStart >= 0) return;
    // While the picture is being designed, a page can ask for it finished (development only).
    const skip =
      import.meta.env?.DEV &&
      (window as unknown as { __cityTune?: { skipIntro?: boolean } }).__cityTune
        ?.skipIntro;
    if (reducedMotion || skip || page) {
      built = 1;
      settled = true;
      introStart = 0;
      return;
    }
    introStart = clock(performance.now());
  };
  const seen = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (entry && entry.intersectionRatio >= 0.12) startIntro();
      run();
    },
    { threshold: [0, 0.12] }
  );
  seen.observe(canvas);
  document.addEventListener("visibilitychange", run);
  const resize = new ResizeObserver(() => {
    if (!layout()) return;
    if (guest >= 0) {
      const [x, y] = centre(guest);
      if (x < 0 || x > canvas.width || y < 0 || y > shore())
        dismissGuest(clock(performance.now()), 0, true);
      else
        options.onGuest?.({
          source: { member: guest, x: x / dpr, y: y / dpr },
        });
    }
    announce();
    run();
    options.onResize?.();
  });
  resize.observe(canvas);
  if (layout()) announce();
  // A profile URL can need its window coordinates before the first
  // IntersectionObserver callback. The page controls its own timeline.
  if (page) startIntro();

  return {
    setAuthors(next) {
      if (authors === next) return;
      if (Boolean(authors) !== Boolean(next)) baseBuilt = -1;
      authors = next;
      if (next) {
        // A visitor picked a view: stop the automatic introduction and let
        // the visitor choose the first project, even mid entrance animation.
        lensSince = clock(performance.now());
        dismissGuest(lensSince, 0, true);
        built = 1;
        settled = true;
        introStart = 0;
        ambient = null;
        // After a drag or zoom, sparse categories can be entirely offscreen.
        // Centre one window if needed, without opening or endorsing a project.
        glide = 0;
        travel = aim = null;
        if (
          pannable &&
          next.length &&
          !next.some(i => {
            const [x, y] = centre(i);
            return (
              x >= 24 * dpr &&
              x < canvas.width - 24 * dpr &&
              y >= 0 &&
              y <= shore()
            );
          })
        ) {
          const member = next[Math.floor(next.length / 2)];
          const edge = limits(zoom);
          pan = clamp(
            canvas.width / 2 - (winX[member] + winW / 2) * zoom,
            edge.x0,
            edge.x1
          );
          panY = clamp(
            canvas.height / 2 - (winY[member] + winH / 2) * scaleY(),
            edge.y0,
            edge.y1
          );
        }
      }
      setHovered(-1);
      held = false;
      level = guestLevel = 0;
      run();
    },
    setTie(next) {
      if (next === tieFilter) return;
      tieFilter = next;
      setHovered(hovered, true);
      run();
    },
    highlight(member: number, hold = false) {
      setHovered(member);
      held = hold && member >= 0;
      // A selected card stays put. Resume introductions only after it closes.
      if (member >= 0)
        dismissGuest(clock(performance.now()), reducedMotion ? 0 : 800, true);
      // Someone found by name may be out of view on a narrow screen: bring their building in.
      // Under a docked card the view glides there; a floating card is placed at once, so the
      // view jumps.
      if (member >= 0 && (pannable || zoom > 1.001) && built >= 1) {
        const [x, y] = centre(member);
        const docked = Boolean(options.docked?.());
        const near = (docked ? 56 : 24) * dpr;
        const outside =
          x < near ||
          x > canvas.width - near ||
          (zoom > 1 && (y < 40 * dpr || y > canvas.height - 40 * dpr));
        if (outside) {
          aim = null;
          const edge = limits(zoom);
          const to = {
            x: clamp(
              canvas.width / 2 - (winX[member] + winW / 2) * zoom,
              edge.x0,
              edge.x1
            ),
            y:
              zoom > 1
                ? clamp(
                    canvas.height / 2 - (winY[member] + winH / 2) * scaleY(),
                    edge.y0,
                    edge.y1
                  )
                : panY,
          };
          if (docked && !reducedMotion) travel = to;
          else {
            pan = to.x;
            panY = to.y;
          }
        }
      }
      run();
    },
    locate,
    nextGuest() {
      if (guest < 0 || held || authors) return;
      introduce(clock(performance.now()));
      run();
    },
    zoomStep(direction: 1 | -1) {
      // Around the chosen window if it is in view, else around the middle of the picture.
      const at = held && hovered >= 0 ? centre(hovered) : null;
      const inView =
        at &&
        at[0] > 0 &&
        at[0] < canvas.width &&
        at[1] > 0 &&
        at[1] < canvas.height;
      if (inView && at) step(direction, at[0], at[1]);
      else step(direction, canvas.width / 2, canvas.height * 0.52);
    },
    centreWindow(member: number, y: number, scale: number) {
      if (!page || member < 0 || member >= c.count) return;
      glide = 0;
      travel = null;
      moved = true;
      zoom = clamp(scale, zoomMin, zoomMax);
      pan =
        (canvas.width - insetRight) * 0.5 - (winX[member] + winW / 2) * zoom;
      panY = canvas.height * y - ground * scaleY();
      aim = null;
      keepInside();
      announce();
      run();
    },
    fitAll() {
      magnify(zoomMin, canvas.width / 2, shore());
    },
    relayout() {
      if (!layout()) return;
      announce();
      run();
      options.onResize?.();
    },
    setInset(right: number) {
      const next = Math.round(Math.max(0, right) * dpr);
      if (next === insetRight || pannable) return;
      // A city nobody has magnified steps aside as a whole; a magnified one only gains room to
      // be dragged into.
      const whole = zoom <= zoomMin * 1.001;
      insetRight = next;
      zoomMin = Math.min(1, (canvas.width - insetRight) / total);
      if (whole || zoom < zoomMin) magnify(zoomMin, 0, shore());
      else {
        keepInside();
        run();
      }
      announce();
    },
    setMonth(value: number, follow = false) {
      const next = clamp(value, 0, c.months);
      if (next === month) return;
      month = next;
      // Wider than the screen, the view walks along the shore with the building that is going
      // up, until the visitor takes it.
      if (follow && pannable && !moved && zoom === 1) {
        const tower = towers[Math.min(towers.length - 1, Math.floor(month))];
        const edge = limits(zoom);
        if (tower)
          pan = clamp(
            canvas.width * 0.74 - (tower.x + tower.cols * pitchX) * zoom,
            edge.x0,
            edge.x1
          );
      }
      run();
    },
    layout(): SkylineLayout {
      const centreX = new Float32Array(c.count);
      const centreY = new Float32Array(c.count);
      for (let i = 0; i < c.count; i++) {
        centreX[i] = winX[i] + winW / 2;
        centreY[i] = winY[i] + winH / 2;
      }
      return {
        width: canvas.width,
        height: canvas.height,
        dpr,
        ground,
        total,
        skyTop,
        winX: centreX,
        winY: centreY,
        roofY,
      };
    },
    view(): SkylineView {
      return { zoom, pan, panY, month, focus: hovered, level, since, held };
    },
    roofline(into: Float32Array) {
      into.fill(ground);
      for (const tower of towers) {
        const up = Math.ceil(standing(tower, built));
        if (up <= 0) continue;
        for (let column = 0; column < tower.cols; column++) {
          const fromEdge = Math.min(column, tower.cols - 1 - column);
          const floors = Math.min(
            up,
            tower.rows - Math.max(0, tower.steps - fromEdge) * tower.stepRows
          );
          const y = ground - floors * pitchY;
          const from = Math.max(0, Math.floor(tower.x + column * pitchX) - 1);
          const to = Math.min(into.length, from + pitchX + 2);
          for (let x = from; x < to; x++) if (y < into[x]) into[x] = y;
        }
      }
    },
    destroy() {
      tour?.dispose();
      seen.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", run);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
      canvas.removeEventListener("touchcancel", onTouchEnd);
      canvas.removeEventListener("gesturestart", onGesture);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      if (frame) cancelAnimationFrame(frame);
    },
  };
}
