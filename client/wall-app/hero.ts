/**
 * The opening. Two layers fill the screen:
 *   below, rows of whole project pictures drifting sideways;
 *   above, the night, with 做点真东西 cut out of it, so the words are windows onto the wall.
 * Scrolling pushes through the thickest stroke until the wall is all there is. From then on a
 * picture can be pointed at (who made it) and opened.
 */
import type { WallFile, WallItem } from "@shared/project-wall";
import { pictureUrl } from "./data";
import { GLYPHS, PHRASE } from "./glyphs";

interface HeroPicture {
  item: WallItem;
  /** Index in the wall's item list. */
  index: number;
  image: HTMLImageElement | null;
}
interface Placed {
  picture: HeroPicture;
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
interface Glyph {
  path: Path2D;
  x: number;
  y: number;
  size: number;
}
export interface Pointed {
  item: WallItem;
  index: number;
  /** Viewport position of the pointer. */
  x: number;
  y: number;
}

export interface HeroParts {
  stage: HTMLElement;
  wall: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  /** The eyebrow and the sentence, placed beside or under the words. */
  side: HTMLElement;
  /** Called when the pointer rests on a picture of the open wall, and with null when it leaves. */
  onPoint(pointed: Pointed | null): void;
  onOpen(index: number): void;
}

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const NIGHT = [5, 26, 14];
const PAPER = [248, 241, 228];
/** From here on the wall is open: pictures answer the pointer. */
const OPEN = 0.985;

export function mountHero(file: WallFile, parts: HeroParts) {
  const wallCtx = parts.wall.getContext("2d")!;
  const maskCtx = parts.mask.getContext("2d")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const pictures: HeroPicture[] = file.hero
    .filter(index => file.items[index])
    .map(index => ({ item: file.items[index], index, image: null }));

  let W = 0,
    H = 0,
    dpr = 1;
  let rows: Row[] = [],
    rowHeight = 0;
  let glyphs: Glyph[] = [];
  let anchor = [0, 0],
    maxScale = 60;
  let progress = 0,
    active = true;
  let clock = 0,
    last = 0,
    pace = 1,
    paceTo = 1;
  const pointer = { x: -1e4, y: -1e4, on: false };
  let pointed: Placed | null = null;

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const box = parts.stage.getBoundingClientRect();
    W = Math.round(box.width);
    H = Math.round(box.height);
    for (const canvas of [parts.wall, parts.mask]) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const narrow = W < 820;

    // The wall behind: rows that together fill the height exactly.
    const count = narrow ? 8 : H > 1050 ? 6 : 5;
    const gap = narrow ? 6 : 10;
    rowHeight = (H - gap * (count - 1)) / count;
    rows = Array.from({ length: count }, (_, i) => ({
      items: [],
      length: 0,
      speed: (i % 2 ? 1 : -1) * (9 + ((i * 5) % 7)),
      y: i * (rowHeight + gap),
    }));
    for (let round = 0; round < 6 && pictures.length; round++) {
      if (!rows.some(row => row.length < W * 1.6)) break;
      pictures.forEach((picture, k) => {
        const row = rows[(k + round) % count];
        const w = picture.item.ar * rowHeight;
        row.items.push({ picture, x: row.length, w });
        row.length += w + gap;
      });
    }

    // The words. On a wide screen: two lines of one size, the sentence beside the first.
    // On a phone held upright: each line as wide as the screen, so the shorter line is larger.
    const gut = narrow ? 18 : clamp(W * 0.04, 18, 56);
    const chars = [...PHRASE];
    const cut = Math.floor(chars.length / 2);
    const room = W - gut * 2;
    const oneLine = Math.min(room / chars.length, H * 0.5);
    const twoLines = Math.min(room / (chars.length - cut), (H - 150) / 2.08);
    let lines: { text: string[]; size: number }[];
    if (narrow && H > W) {
      const shrink = Math.min(
        1,
        (H - 330) / (room / cut + room / (chars.length - cut)) / 1.04
      );
      lines = [
        { text: chars.slice(0, cut), size: (room / cut) * shrink },
        {
          text: chars.slice(cut),
          size: (room / (chars.length - cut)) * shrink,
        },
      ];
    } else if (twoLines > oneLine * 1.12) {
      lines = [
        { text: chars.slice(0, cut), size: twoLines },
        { text: chars.slice(cut), size: twoLines },
      ];
    } else lines = [{ text: chars, size: oneLine }];
    const pitch = 1.04;
    const blockHeight = lines.reduce((sum, line) => sum + line.size * pitch, 0);
    let y = (H - blockHeight) / 2 + (narrow ? -34 : 16);
    glyphs = [];
    const tops: number[] = [];
    for (const line of lines) {
      tops.push(y);
      line.text.forEach((char, i) => {
        if (GLYPHS[char])
          glyphs.push({
            path: new Path2D(GLYPHS[char]),
            x: gut + i * line.size - line.size * 0.03,
            y,
            size: line.size,
          });
      });
      y += line.size * pitch;
    }
    const besideX =
      gut + lines[0].text.length * lines[0].size + lines[0].size * 0.18;
    if (lines.length === 2 && !narrow && W - gut - besideX >= 260) {
      parts.side.style.left = `${besideX}px`;
      parts.side.style.top = `${tops[0] + lines[0].size * 0.13}px`;
      parts.side.style.maxWidth = `${Math.min(460, W - gut - besideX)}px`;
    } else {
      parts.side.style.left = `${gut}px`;
      parts.side.style.top = `${y + (narrow ? 14 : 8)}px`;
      parts.side.style.maxWidth = `${room}px`;
    }

    // Where to push through: the thickest part of a stroke, near the middle of the words.
    const q = 4;
    const small = document.createElement("canvas");
    small.width = Math.ceil(W / q);
    small.height = Math.ceil(H / q);
    const ctx = small.getContext("2d", { willReadFrequently: true })!;
    for (const glyph of glyphs) {
      const k = glyph.size / 1000 / q;
      ctx.setTransform(k, 0, 0, k, glyph.x / q, glyph.y / q);
      ctx.fill(glyph.path);
    }
    const w = small.width,
      h = small.height;
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const depth = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++)
      depth[i] = pixels[i * 4 + 3] > 128 ? 1e4 : 0;
    for (let yy = 1; yy < h; yy++)
      for (let xx = 1; xx < w - 1; xx++) {
        const i = yy * w + xx;
        if (depth[i])
          depth[i] = Math.min(
            depth[i],
            depth[i - 1] + 1,
            depth[i - w] + 1,
            depth[i - w - 1] + 1.4,
            depth[i - w + 1] + 1.4
          );
      }
    for (let yy = h - 2; yy >= 0; yy--)
      for (let xx = w - 2; xx > 0; xx--) {
        const i = yy * w + xx;
        if (depth[i])
          depth[i] = Math.min(
            depth[i],
            depth[i + 1] + 1,
            depth[i + w] + 1,
            depth[i + w + 1] + 1.4,
            depth[i + w - 1] + 1.4
          );
      }
    const cx = W / 2 / q,
      cy = (tops[0] + blockHeight / 2) / q;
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
      if (y < row.y || y > row.y + rowHeight) continue;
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

