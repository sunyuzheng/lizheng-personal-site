/**
 * The homepage's picture of Superlinear Academy as a city at night, seen from across the water
 * (docs/community-graph.md). Every month since the community opened is a building, and every
 * member a window in the building of the month they joined, so the skyline is the community's
 * growth: a month when many people arrived stands tall. A window is bright when its member has
 * posted or commented (brighter the more they have), softly lit when they were here in the last
 * month, dim when in the last half year, and dark otherwise. The building on the right is this
 * month's: its top floor is unfinished, and a crane stands on it.
 *
 * Pointing at a window lights the windows of everyone that member has been in touch with and
 * draws the way to the closest of them; the page around the canvas shows the member's card.
 * Left alone, a light travels now and then between two members who talked recently, a few
 * windows shimmer, and the city introduces its people one at a time (a window rung, the way to
 * that member's closest few people; the page names them beside it). On a narrow screen the skyline is wider than the screen and is dragged
 * sideways, like walking along the waterfront.
 *
 * Drawn on a 2D canvas: the finished skyline is kept as a picture and only what moves is drawn
 * each frame. It answers to the same handle as the aerial window (embed.ts), so the page's card,
 * search and "meet someone" work with either.
 */
import { busyPairs, TINT, FOCUS } from "./relationships";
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
/**
 * (3.8 seconds until 2026-12-02. Someone gives this picture about five seconds, and the first
 * member is introduced only once the city stands.)
 */
const INTRO_SECONDS = 3.2;
/**
 * On a phone the city goes up quickly, the newest buildings first, where the view already is:
 * someone scrolling past sees a lit city within half a second, not an empty sky.
 */
