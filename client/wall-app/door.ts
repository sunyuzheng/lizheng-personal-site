/**
 * Words as windows onto the wall, shared by the page's opening (hero.ts) and the homepage's
 * chapter (embed.ts). Two canvases fill a box:
 *   below, rows of whole project pictures drifting sideways;
 *   above, the night, with the words cut out of it.
 * `set(progress)` pushes through the thickest stroke: at 0 the words stand in the night, at 1
 * the wall is all there is. Where the words go is the caller's business (`place`).
 */
import type { WallItem } from "@shared/project-wall";
import type { WordSet } from "./glyphs";

export interface DoorPicture {
  item: WallItem;
  /** Index in the wall's item list. */
  index: number;
}

/** One glyph on the canvas: its outline, where its origin is, and pixels per glyph unit. */
export interface DoorGlyph {
  path: Path2D;
  x: number;
  y: number;
  k: number;
}

export interface DoorLayout {
  glyphs: DoorGlyph[];
  /** Rows of pictures behind the words, and the gap between pictures. */
  rows: number;
  gap: number;
  /** The push-through starts from the thickest stroke nearest this point. */
  centre: [number, number];
}

export interface Pointed {
  item: WallItem;
  index: number;
  /** Viewport position of the pointer. */
  x: number;
  y: number;
}

export interface DoorOptions {
  /** The element both canvases fill; its size is the drawing's size. */
  box: HTMLElement;
  wall: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  pictures: DoorPicture[];
  pictureUrl(item: WallItem): string;
  place(width: number, height: number): DoorLayout;
  /** The colour around the words. */
  night?: [number, number, number];
  /** Called when the pointer rests on a picture of the open wall, and with null when it leaves. */
  onPoint?(pointed: Pointed | null): void;
  onOpen?(index: number): void;
}

interface Loaded extends DoorPicture {
  image: HTMLImageElement | null;
}
interface Placed {
  picture: Loaded;
  x: number;
  w: number;
}
interface Row {
  items: Placed[];
  length: number;
  /** Pixels a second; rows alternate direction. */
  speed: number;
  y: number;
}

export const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
const PAPER = [248, 241, 228];
/** The words before any picture has arrived: a quiet shape in the night. */
const WAITING = [24, 66, 42];
/** From here on the wall is open: pictures answer the pointer. */
const OPEN = 0.985;

/** How wide a line of text is, in glyph units, from the first glyph's ink to the last one's. */
export function lineWidth(set: WordSet, text: string) {
  const chars = [...text];
  let width = 0;
  for (const char of chars) width += set.glyphs[char]?.w ?? set.space;
  const first = set.glyphs[chars[0]];
  const last = set.glyphs[chars[chars.length - 1]];
  return width - (first?.l ?? 0) - (last ? last.w - last.r : 0);
}

/**
 * Sets a line with its ink starting at (x, top) and `size` pixels to the em. Returns the glyphs
 * and the pixel height of the line's ink.
 */
export function setLine(
  set: WordSet,
  text: string,
  x: number,
  top: number,
  size: number
) {
  const k = size / 1000;
  const chars = [...text];
  const glyphs: DoorGlyph[] = [];
  let pen = x - (set.glyphs[chars[0]]?.l ?? 0) * k;
  for (const char of chars) {
    const glyph = set.glyphs[char];
    if (glyph)
      glyphs.push({
        path: new Path2D(glyph.d),
        x: pen,
        y: top - set.top * k,
        k,
      });
    pen += (glyph?.w ?? set.space) * k;
  }
  return { glyphs, height: (set.bottom - set.top) * k };
}

