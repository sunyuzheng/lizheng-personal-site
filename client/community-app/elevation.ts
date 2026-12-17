import type { Community } from "./data";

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

/** A small deterministic hash, for variety that stays the same from day to day. */
export function hash(i: number) {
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

// One permanent address per member in a snapshot. The viewport only changes
// the pitch and the camera, never membership, chronology or row order.
export function addressBook(c: Pick<Community, "count" | "joined" | "months">) {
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

  return runs;
}
export function projectBuildings(
  runs: ReturnType<typeof addressBook>,
  total: number,
  margin: number,
  ground: number,
  tallest: number,
  buffers: {
    winX: Float32Array;
    winY: Float32Array;
    roofY: Float32Array;
    towerOf: Uint16Array;
    floorOf: Uint16Array;
  }
) {
  const { winX, winY, roofY, towerOf, floorOf } = buffers;
  const room = total - 2 * margin;
  const towers = runs.map(r =>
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
  const gap = Math.min(room * 0.00335, (room * 0.18) / towers.length);
  const columns = towers.reduce((n, tower) => n + tower.cols, 0);
  const pitchX = (room - (towers.length - 1) * gap) / Math.max(1, columns);
  const pitchY = tallest / highest;
  const winW = Math.max(0.55, pitchX * 0.65);
  const winH = Math.max(0.65, pitchY * 0.64);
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

  return { towers, pitchX, pitchY, winW, winH, gap };
}