const INTRO_SECONDS_NARROW = 1.9;
/** From this magnification on, the buildings in view are painted again at their size. */
const SHARP = 1.3;
/** How lit a window is at rest, by the member's activity level (data.ts: heat 0–9). */
const LIT = [0.067, 0.145, 0.28, 0.65, 0.78, 0.92, 1, 1, 1, 1];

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
    // Narrower than the picture, the skyline is centred; wider, it is dragged, and starts at
    // the end that is being built.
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
      zoom = page && !pannable ? zoomMin : 1;
      pan = panMin;
      panY = 0;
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
  // Four lamps for each level of activity, so no two floors look printed: among the bright
  // windows three warm ones and a cool one; among the faint ones, fainter and less faint.
  const VARIANTS = 4;
  const lamp = (heat: number, variant: number) => {
    const lit = LIT[Math.min(9, heat)];
    if (heat < 3) {
      const warm = "255, 206, 138";
      return `rgba(${warm}, ${(lit * [0.5, 0.85, 1.2, 1.7][variant]).toFixed(3)})`;
    }
    const colour = [
      "255, 190, 104",
      "255, 210, 138",
      "255, 234, 200",
      "220, 234, 255",
    ][variant];
    return `rgba(${colour}, ${heat >= 6 ? 1 : lit})`;
  };
  const styles: string[] = [];
  const byStyle: number[][] = [];
  const styleOf = new Uint8Array(c.count);
  const buckets: number[][] = []; // the windows in view, by lamp, while magnified
  for (let heat = 0; heat < 10; heat++)
    for (let variant = 0; variant < VARIANTS; variant++) {
      styles.push(lamp(heat, variant));
      byStyle.push([]);
      buckets.push([]);
    }
  for (let i = 0; i < c.count; i++) {
    const pick = hash(i + 0.5);
    // One bright window in sixteen is a cool lamp; the rest share the three warm ones.
    const variant =
      c.heat[i] >= 3
        ? pick > 0.9375
          ? 3
          : Math.floor((pick / 0.9375) * 3)
        : Math.floor(pick * VARIANTS);
    styleOf[i] = Math.min(9, c.heat[i]) * VARIANTS + variant;
    byStyle[styleOf[i]].push(i);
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
    const start = (order / towers.length) * 0.72;
    return tower.rows * ease(clamp((built - start) / 0.28));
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
  // Cache the two batches as geometry, independent of the window layer.
  let paths: Path2D[] = [];
  function buildRecent() {
    paths = [new Path2D(), new Path2D()];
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
      const path = paths[c.tie[k] - 2];
      path.moveTo(x1, y1);
      path.quadraticCurveTo((x1 + x2) / 2, cy, x2, y2);
    }
  }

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

    if (whole) {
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
      l.fillStyle = styles[style];
      for (const member of members)
        if (floorOf[member] < floors[towerOf[member]])
          l.fillRect(winX[member], winY[member], winW, winH);
    }
    g.globalAlpha = page ? 0.86 : 1;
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
      g.fillStyle = styles[style];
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
    for (let i = 0; i < c.count; i++) if (c.heat[i] >= 3) lit.push(i);
    for (let k = 0; k < Math.min(90, lit.length); k++)
      shimmer.push({
        member: lit[Math.floor(hash(k * 7.3 + 1) * lit.length)],
        rate: 0.5 + hash(k + 11) * 1.4,
        phase: hash(k + 23) * 6.28,
      });
  }

  // Lights travel between members who were in touch in the last two months.
  const recent = page ? [] : busyPairs(c);
  interface Flight {
    colour: string;
    from: number;
    to: number;
    start: number;
    duration: number;
  }
  const flights: Flight[] = [];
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
    const lift = Math.min(canvas.height * 0.4, 26 * dpr + reach * 0.3);
    const x1 = (x0 + x2) / 2 + (reach < 40 * dpr ? 30 * dpr : 0);
    const y1 = Math.max(10 * dpr, Math.min(y0, y2) - lift);
    return { x0, y0, x1, y1, x2, y2 };
  };
  const along = (a: ReturnType<typeof arc>, t: number): [number, number] => {
    const u = 1 - t;
    return [
      u * u * a.x0 + 2 * u * t * a.x1 + t * t * a.x2,
      u * u * a.y0 + 2 * u * t * a.y1 + t * t * a.y2,
    ];
  };

  // ---------- The city introduces its people ----------
  // People gave the picture a few seconds and did not know it could be clicked (Yuzheng,
  // 2026-12-02). So, left alone, the city does what a visitor would: it rings one window, draws
  // the way to that member's closest few people, and the page puts their name beside it
  // (onGuest); a little later, someone else. One window named says what the caption says in
  // words: every window is somebody, and opens. The name does not run from a pointer coming
  // for it: pointing at other windows on the way leaves it where it is (set back, its lines
  // put away), and close to it nobody else answers. Moving the picture takes it away, and once
  // the visitor has opened anyone the city stops introducing people for good.
  const GUEST_HOLD = 4600; // milliseconds one member is introduced for
  const GUEST_REST = 2600; // and the city is left to itself between two
  const GUEST_LINES = 9;
  let authors: readonly number[] | null = null;
  let touring = Boolean(options.onGuest) && !page;
  let guest = -1; // the member being introduced
  let guestDrawn = -1; // the last one, while their lines fade
  let guestSince = 0;
  let guestLevel = 0; // 0–1, how far the introduction has faded in
  let guestHeld = false; // the pointer is on the name: it stays
  let guestAround: { member: number; tie: number }[] = [];
  let guestCount = 0;
  let guestSeed = Math.floor(Math.random() * 9973);
  let lastGuestX = -1;
  let nextGuest = Infinity;
  let lastMove = -Infinity; // when the mouse last really moved over the picture
  let pool: number[] | null = null;
  /**
   * Who can be introduced: members with a name and a page of their own, whose window is lit
   * because they have posted or commented, who are in touch with a few people (enough for
   * lines, few enough to follow), and who are not the team.
   */
  const guests = () => {
    if (pool) return pool;
    pool = [];
    for (let i = 0; i < c.count; i++)
      if (
        c.names[i] &&
        c.linked[i] &&
        c.heat[i] >= 3 &&
        c.posts[i] + c.comments[i] > 0 &&
        c.degree[i] >= 5 &&
        c.degree[i] <= 90 &&
        !c.staff.has(i) &&
        c.adjacency
          .subarray(c.offsets[i], c.offsets[i + 1])
          .some(pair => !c.staff.has(otherOf(c, pair, i)))
      )
        pool.push(i);
    if (!pool.length) touring = false;
    return pool;
  };
  const pickGuest = () => {
    const all = guests();
    if (!all.length) return -1;
    // Where the name fits beside the window: clear of the sides, with room above (on a phone,
    // below the buttons at the top of the picture), and on a building, not on the water.
    const narrow = Boolean(options.docked?.());
    const side = canvas.width * (narrow ? 0.2 : 0.1);
    const top = (narrow ? 104 : 76) * dpr;
    const floor = shore() - 12 * dpr;
    let best = -1;
    let bestScore = -Infinity;
    for (let tries = 0; tries < 80; tries++) {
      const member =
        all[Math.floor(hash(guestSeed++ * 2.3 + 0.7) * all.length)];
      const [x, y] = centre(member);
      if (x < side || x > canvas.width - side || y < top || y > floor) continue;
      // The first is someone with many lines, where the eye already is; after that, each one
      // somewhere else along the skyline.
      const score =
        guestCount === 0
          ? Math.min(c.degree[member], 40) / 40 -
            3 * Math.abs(x / canvas.width - (narrow ? 0.5 : 0.6))
          : Math.min(Math.abs(x - lastGuestX) / canvas.width, 0.4) +
            0.1 * hash(member * 1.3);
      if (score > bestScore) {
        bestScore = score;
        best = member;
      }
    }
    return best;
  };
  const introduce = (now: number) => {
    const member = pickGuest();
    if (member < 0) {
      nextGuest = now + GUEST_REST;
      return;
    }
    const near: { member: number; weight: number; tie: number }[] = [];
    for (let k = c.offsets[member]; k < c.offsets[member + 1]; k++) {
      const pair = c.adjacency[k];
      if (c.staff.has(otherOf(c, pair, member))) continue;
      near.push({
        tie: c.tie[pair],
        member: otherOf(c, pair, member),
        weight: c.likes[pair] + 3 * c.pairComments[pair],
      });
    }
    near.sort((p, q) => q.weight - p.weight);
    guestAround = near.slice(0, GUEST_LINES);
    guest = member;
    guestDrawn = member;
    guestSince = now;
    guestHeld = false;
    guestCount++;
    const [x, y] = centre(member);
    lastGuestX = x;
    options.onGuest?.(member, x / dpr, y / dpr);
  };
  /**
   * Whether a point (CSS pixels on the canvas) is beside the introduced member's window or
   * under their name, which stands just above it: there the pointer or finger means them.
   */
  const nearGuest = (sx: number, sy: number) => {
    if (guest < 0) return false;
    const [gx, gy] = centre(guest);
    const dx = sx * dpr - gx;
    const dy = sy * dpr - gy;
    return Math.abs(dx) < 96 * dpr && dy > -62 * dpr && dy < 22 * dpr;
  };
  /** The introduction is over; the next may begin after `rest` milliseconds. */
  const dismissGuest = (now: number, rest: number, quick = false) => {
    nextGuest = now + rest;
    if (guest < 0) return;
    guest = -1;
    options.onGuest?.(-1, 0, 0, quick);
  };
  /** The visitor has opened someone themselves: they know. */
  const endTour = () => {
    touring = false;
    if (guest < 0) return;
    guest = -1;
    options.onGuest?.(-1, 0, 0, true);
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
  let around: { member: number; weight: number; tie: number }[] = [];
  let since = 0; // when the highlight last changed: its lines draw themselves from then
  const setHovered = (member: number) => {
    if (member === hovered) return;
    hovered = member;
    since = clock(performance.now());
    around = [];
    // In the wall, highlighted windows always mean authors of matching
    // projects. A person's neighbours belong to the connections view.
    if (member < 0 || authors) return;
    for (let k = c.offsets[member]; k < c.offsets[member + 1]; k++) {
      const pair = c.adjacency[k];
      around.push({
        member: otherOf(c, pair, member),
        weight: c.likes[pair] + 3 * c.pairComments[pair],
        tie: c.tie[pair],
      });
    }
    around.sort((p, q) => q.weight - p.weight);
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
    if (!page && !authors && built >= 1) {
      g.save();
      g.translate(pan, panY);
      g.scale(zoom, scaleY());
      paths.forEach((path, i) => {
        g.lineWidth = dpr * (i ? 0.8 : 0.5);
        g.strokeStyle = "rgba(" + TINT[i + 2] + "," + (i ? 0.35 : 0.21) + ")";
        g.stroke(path);
      });
      g.restore();
    }
    g.drawImage(base, pan, panY, base.width * zoom, base.height * scaleY());
    if (zoom >= SHARP && built >= 1) paintMagnified(g);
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

    // In the project view, dim every facade equally and put a warm point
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
      g.shadowColor = "#ffb74e";
      g.shadowBlur = (authors.length > 1000 ? 2.6 : width < 480 ? 4 : 6) * dpr;
      g.fillStyle = "#ffdd86";
      g.fill();
      if (authors.length <= 6) {
        g.lineWidth = 1.2 * dpr;
        g.strokeStyle = "#ffe1a2";
        for (const i of authors) {
          const [x, y] = centre(i);
          g.beginPath();
          g.arc(x, y, dpr * 7.5, 0, Math.PI * 2);
          g.stroke();
        }
      }
      g.restore();
    }

    // Messages on their way.
    if (!page && !authors && !reducedMotion && recent.length && hovered < 0) {
      if (now >= nextFlight && guest < 0 && flights.length < 3) {
        const pair =
          recent[Math.floor(hash(flightSeed++ * 3.7) * recent.length)];
        const swap = hash(flightSeed * 1.9) > 0.5;
        const from = swap ? c.pairB[pair] : c.pairA[pair];
        const to = swap ? c.pairA[pair] : c.pairB[pair];
        const reach = Math.abs(winX[to] - winX[from]);
        flights.push({
          colour: TINT[c.tie[pair]],
          from,
          to,
          start: now,
          duration: 1300 + Math.min(1500, reach / dpr),
        });
        nextFlight = now + 700 + hash(flightSeed * 5.1) * 900;
      }
    } else flights.length = 0;
    for (let k = flights.length - 1; k >= 0; k--) {
      const flight = flights[k];
      const t = (now - flight.start) / flight.duration;
      if (t >= 1.35) {
        flights.splice(k, 1);
        continue;
      }
      const path = arc(flight.from, flight.to);
      const head = clamp(t);
      const eased = head * head * (3 - 2 * head);
      // A fading tail behind the light.
      g.lineCap = "round";
      for (let s = 0; s < 12; s++) {
        const a = Math.max(0, eased - (s + 1) * 0.022);
        const b = Math.max(0, eased - s * 0.022);
        if (b <= 0) break;
        const [ax, ay] = along(path, a);
        const [bx, by] = along(path, b);
        g.strokeStyle = `rgba(${flight.colour}, ${0.5 * (1 - s / 12) * (t > 1 ? 1 - (t - 1) / 0.35 : 1)})`;
        g.lineWidth = Math.max(1, dpr * 1.2);
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke();
      }
      if (t < 1) {
        const [hx, hy] = along(path, eased);
        g.fillStyle = `rgba(${flight.colour}, 0.95)`;
        g.beginPath();
        g.arc(hx, hy, 1.6 * dpr, 0, 6.2832);
        g.fill();
      } else {
        // It arrives: the window answers.
        const flash = 1 - (t - 1) / 0.35;
        g.fillStyle = `rgba(${flight.colour}, ${flash})`;
        g.fillRect(
          winX[flight.to] * zoom + pan - dpr,
          winY[flight.to] * scaleY() + panY - dpr,
          winW * zoom + 2 * dpr,
          winH * scaleY() + 2 * dpr
        );
      }
    }

    // The city introducing someone: their window rung, and the way to their closest few people.
    if (guestLevel > 0.01 && guestDrawn >= 0) {
      const grown = reducedMotion ? 1 : clamp((now - guestSince) / 1150);
      // While the visitor points at someone else, only the ring is left (under the shade that
      // is drawn for the one they point at): their lines are the ones to read.
      const alone = 1 - level;
      // The city steps back a little, far less than for someone the visitor points at.
      g.fillStyle = `rgba(${NIGHT}, ${0.22 * guestLevel * alone})`;
      g.fillRect(0, 0, canvas.width, waterline);
      const lines = guestAround.length;
      const grow = Math.max(1, Math.round(dpr * 0.5));
      g.lineWidth = Math.max(1, dpr * 0.9);
      g.lineCap = "round";
      for (let k = lines - 1; k >= 0; k--) {
        const t = ease(clamp(grown * 1.5 - (k / lines) * 0.5));
        if (t <= 0) continue;
        const path = arc(guestDrawn, guestAround[k].member);
        const ax = path.x0 + (path.x1 - path.x0) * t;
        const ay = path.y0 + (path.y1 - path.y0) * t;
        const bx = path.x1 + (path.x2 - path.x1) * t;
        const by = path.y1 + (path.y2 - path.y1) * t;
        g.strokeStyle = `rgba(${TINT[guestAround[k].tie]}, ${guestLevel * alone * (0.2 + 0.42 * (1 - k / lines))})`;
        g.beginPath();
        g.moveTo(path.x0, path.y0);
        g.quadraticCurveTo(ax, ay, ax + (bx - ax) * t, ay + (by - ay) * t);
        g.stroke();
        // The window at the end lights as its line arrives.
        const lit = clamp(t * 6 - 5);
        if (lit > 0) {
          g.fillStyle = `rgba(${TINT[guestAround[k].tie]}, ${lit * guestLevel * alone})`;
          g.fillRect(
            winX[guestAround[k].member] * zoom + pan - grow,
            winY[guestAround[k].member] * scaleY() + panY - grow,
            winW * zoom + 2 * grow,
            winH * scaleY() + 2 * grow
          );
        }
      }
      const [x, y] = centre(guestDrawn);
      const side = Math.max(winW, winH) * zoom * 1.1 + 2 * dpr;
      g.fillStyle = `rgba(255, 250, 235, ${guestLevel})`;
      g.fillRect(x - side / 2, y - side / 2, side, side);
      const ring = Math.max(
        (page && !around.length ? 12 : 8) * dpr,
        side * 0.72 + 3 * dpr
      );
      const breath = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(seconds * 2.6);
      g.lineWidth = 1.5 * dpr;
      g.strokeStyle = `rgba(${FOCUS}, ${guestLevel * (0.72 + 0.28 * breath)})`;
      g.beginPath();
      g.arc(x, y, ring + 1.2 * breath * dpr, 0, 6.2832);
      g.stroke();
      // One ripple as they are introduced, as when a visitor chooses someone.
      const ripple = reducedMotion ? 1 : clamp((now - guestSince) / 900);
      if (ripple < 1) {
        g.strokeStyle = `rgba(${FOCUS}, ${0.55 * (1 - ripple) * guestLevel})`;
        g.beginPath();
        g.arc(x, y, ring + 34 * ease(ripple) * dpr, 0, 6.2832);
        g.stroke();
      }
    }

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
      const shown = Math.min(around.length, 42);
      const reached = (k: number) =>
        k < shown ? ease(clamp(reveal * 1.6 - (k / shown) * 0.6)) : reveal;
      const grow = Math.max(1, Math.round(dpr * 0.5));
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
        else if (k >= shown && near.length < 14 && pannable) near.push(k);
        const lit = clamp(reached(k) * 3 - 2);
        if (lit <= 0) continue;
        g.fillStyle = `rgba(${TINT[other.tie]}, ${lit * level * (other.tie >= 3 ? 1 : other.tie === 2 ? 0.82 : 0.6)})`;
        g.fillRect(
          at - grow,
          winY[other.member] * scaleY() + panY - grow,
          winW * zoom + 2 * grow,
          winH * scaleY() + 2 * grow
        );
      }
      // The way to the people they are closest to.
      g.lineWidth = Math.max(1, dpr * 0.9);
      // (As a page, the lines are drawn over this picture by arcs.ts: all of them, not the first few.)
      if (reveal >= 1 && !page)
        for (const k of near) {
          const path = arc(hovered, around[k].member);
          g.strokeStyle = `rgba(${TINT[around[k].tie]}, ${0.2 * level})`;
          g.beginPath();
          g.moveTo(path.x0, path.y0);
          g.quadraticCurveTo(path.x1, path.y1, path.x2, path.y2);
          g.stroke();
        }
      for (let k = shown - 1; k >= 0 && !page; k--) {
        const t = reached(k);
        if (t <= 0) continue;
        const path = arc(hovered, around[k].member);
        // The first part of the curve, as far as it has grown.
        const ax = path.x0 + (path.x1 - path.x0) * t;
        const ay = path.y0 + (path.y1 - path.y0) * t;
        const bx = path.x1 + (path.x2 - path.x1) * t;
        const by = path.y1 + (path.y2 - path.y1) * t;
        g.strokeStyle = `rgba(${TINT[around[k].tie]}, ${level * (0.16 + 0.5 * (1 - k / shown))})`;
        g.beginPath();
        g.moveTo(path.x0, path.y0);
        g.quadraticCurveTo(ax, ay, ax + (bx - ax) * t, ay + (by - ay) * t);
        g.stroke();
      }
      const [x, y] = centre(hovered);
      const side = Math.max(winW, winH) * zoom * 1.1 + 2 * dpr;
      g.fillStyle = `rgba(255, 250, 235, ${level})`;
      g.fillRect(x - side / 2, y - side / 2, side, side);
      // The ring clears the window, however large the window is.
      const ring = Math.max(
        (page && !around.length ? 12 : 8) * dpr,
        side * 0.72 + 3 * dpr
      );

      // Where the card sits under the picture, the picture marks the chosen window itself: a
      // ring that travels with the city, and one ripple when it is chosen.
      if (held && options.docked?.()) {
        const breath = reducedMotion
          ? 0.5
          : 0.5 + 0.5 * Math.sin(seconds * 2.6);
        g.lineWidth = 1.5 * dpr;
        if (page && !around.length) {
          g.save();
          g.shadowColor = "#ffce6d";
          g.shadowBlur = 18 * dpr;
          g.fillStyle = "#ffde8d66";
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
    const beside = !held && nearGuest(x, y);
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
    lastTap = { x, y, time: event.timeStamp };
    options.onPick(nearGuest(x, y) ? guest : memberAt(x, y));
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
    if (introStart > 0 && built < 1) {
      built = clamp(
        (now - introStart) /
          1000 /
          (pannable ? INTRO_SECONDS_NARROW : INTRO_SECONDS),
        0.0001,
        1
      );
      if (built >= 1) settled = true;
    }
    // The city introduces someone while nobody is touching it.
    if (touring && built >= 1) {
      if (nextGuest === Infinity) nextGuest = now + 160;
      // The picture being dragged or magnified takes the name off its window. A finger that
      // only scrolls the page past does not; but nobody is introduced under a finger.
      const moving = Boolean(
        down?.dragging || pinch || aim || glide || travel !== null
      );
      if (guest >= 0) {
        if (moving) dismissGuest(now, 5000, true);
        else if (
          now - guestSince > GUEST_HOLD &&
          !guestHeld &&
          !reducedMotion &&
          // (Not from under a pointer that may be on its way to it.)
          now - lastMove > 900
        )
          dismissGuest(now, GUEST_REST);
      } else if (
        now >= nextGuest &&
        !moving &&
        !down &&
        !fingers &&
        hovered < 0 &&
        now - lastMove > 1200
      )
        introduce(now);
    }
    guestLevel +=
      ((guest >= 0 ? 1 : 0) - guestLevel) *
      Math.min(1, dt * (guest >= 0 ? 5 : 8));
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
      !(guest >= 0 ? now - guestSince < 1400 : guestLevel > 0.01) &&
      !glide &&
      !down &&
      !pinch &&
      !aim &&
      travel === null;
    skip = idle && !skip;
    if (!skip) {
      draw(now);
      fadeEdges();
      overlay();
    }
    // Once it stands, with nothing moving, there is nothing to draw again.
    const still =
      built >= 1 &&
      (reducedMotion || (page && !!authors && idle)) &&
      !glide &&
      !aim &&
      travel === null &&
      Math.abs(level - (hovered >= 0 ? 1 : 0)) < 0.01 &&
      Math.abs(guestLevel - (guest >= 0 ? 1 : 0)) < 0.01 &&
      // (The one introduction there is with reduced motion has been made.)
      !(touring && guestCount === 0);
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
    // On a phone the first frame already has the nearest buildings part of the way up.
    introStart =
      clock(performance.now()) -
      (pannable ? 0.14 * INTRO_SECONDS_NARROW * 1000 : 0);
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
      authors = next;
      if (next) {
        // A visitor picked a view: stop the automatic introduction and let
        // the visitor choose the first project, even mid entrance animation.
        endTour();
        built = 1;
        settled = true;
        introStart = 0;
        flights.length = 0;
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
    highlight(member: number, hold = false) {
      setHovered(member);
      held = hold && member >= 0;
      // Someone opened: the visitor knows. Someone found by name, not yet opened: the
      // introduction makes way for them.
      if (held) endTour();
      else if (member >= 0) dismissGuest(clock(performance.now()), 6000, true);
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
    holdGuest(hold: boolean) {
      guestHeld = hold && guest >= 0;
      // Let go of, the name stays a moment longer.
      if (!hold && guest >= 0)
        guestSince = Math.max(
          guestSince,
          clock(performance.now()) - GUEST_HOLD + 1200
        );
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