export function mountDoor(options: DoorOptions) {
  const { box, wall, mask } = options;
  const wallCtx = wall.getContext("2d")!;
  const maskCtx = mask.getContext("2d")!;
  const night = options.night ?? [5, 26, 14];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let pictures: Loaded[] = options.pictures.map(picture => ({
    ...picture,
    image: null,
  }));

  let W = 0,
    H = 0,
    dpr = 1;
  let rows: Row[] = [],
    rowHeight = 0,
    gap = 10;
  let glyphs: DoorGlyph[] = [];
  let anchor = [0, 0],
    maxScale = 60;
  let progress = 0,
    active = true,
    stopped = false;
  let clock = 0,
    last = 0,
    pace = 1,
    paceTo = 1;
  const pointer = { x: -1e4, y: -1e4, on: false };
  let pointed: Placed | null = null;

  function fillRows() {
    for (const row of rows) {
      row.items = [];
      row.length = 0;
    }
    for (let round = 0; round < 8 && pictures.length; round++) {
      if (!rows.some(row => row.length < W * 1.6)) break;
      pictures.forEach((picture, k) => {
        const row = rows[(k + round) % rows.length];
        const w = picture.item.ar * rowHeight;
        row.items.push({ picture, x: row.length, w });
        row.length += w + gap;
      });
    }
  }

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = box.getBoundingClientRect();
    W = Math.round(size.width);
    H = Math.round(size.height);
    if (!W || !H) return;
    for (const canvas of [wall, mask]) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const placed = options.place(W, H);
    glyphs = placed.glyphs;
    gap = placed.gap;
    // The wall behind: rows that together fill the height exactly.
    rowHeight = (H - gap * (placed.rows - 1)) / placed.rows;
    rows = Array.from({ length: placed.rows }, (_, i) => ({
      items: [],
      length: 0,
      speed: (i % 2 ? 1 : -1) * (9 + ((i * 5) % 7)),
      y: i * (rowHeight + gap),
    }));
    fillRows();

    // Where to push through: the thickest part of a stroke, near the given centre.
    const q = 4;
    const small = document.createElement("canvas");
    small.width = Math.ceil(W / q);
    small.height = Math.ceil(H / q);
    const ctx = small.getContext("2d", { willReadFrequently: true })!;
    for (const glyph of glyphs) {
      ctx.setTransform(
        glyph.k / q,
        0,
        0,
        glyph.k / q,
        glyph.x / q,
        glyph.y / q
      );
      ctx.fill(glyph.path);
    }
    const w = small.width,
      h = small.height;
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const depth = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++)
      depth[i] = pixels[i * 4 + 3] > 128 ? 1e4 : 0;
    for (let y = 1; y < h; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (depth[i])
          depth[i] = Math.min(
            depth[i],
            depth[i - 1] + 1,
            depth[i - w] + 1,
            depth[i - w - 1] + 1.4,
            depth[i - w + 1] + 1.4
          );
      }
    for (let y = h - 2; y >= 0; y--)
      for (let x = w - 2; x > 0; x--) {
        const i = y * w + x;
        if (depth[i])
          depth[i] = Math.min(
            depth[i],
            depth[i + 1] + 1,
            depth[i + w] + 1,
            depth[i + w + 1] + 1.4,
            depth[i + w - 1] + 1.4
          );
      }
    const cx = placed.centre[0] / q,
      cy = placed.centre[1] / q;
    let best = 0,
      bestScore = -1e9;
    for (let i = 0; i < w * h; i++) {
      if (depth[i] <= 1) continue;
      const score =
        depth[i] - 0.012 * Math.hypot((i % w) - cx, Math.floor(i / w) - cy);
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    anchor = [(best % w) * q, Math.floor(best / w) * q];
    maxScale = (Math.hypot(W, H) / 2 / Math.max(3, depth[best] * q)) * 1.5;
  }

  function hit(x: number, y: number): Placed | null {
    for (const row of rows) {
      if (y < row.y || y > row.y + rowHeight || !row.length) continue;
      const offset =
        (((clock * row.speed) % row.length) + row.length) % row.length;
      for (const placed of row.items) {
        let left = placed.x - offset;
        if (left + placed.w < 0) left += row.length;
        if (x >= left && x <= left + placed.w) return placed;
      }
    }
    return null;
  }

  const rounded = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  };

  function drawWall(dt: number) {
    pace += (paceTo - pace) * Math.min(1, dt * 6);
    clock += dt * pace;
    const ctx = wallCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Inside the letters the gaps between pictures are paper-coloured, so each stroke stays whole;
    // they darken into the night as the page goes through. With no pictures yet, the words wait
    // as a quiet shape.
    const t = smooth(clamp(progress * 1.7));
    const base = pictures.length ? PAPER : WAITING;
    ctx.fillStyle = `rgb(${base.map((value, i) => Math.round(mix(value, night[i], t))).join(",")})`;
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingQuality = "high";
    const open = progress > OPEN && pointer.on && fine && !!options.onPoint;
    let found: { placed: Placed; x: number; y: number } | null = null;
    for (const row of rows) {
      if (!row.length) continue;
      const offset =
        (((clock * row.speed) % row.length) + row.length) % row.length;
      for (const placed of row.items) {
        let x = placed.x - offset;
        if (x + placed.w < 0) x += row.length;
        if (x > W) continue;
        const picture = placed.picture;
        if (!picture.image) {
          const image = new Image();
          image.decoding = "async";
          image.src = options.pictureUrl(picture.item);
          picture.image = image;
        }
        if (
          open &&
          pointer.y >= row.y &&
          pointer.y <= row.y + rowHeight &&
          pointer.x >= x &&
          pointer.x <= x + placed.w
        )
          found = { placed, x, y: row.y };
        ctx.save();
        rounded(ctx, x, row.y, placed.w, rowHeight, 6);
        ctx.clip();
        const image = picture.image;
        if (image.complete && image.naturalWidth)
          ctx.drawImage(image, x, row.y, placed.w, rowHeight);
        else {
          ctx.fillStyle = picture.item.col;
          ctx.fillRect(x, row.y, placed.w, rowHeight);
        }
        ctx.restore();
      }
    }
    if (found) {
      ctx.strokeStyle = "#8fd4a4";
      ctx.lineWidth = 3;
      rounded(
        ctx,
        found.x + 1.5,
        found.y + 1.5,
        found.placed.w - 3,
        rowHeight - 3,
        5
      );
      ctx.stroke();
    }
    point(found ? found.placed : null);
  }

  function drawMask() {
    const ctx = maskCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, mask.width, mask.height);
    const alpha = 1 - smooth(clamp((progress - 0.7) / 0.3));
    if (alpha <= 0.001) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgb(${night.join(",")})`;
    ctx.fillRect(0, 0, mask.width, mask.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-out";
    const scale = Math.pow(maxScale, Math.pow(progress, 1.35));
    const t = smooth(clamp(progress * 1.4));
    const sx = mix(anchor[0], W / 2, t),
      sy = mix(anchor[1], H / 2, t);
    for (const glyph of glyphs) {
      const k = glyph.k * scale * dpr;
      ctx.setTransform(
        k,
        0,
        0,
        k,
        dpr * (sx + (glyph.x - anchor[0]) * scale),
        dpr * (sy + (glyph.y - anchor[1]) * scale)
      );
      ctx.fill(glyph.path);
    }
  }

  function point(placed: Placed | null) {
    if (!placed) {
      if (pointed) {
        pointed = null;
        paceTo = 1;
        wall.style.cursor = "";
        options.onPoint?.(null);
      }
      return;
    }
    pointed = placed;
    paceTo = 0.12; // the wall slows under the pointer, so a picture can be read and clicked
    wall.style.cursor = "zoom-in";
    const at = wall.getBoundingClientRect();
    options.onPoint?.({
      item: placed.picture.item,
      index: placed.picture.index,
      x: pointer.x + at.left,
      y: pointer.y + at.top,
    });
  }

  function frame(now: number) {
    if (stopped) return;
    requestAnimationFrame(frame);
    // A recording can drive the clock by hand (window.__wallClock, in milliseconds).
    const manual = (window as { __wallClock?: number }).__wallClock;
    if (typeof manual === "number") now = manual;
    const dt = last ? Math.min(0.1, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    if (!active || !W) return;
    drawWall(reduced ? 0 : dt);
    drawMask();
  }

  const onMove = (event: PointerEvent) => {
    const at = wall.getBoundingClientRect();
    pointer.x = event.clientX - at.left;
    pointer.y = event.clientY - at.top;
    pointer.on = event.pointerType !== "touch";
  };
  const onLeave = () => {
    pointer.on = false;
  };
  const onClick = (event: MouseEvent) => {
    if (progress <= OPEN || !options.onOpen) return;
    const at = wall.getBoundingClientRect();
    const placed = hit(event.clientX - at.left, event.clientY - at.top);
    if (placed) options.onOpen(placed.picture.index);
  };
  wall.addEventListener("pointermove", onMove);
  wall.addEventListener("pointerleave", onLeave);
  wall.addEventListener("click", onClick);

  layout();
  requestAnimationFrame(frame);
  return {
    layout,
    /** How far through the words (0 to 1), and whether the box is on screen at all. */
    set(next: number, onScreen: boolean) {
      progress = next;
      active = onScreen;
      if (progress <= OPEN || !onScreen) point(null);
    },
    /** The pictures can arrive after the words are up. */
    setPictures(next: DoorPicture[]) {
      pictures = next.map(picture => ({ ...picture, image: null }));
      fillRows();
    },
    destroy() {
      stopped = true;
      wall.removeEventListener("pointermove", onMove);
      wall.removeEventListener("pointerleave", onLeave);
      wall.removeEventListener("click", onClick);
    },
  };
}