  function drawWall(dt: number) {
    pace += (paceTo - pace) * Math.min(1, dt * 6);
    clock += dt * pace;
    const ctx = wallCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Inside the letters the gaps between pictures are paper-coloured, so each stroke stays whole;
    // they darken into the night as the page goes through.
    const t = smooth(clamp(progress * 1.7));
    ctx.fillStyle = `rgb(${PAPER.map((value, i) => Math.round(mix(value, NIGHT[i], t))).join(",")})`;
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingQuality = "high";
    const open = progress > OPEN && pointer.on && fine;
    let found: { placed: Placed; x: number; y: number } | null = null;
    for (const row of rows) {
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
          image.src = pictureUrl(picture.item, "s");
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
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, row.y, placed.w, rowHeight, 6);
        else ctx.rect(x, row.y, placed.w, rowHeight);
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
      ctx.beginPath();
      if (ctx.roundRect)
        ctx.roundRect(
          found.x + 1.5,
          found.y + 1.5,
          found.placed.w - 3,
          rowHeight - 3,
          5
        );
      else
        ctx.rect(
          found.x + 1.5,
          found.y + 1.5,
          found.placed.w - 3,
          rowHeight - 3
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
    ctx.clearRect(0, 0, parts.mask.width, parts.mask.height);
    const alpha = 1 - smooth(clamp((progress - 0.7) / 0.3));
    if (alpha <= 0.001) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgb(${NIGHT.join(",")})`;
    ctx.fillRect(0, 0, parts.mask.width, parts.mask.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-out";
    const scale = Math.pow(maxScale, Math.pow(progress, 1.35));
    const t = smooth(clamp(progress * 1.4));
    const sx = mix(anchor[0], W / 2, t),
      sy = mix(anchor[1], H / 2, t);
    for (const glyph of glyphs) {
      const k = (glyph.size / 1000) * scale * dpr;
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
        parts.wall.style.cursor = "";
        parts.onPoint(null);
      }
      return;
    }
    pointed = placed;
    paceTo = 0.12; // the wall slows under the pointer, so a picture can be read and clicked
    parts.wall.style.cursor = "zoom-in";
    const box = parts.wall.getBoundingClientRect();
    parts.onPoint({
      item: placed.picture.item,
      index: placed.picture.index,
      x: pointer.x + box.left,
      y: pointer.y + box.top,
    });
  }

  function frame(now: number) {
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

  parts.wall.addEventListener("pointermove", event => {
    const box = parts.wall.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.on = event.pointerType !== "touch";
  });
  parts.wall.addEventListener("pointerleave", () => {
    pointer.on = false;
  });
  parts.wall.addEventListener("click", event => {
    if (progress <= OPEN) return;
    const box = parts.wall.getBoundingClientRect();
    const placed = hit(event.clientX - box.left, event.clientY - box.top);
    if (placed) parts.onOpen(placed.picture.index);
  });

  layout();
  requestAnimationFrame(frame);
  return {
    layout,
    /** How far the page has pushed through (0 to 1), and whether the opening is on screen at all. */
    set(next: number, onScreen: boolean) {
      progress = next;
      active = onScreen;
      if (progress <= OPEN || !onScreen) point(null);
    },
  };
}
