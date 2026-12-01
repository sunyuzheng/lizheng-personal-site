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
 * Left alone, a light travels now and then between two members who talked recently, and a few
 * windows shimmer. On a narrow screen the skyline is wider than the screen and is dragged
 * sideways, like walking along the waterfront.
 *
 * Drawn on a 2D canvas: the finished skyline is kept as a picture and only what moves is drawn
 * each frame. It answers to the same handle as the aerial window (embed.ts), so the page's card,
 * search and "meet someone" work with either.
 */
import { otherOf, type Community } from "./data";
import type { CityWindow, CityWindowOptions } from "./embed";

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
const INTRO_SECONDS = 3.8;
/**
 * On a phone the city goes up quickly, the newest buildings first, where the view already is:
 * someone scrolling past sees a lit city within half a second, not an empty sky.
 */
const INTRO_SECONDS_NARROW = 1.9;
/** A building's width against its height, in windows (more is squatter). */
const ASPECT = 0.52;
/** How lit a window is at rest, by the member's activity level (data.ts: heat 0–9). */
const LIT = [0.03, 0.085, 0.2, 0.58, 0.74, 0.88, 1, 1, 1, 1];
const MINT = "126, 240, 176";
const INK = "244, 239, 228";
const NIGHT = "4, 23, 12";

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
  let panMin = 0;
  let panMax = 0;
  let family = "sans-serif";
  /** Each member's window: left and top in device pixels (before the pan), tower and floor. */
  const winX = new Float32Array(c.count);
  const winY = new Float32Array(c.count);
  const towerOf = new Uint8Array(c.count);
  const floorOf = new Uint16Array(c.count);

  function layout() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    width = rect.width;
    height = rect.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    family = getComputedStyle(canvas).fontFamily || family;
    pannable = width < 700;
    margin = Math.round((pannable ? 14 : Math.max(20, width * 0.022)) * dpr);

    // The water takes the bottom of the picture; the tallest building most of the rest.
    const water = Math.round(clamp(height * 0.19, 58, 110) * dpr);
    ground = canvas.height - water;
    // Above the tallest roof there is still a mast, or the crane, to fit under the top edge.
    const tallest = (ground - 36 * dpr) * 0.88;

    const roots = runs.reduce(
      (sum, run) => sum + Math.sqrt(Math.max(run.count, run.plot)),
      0
    );
    const room = canvas.width - 2 * margin;
    const build = (aspect: number) =>
      runs.map(run =>
        shape(run.month, run.first, run.count, aspect, run.plot)
      );
    const span = (list: Tower[], pitch: number) =>
      list.reduce((sum, tower) => sum + tower.cols * pitch, 0) +
      (list.length - 1) * Math.round(pitch * 1.6);
    const most = (list: Tower[]) =>
      list.reduce((floors, tower) => Math.max(floors, tower.rows), 1);
    // A floor is at least two device pixels, so a city with too many floors stands taller than
    // the room it was given, into the words above the picture. This is how tall it may be.
    const limit = tallest * 1.02;
    const fit = (pitch: number, dragged: boolean) => {
      let list: Tower[];
      if (dragged) {
        // Wider than the picture, the buildings keep their proportions, unless that makes them
        // too tall for it: then they are built wider.
        let aspect = ASPECT;
        list = build(aspect);
        for (let pass = 0; pass < 6 && most(list) * 2 > limit; pass++) {
          aspect *= Math.min(1.5, ((most(list) * 2) / limit) * 1.03);
          list = build(aspect);
        }
      } else {
        // The widest proportions that still fit across the picture.
        let low = ASPECT * 0.4;
        let high = ASPECT * 2.5;
        for (let pass = 0; pass < 18; pass++) {
          const mid = (low + high) / 2;
          if (span(build(mid), pitch) > room) high = mid;
          else low = mid;
        }
        list = build(low);
      }
      const floors = most(list);
      const tall = Math.max(
        2,
        Math.min(Math.round(pitch * 2.2), Math.floor(tallest / floors))
      );
      return { pitch, list, tall, reach: floors * tall };
    };
    // Windows sit on whole device pixels, so their rhythm is even. That leaves two widths of
    // window to choose from on a wide screen; of those that fit under the top of the picture,
    // the one whose tallest building comes nearest it makes the larger city.
    const ideal = room / (ASPECT * roots + (runs.length - 1) * 1.6);
    let choices = pannable
      ? [fit(Math.round(2.5 * dpr), true)]
      : [Math.max(2, Math.ceil(ideal)), Math.max(2, Math.floor(ideal))]
          .map(pitch => fit(pitch, false))
          .filter(choice => choice.reach <= limit);
    // A picture too small to hold every window across its width (a narrow window on an ordinary
    // screen) shows the city the way a phone does: wider than the picture, and dragged.
    if (!choices.length) {
      pannable = true;
      margin = Math.round(14 * dpr);
      choices = [fit(Math.round(2.5 * dpr), true)];
    }
    const best = choices.reduce((a, b) => (b.reach > a.reach ? b : a));
    towers = best.list;
    pitchX = best.pitch;
    pitchY = best.tall;
    gap = Math.round(pitchX * 1.6);
    winW = Math.max(1, Math.round(pitchX * 0.64));
    winH = Math.max(1, Math.round(pitchY * 0.66));
    total = span(towers, pitchX) + 2 * margin;
    let x = margin;
    towers.forEach((tower, index) => {
      tower.x = x;
      x += tower.cols * pitchX + gap;
      const side = Math.floor((pitchX - winW) / 2);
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
        }
      }
    });
    // Narrower than the picture, the skyline is centred; wider, it is dragged, and starts at
    // the end that is being built.
    panMax = total <= canvas.width ? Math.round((canvas.width - total) / 2) : 0;
    panMin = total <= canvas.width ? panMax : canvas.width - total;
    pan = clamp(pan, panMin, panMax);
    if (!settled) pan = panMin;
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
    return true;
  }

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
  for (let heat = 0; heat < 10; heat++)
    for (let variant = 0; variant < VARIANTS; variant++) {
      styles.push(lamp(heat, variant));
      byStyle.push([]);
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
    byStyle[Math.min(9, c.heat[i]) * VARIANTS + variant].push(i);
  }

  // ---------- The skyline as a picture ----------
  /** Floors of each building that stand, while the city is going up (all of them afterwards). */
  const standing = (tower: Tower, built: number) => {
    if (built >= 1) return tower.rows;
    const index = towers.indexOf(tower);
    // Across a wide screen the city is built from its first month to this one. On a phone the
    // view is at this month's end, so it is built from there back.
    const order = pannable ? towers.length - 1 - index : index;
    const start = (order / towers.length) * 0.72;
    return tower.rows * ease(clamp((built - start) / 0.28));
  };

  function paintBase(built: number) {
    const g = baseCtx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, base.width, base.height);
    const floors = towers.map(tower => standing(tower, built));

    // The glow a city puts into the air above it, which is what its buildings stand against.
    const tallest =
      towers.reduce((most, tower) => Math.max(most, tower.rows), 1) * pitchY;
    const haze = g.createLinearGradient(0, ground - tallest * 0.9, 0, ground);
    haze.addColorStop(0, "rgba(40, 122, 78, 0)");
    haze.addColorStop(
      1,
      `rgba(40, 122, 78, ${0.26 * Math.min(1, built * 1.4)})`
    );
    g.fillStyle = haze;
    g.fillRect(0, ground - tallest, base.width, tallest);

    // Buildings: darker than the lit air behind them, with a roof line that catches the light.
    const line = Math.max(1, Math.round(dpr * 0.75));
    towers.forEach((tower, index) => {
      const up = floors[index];
      if (up <= 0) return;
      const full = tower.cols * pitchX;
      const top = ground - up * pitchY;
      const face = g.createLinearGradient(0, top, 0, ground);
      face.addColorStop(0, index % 2 ? "rgb(7, 29, 17)" : "rgb(6, 25, 15)");
      face.addColorStop(1, "rgb(3, 17, 9)");
      for (let row = 0; row < Math.ceil(up); ) {
        // One rectangle per run of floors of the same width.
        const inside = inset(tower, row);
        let end = row;
        while (end < tower.rows && inset(tower, end) === inside) end++;
        const from = ground - Math.min(up, end) * pitchY;
        const to = ground - row * pitchY;
        const left = tower.x + inside * pitchX - 1;
        const wide = full - 2 * inside * pitchX + 2;
        g.fillStyle = face;
        g.fillRect(left, from, wide, to - from);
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
      g.fillStyle = "rgb(7, 29, 17)";
      g.fillRect(boxLeft, top - boxTall, box, boxTall);
      g.fillStyle = `rgba(${INK}, 0.16)`;
      g.fillRect(boxLeft, top - boxTall, box, line);
      if (tower.roof === 2) {
        const mast = Math.round(pitchY * (5 + 6 * hash(tower.month + 31)));
        g.fillStyle = `rgba(${INK}, 0.34)`;
        g.fillRect(
          boxLeft + Math.round(box / 2),
          top - boxTall - mast,
          line,
          mast
        );
      }
    });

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
    g.drawImage(lights, 0, 0);

    if (built >= 1) paintCrane(g);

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

    // The waterline, and the years along it.
    g.fillStyle = `rgba(${INK}, 0.2)`;
    g.fillRect(0, ground, base.width, Math.max(1, Math.round(dpr * 0.75)));
    g.font = `500 ${Math.round(11.5 * dpr)}px ${family}`;
    g.textBaseline = "top";
    towers.forEach((tower, index) => {
      const monthOfYear = (c.startMonth - 1 + tower.month) % 12;
      if (index && monthOfYear) return;
      if (floors[index] <= 0) return;
      const year =
        c.startYear + Math.floor((c.startMonth - 1 + tower.month) / 12);
      g.fillStyle = `rgba(${INK}, 0.32)`;
      g.fillRect(
        tower.x - 1,
        ground,
        Math.max(1, Math.round(dpr * 0.75)),
        7 * dpr
      );
      g.fillStyle = `rgba(${INK}, 0.5)`;
      g.fillText(String(year), tower.x + 5 * dpr, ground + 7 * dpr);
    });
    baseBuilt = built;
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
  const recent: number[] = [];
  for (let k = 0; k < c.pairCount; k++)
    if (c.pairLast[k] >= c.months - 2 && c.tie[k] >= 2) recent.push(k);
  interface Flight {
    from: number;
    to: number;
    start: number;
    duration: number;
  }
  const flights: Flight[] = [];
  let nextFlight = 0;
  let flightSeed = 1;

  const centre = (member: number): [number, number] => [
    winX[member] + winW / 2 + pan,
    winY[member] + winH / 2,
  ];
  /** The way from one window to another: up over the roofs and down again. */
  const arc = (from: number, to: number) => {
    const [x0, y0] = centre(from);
    const [x2, y2] = centre(to);
    const reach = Math.abs(x2 - x0);
    const lift = Math.min(ground * 0.5, 26 * dpr + reach * 0.3);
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

  // ---------- Highlight ----------
  let hovered = -1;
  let held = false;
  let dragged = false; // the skyline has been dragged once: no need to say that it can be
  let hintLevel = 0;
  let travel: number | null = null; // where the view is gliding to, to bring a member in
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
    if (member < 0) return;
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
    if (baseBuilt !== built) paintBase(built);
    g.drawImage(base, pan, 0);
    // The lights' glow in the air above the water.
    g.save();
    g.beginPath();
    g.rect(0, 0, canvas.width, ground);
    g.clip();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.85;
    g.imageSmoothingEnabled = true;
    g.drawImage(soft, pan, 0, base.width, base.height);
    g.restore();
    if (built < 1) return;
    const seconds = now / 1000;

    if (crane && !reducedMotion) {
      // The crane's warning light, slow as they are.
      const blink = Math.pow(0.5 + 0.5 * Math.sin(seconds * 2.2), 6);
      g.fillStyle = `rgba(255, 110, 84, ${0.25 + 0.75 * blink})`;
      g.beginPath();
      g.arc(crane.x + pan, crane.y, 1.7 * dpr, 0, 6.2832);
      g.fill();
      g.fillStyle = `rgba(255, 110, 84, ${0.16 * blink})`;
      g.beginPath();
      g.arc(crane.x + pan, crane.y, 6 * dpr, 0, 6.2832);
      g.fill();
    }

    g.globalCompositeOperation = "lighter";
    for (const light of shimmer) {
      const glow = 0.5 + 0.5 * Math.sin(seconds * light.rate + light.phase);
      g.fillStyle = `rgba(255, 236, 200, ${0.5 * glow})`;
      g.fillRect(winX[light.member] + pan, winY[light.member], winW, winH);
    }
    g.globalCompositeOperation = "source-over";

    // Messages on their way.
    if (!reducedMotion && recent.length && hovered < 0) {
      if (now >= nextFlight && flights.length < 3) {
        const pair =
          recent[Math.floor(hash(flightSeed++ * 3.7) * recent.length)];
        const swap = hash(flightSeed * 1.9) > 0.5;
        const from = swap ? c.pairB[pair] : c.pairA[pair];
        const to = swap ? c.pairA[pair] : c.pairB[pair];
        const reach = Math.abs(winX[to] - winX[from]);
        flights.push({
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
        g.strokeStyle = `rgba(${MINT}, ${0.5 * (1 - s / 12) * (t > 1 ? 1 - (t - 1) / 0.35 : 1)})`;
        g.lineWidth = Math.max(1, dpr * 1.2);
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke();
      }
      if (t < 1) {
        const [hx, hy] = along(path, eased);
        g.fillStyle = `rgba(${MINT}, 0.95)`;
        g.beginPath();
        g.arc(hx, hy, 1.6 * dpr, 0, 6.2832);
        g.fill();
      } else {
        // It arrives: the window answers.
        const flash = 1 - (t - 1) / 0.35;
        g.fillStyle = `rgba(${MINT}, ${flash})`;
        g.fillRect(
          winX[flight.to] + pan - dpr,
          winY[flight.to] - dpr,
          winW + 2 * dpr,
          winH + 2 * dpr
        );
      }
    }

    // One member and everyone they have been in touch with.
    if (level > 0.01 && hovered >= 0) {
      // The rest of the city steps back, so the people they know stand out. Someone who knows
      // nobody yet has nobody to stand out: the city stays as it is around them.
      g.fillStyle = `rgba(${NIGHT}, ${(around.length ? 0.5 : 0.12) * level})`;
      g.fillRect(0, 0, canvas.width, ground);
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
        const at = winX[other.member] + pan;
        if (at < 0) left++;
        else if (at > canvas.width) right++;
        else if (k >= shown && near.length < 14 && pannable) near.push(k);
        const lit = clamp(reached(k) * 3 - 2);
        if (lit <= 0) continue;
        g.fillStyle = `rgba(${MINT}, ${lit * level * (other.tie >= 3 ? 1 : other.tie === 2 ? 0.82 : 0.6)})`;
        g.fillRect(at - grow, winY[other.member] - grow, winW + 2 * grow, winH + 2 * grow);
      }
      // The way to the people they are closest to.
      g.lineWidth = Math.max(1, dpr * 0.9);
      if (reveal >= 1)
        for (const k of near) {
          const path = arc(hovered, around[k].member);
          g.strokeStyle = `rgba(${MINT}, ${0.2 * level})`;
          g.beginPath();
          g.moveTo(path.x0, path.y0);
          g.quadraticCurveTo(path.x1, path.y1, path.x2, path.y2);
          g.stroke();
        }
      for (let k = shown - 1; k >= 0; k--) {
        const t = reached(k);
        if (t <= 0) continue;
        const path = arc(hovered, around[k].member);
        // The first part of the curve, as far as it has grown.
        const ax = path.x0 + (path.x1 - path.x0) * t;
        const ay = path.y0 + (path.y1 - path.y0) * t;
        const bx = path.x1 + (path.x2 - path.x1) * t;
        const by = path.y1 + (path.y2 - path.y1) * t;
        g.strokeStyle = `rgba(${MINT}, ${level * (0.16 + 0.5 * (1 - k / shown))})`;
        g.beginPath();
        g.moveTo(path.x0, path.y0);
        g.quadraticCurveTo(ax, ay, ax + (bx - ax) * t, ay + (by - ay) * t);
        g.stroke();
      }
      const [x, y] = centre(hovered);
      const side = Math.max(winW, winH) * 1.1 + 2 * dpr;
      g.fillStyle = `rgba(255, 250, 235, ${level})`;
      g.fillRect(x - side / 2, y - side / 2, side, side);

      // Where the card sits under the picture, the picture marks the chosen window itself: a
      // ring that travels with the city, and one ripple when it is chosen.
      if (held && options.docked?.()) {
        const breath = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(seconds * 2.6);
        g.lineWidth = 1.5 * dpr;
        g.strokeStyle = `rgba(${MINT}, ${level * (0.7 + 0.3 * breath)})`;
        g.beginPath();
        g.arc(x, y, (8 + 1.2 * breath) * dpr, 0, 6.2832);
        g.stroke();
        const ripple = reducedMotion ? 1 : clamp((now - since) / 760);
        if (ripple < 1) {
          g.strokeStyle = `rgba(${MINT}, ${0.55 * (1 - ripple)})`;
          g.beginPath();
          g.arc(x, y, (8 + 30 * ease(ripple)) * dpr, 0, 6.2832);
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
  function overlay() {
    const g = ctx;
    if (edges && held && hovered >= 0 && pannable && level > 0.01) {
      const { x, y, left, right, ready } = edges;
      const away = x < 0 ? -1 : x > canvas.width ? 1 : 0;
      if (away) {
        const at = away < 0 ? 16 * dpr : canvas.width - 16 * dpr;
        g.fillStyle = `rgba(255, 250, 235, ${level})`;
        g.fillRect(at - 2 * dpr, y - 2 * dpr, 4 * dpr, 4 * dpr);
        g.lineWidth = 1.5 * dpr;
        g.strokeStyle = `rgba(${MINT}, ${level})`;
        g.beginPath();
        g.arc(at, y, 7 * dpr, 0, 6.2832);
        g.stroke();
      }
      if (ready && options.beyond) {
        const middle = ground + (canvas.height - ground) * 0.6;
        g.font = `600 ${12.5 * dpr}px ${family}`;
        g.textBaseline = "middle";
        g.fillStyle = `rgba(${MINT}, ${0.95 * level})`;
        if (left) {
          g.textAlign = "left";
          g.fillText(`‹ ${options.beyond(left)}`, 14 * dpr, middle);
        }
        if (right) {
          g.textAlign = "right";
          g.fillText(`${options.beyond(right)} ›`, canvas.width - 14 * dpr, middle);
        }
      }
    }
    // Wider than the picture and not yet dragged: say that it can be.
    const wanted =
      options.hint && pannable && settled && !dragged && hovered < 0 ? 1 : 0;
    hintLevel += (wanted - hintLevel) * (reducedMotion ? 1 : 0.08);
    if (options.hint && hintLevel > 0.02) {
      const middle = ground + (canvas.height - ground) * 0.6;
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
    const edge = 30 * dpr;
    g.save();
    g.globalCompositeOperation = "destination-out";
    if (pan < panMax - 1) {
      const fade = g.createLinearGradient(0, 0, edge, 0);
      fade.addColorStop(0, "rgba(0, 0, 0, 1)");
      fade.addColorStop(1, "rgba(0, 0, 0, 0)");
      g.fillStyle = fade;
      g.fillRect(0, 0, edge, canvas.height);
    }
    if (pan > panMin + 1) {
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
    const reach = (coarse ? 9 : 4) * dpr;
    const px = sx * dpr - pan;
    const py = sy * dpr;
    let best = -1;
    let bestDistance = reach * reach;
    for (const tower of towers) {
      if (px < tower.x - reach || px > tower.x + tower.cols * pitchX + reach)
        continue;
      const row = Math.floor((ground - py) / pitchY);
      for (let r = row - 1; r <= row + 1; r++) {
        if (r < 0 || r >= tower.rows) continue;
        const start = tower.floorStart[r];
        const end = Math.min(tower.count, tower.floorStart[r + 1]);
        const col = Math.floor((px - tower.x) / pitchX) - inset(tower, r);
        for (let k = col - 1; k <= col + 1; k++) {
          if (k < 0 || start + k >= end) continue;
          const member = tower.first + start + k;
          const dx = winX[member] + winW / 2 - px;
          const dy = winY[member] + winH / 2 - py;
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
    return x >= 0 && x <= canvas.width ? [x / dpr, y / dpr] : null;
  };

  // A press that moves sideways walks along the skyline (where it is wider than the screen);
  // one that does not is a pick. Vertical swipes scroll the page.
  let down: {
    id: number;
    x: number;
    y: number;
    lastX: number;
    lastTime: number;
    speed: number;
    dragging: boolean;
  } | null = null;
  let glide = 0; // device pixels per second, after a flick
  const onMove = (event: PointerEvent) => {
    const [x, y] = local(event);
    if (down && event.pointerId === down.id) {
      const dx = x - down.x;
      if (
        pannable &&
        !down.dragging &&
        Math.abs(dx) > 8 &&
        Math.abs(dx) > Math.abs(y - down.y)
      ) {
        down.dragging = true;
        dragged = true;
        travel = null;
        canvas.setPointerCapture(event.pointerId);
        options.onTurn?.();
      }
      if (down.dragging) {
        const step = (x - down.lastX) * dpr;
        pan = clamp(pan + step, panMin, panMax);
        const dt = Math.max(1, event.timeStamp - down.lastTime);
        down.speed = 0.8 * (step / dt) + 0.2 * down.speed;
        down.lastX = x;
        down.lastTime = event.timeStamp;
        run();
        return;
      }
    }
    if (event.pointerType !== "mouse") return;
    const member = memberAt(x, y);
    canvas.style.cursor =
      member >= 0 ? "pointer" : pannable ? "grab" : "default";
    if (held) return;
    setHovered(member);
    const at = locate(member);
    if (at) options.onHover(member, at[0], at[1]);
    else options.onHover(-1, x, y);
    run();
  };
  const onLeave = () => {
    if (held) return;
    setHovered(-1);
    options.onHover(-1, 0, 0);
  };
  const onDown = (event: PointerEvent) => {
    const [x, y] = local(event);
    glide = 0;
    down = {
      id: event.pointerId,
      x,
      y,
      lastX: x,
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
    if (Math.hypot(x - press.x, y - press.y) <= 6)
      options.onPick(memberAt(x, y));
  };
  const onCancel = () => {
    down = null;
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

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
    if (glide) {
      pan = clamp(pan + glide * dt, panMin, panMax);
      glide *= Math.exp(-dt * 3.2);
      if (Math.abs(glide) < 8 || pan === panMin || pan === panMax) glide = 0;
    }
    if (travel !== null) {
      pan += (travel - pan) * Math.min(1, dt * 6.5);
      if (Math.abs(travel - pan) < 1) {
        pan = travel;
        travel = null;
      }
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
      !glide &&
      !down &&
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
      reducedMotion &&
      !glide &&
      travel === null &&
      Math.abs(level - (hovered >= 0 ? 1 : 0)) < 0.01;
    if (!still) frame = requestAnimationFrame(loop);
  };
  const run = () => {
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
    if (reducedMotion || skip) {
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
    run();
    options.onResize?.();
  });
  resize.observe(canvas);
  layout();

  return {
    highlight(member: number, hold = false) {
      setHovered(member);
      held = hold && member >= 0;
      // Someone found by name may be out of view on a narrow screen: bring their building in.
      // Under a docked card the view glides there; a floating card is placed at once, so the
      // view jumps.
      if (member >= 0 && pannable && built >= 1) {
        const x = winX[member] + pan;
        const edge = (options.docked?.() ? 56 : 24) * dpr;
        if (x < edge || x > canvas.width - edge) {
          const to = clamp(canvas.width / 2 - winX[member], panMin, panMax);
          if (options.docked?.() && !reducedMotion) travel = to;
          else pan = to;
        }
      }
      run();
    },
    locate,
    destroy() {
      seen.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", run);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      if (frame) cancelAnimationFrame(frame);
    },
  };
}
