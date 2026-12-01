/**
 * Choosing the picture that stands for a project, and preparing it for the wall
 * (docs/project-wall.md).
 *
 * A post often opens with a screenshot of text and shows the product further down, so the
 * first picture is not simply taken. Each of the post's first few pictures is measured and
 * the one that looks most like the thing they made wins: colourful, not a page of text,
 * wide enough to stay sharp. A cover the author set gets a head start. Posts whose best
 * picture is still a QR code, a wall of text or close to blank are left off the wall.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { Picture } from "./posts";

/** How many pictures of a post are looked at: the cover and the first wide ones. */
const MAX_CANDIDATES = 6;
const MIN_WIDTH = 600;
/** Below this the best picture does not show a project. */
export const MIN_SCORE = -0.15;
/** A very long screenshot keeps its top part: height at most this many widths. */
const MAX_TALL = 1.9;
/**
 * Raise this when the way pictures are measured, scored or resized changes. It is part of every
 * picture's file name, so each post is looked at again and no browser or CDN keeps an old picture
 * under a new one's name (the files are served with a year-long cache).
 */
const CHOICE_VERSION = 2;

export interface Measured {
  width: number;
  height: number;
  /** Hasler–Süsstrunk colourfulness. */
  colour: number;
  /** Share of the picture in its most common colour (a page background). */
  flat: number;
  black: number;
  /** How many of twelve hues carry a visible share of the picture. */
  hues: number;
  /** Share of strong pixel-to-pixel jumps: dense small text scores high. */
  texty: number;
  /** Mean luminance, 0 to 1. */
  lum: number;
}

export const sha1 = (value: string) =>
  crypto.createHash("sha1").update(value).digest("hex");

/** The pictures of a post worth looking at, in the order they are considered. */
export function candidates(pictures: Picture[]) {
  return pictures
    .filter(picture => picture.cover || (picture.width ?? 9999) >= MIN_WIDTH)
    .slice(0, MAX_CANDIDATES);
}

/** Changes when the post's pictures (or a hand-made choice among them) change. */
export function fingerprint(pictures: Picture[], pick?: number) {
  return sha1(
    `v${CHOICE_VERSION}\n` +
      candidates(pictures)
        .map(picture => picture.url)
        .join("\n") +
      (pick === undefined ? "" : `\npick:${pick}`)
  ).slice(0, 10);
}

/** Why pictures could not be used, counted for the run's report: an HTTP status, "timeout", "unreadable". */
export const unread = new Map<string, number>();
const note = (reason: string) =>
  unread.set(reason, (unread.get(reason) ?? 0) + 1);

/**
 * A picture's bytes. `settled` is false when the attempt ended in a timeout, a dropped
 * connection or a server error: the picture may well be there tomorrow, so nothing should be
 * decided from its absence.
 */
async function download(
  url: string,
  cacheDir: string
): Promise<{ body: Buffer | null; settled: boolean }> {
  const file = path.join(cacheDir, `${sha1(url)}.bin`);
  if (fs.existsSync(file) && fs.statSync(file).size > 500)
    return { body: fs.readFileSync(file), settled: true };
  let last = "timeout";
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt)
      await new Promise(resolve => setTimeout(resolve, 2500 * attempt));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: controller.signal,
        redirect: "follow",
      });
      if (response.ok) {
        const body = Buffer.from(await response.arrayBuffer());
        fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(file, body);
        return { body, settled: true };
      }
      last = String(response.status);
      // Gone: asking again will not help. Anything else (a busy server, a refusal that may be
      // a rate limit) is worth another try, now and on the next run.
      if (response.status === 404 || response.status === 410) {
        note(last);
        return { body: null, settled: true };
      }
    } catch {
      // A timeout or a dropped connection: try again.
      last = "timeout";
    } finally {
      clearTimeout(timer);
    }
  }
  note(last);
  return { body: null, settled: false };
}

const open = (input: Buffer) =>
  sharp(input, { failOn: "none", limitInputPixels: false })
    .rotate()
    .flatten({ background: "#ffffff" });

export async function measure(input: Buffer): Promise<Measured | null> {
  try {
    const meta = await sharp(input, {
      failOn: "none",
      limitInputPixels: false,
    }).metadata();
    if (!meta.width || !meta.height) return null;
    const turned = (meta.orientation ?? 1) >= 5;
    const width = turned ? meta.height : meta.width;
    const height = turned ? meta.width : meta.height;

    const SIDE = 72;
    const rgb = await open(input)
      .resize(SIDE, SIDE, { fit: "fill", kernel: "linear" })
      .toColourspace("srgb")
      .removeAlpha()
      .raw()
      .toBuffer();
    const n = SIDE * SIDE;
    let sumRg = 0,
      sumYb = 0,
      sumRg2 = 0,
      sumYb2 = 0,
      lumSum = 0,
      black = 0;
    const colours = new Map<number, number>();
    const hueBins = new Array<number>(12).fill(0);
    for (let i = 0; i < n; i++) {
      const r = rgb[i * 3],
        g = rgb[i * 3 + 1],
        b = rgb[i * 3 + 2];
      const rg = r - g,
        yb = 0.5 * (r + g) - b;
      sumRg += rg;
      sumYb += yb;
      sumRg2 += rg * rg;
      sumYb2 += yb * yb;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      lumSum += lum;
      if (lum < 0.1) black++;
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      colours.set(key, (colours.get(key) ?? 0) + 1);
      const max = Math.max(r, g, b),
        min = Math.min(r, g, b);
      if (max > 0.3 * 255 && max > 0 && (max - min) / max > 0.3) {
        const d = max - min;
        let hue =
          max === r
            ? ((g - b) / d) % 6
            : max === g
              ? (b - r) / d + 2
              : (r - g) / d + 4;
        if (hue < 0) hue += 6;
        hueBins[Math.floor(hue * 2) % 12]++;
      }
    }
    const meanRg = sumRg / n,
      meanYb = sumYb / n;
    const sdRg = Math.sqrt(Math.max(0, sumRg2 / n - meanRg * meanRg));
    const sdYb = Math.sqrt(Math.max(0, sumYb2 / n - meanYb * meanYb));
    const colour =
      Math.sqrt(sdRg * sdRg + sdYb * sdYb) +
      0.3 * Math.sqrt(meanRg * meanRg + meanYb * meanYb);
    const flat = Math.max(...colours.values()) / n;
    const hues = hueBins.filter(count => count / n > 0.02).length;

    const GREY = 160;
    const grey = await open(input)
      .resize(GREY, GREY, { fit: "fill", kernel: "linear" })
      .greyscale()
      .raw()
      .toBuffer();
    let jumps = 0;
    for (let y = 0; y < GREY; y++)
      for (let x = 0; x < GREY - 1; x++)
        if (Math.abs(grey[y * GREY + x] - grey[y * GREY + x + 1]) > 40) jumps++;
    const texty = jumps / (GREY * (GREY - 1));

    return {
      width,
      height,
      colour,
      flat,
      black: black / n,
      hues,
      texty,
      lum: lumSum / n,
    };
  } catch {
    return null;
  }
}

/** Higher is a better face for the project. The weights were set by looking at the results. */
export function score(m: Measured, isCover: boolean) {
  const ar = m.width / m.height;
  let s = Math.min(m.colour / 55, 1.3) + 0.12 * Math.min(m.hues, 5);
  s -= 1.1 * Math.max(0, m.flat - 0.42); // mostly page background
  s -= 2.2 * Math.max(0, m.texty - 0.1); // dense text or code
  s -= 0.25 * Math.max(0, m.black - 0.6);
  s += ar >= 1.25 && ar <= 2.1 ? 0.18 : ar >= 0.42 && ar < 1.25 ? -0.05 : -0.45;
  s += m.width >= 1200 ? 0.1 : m.width < 700 ? -0.35 : 0;
  if (isCover) s += 0.3; // the author chose it as the face of the post
  return Math.round(s * 1000) / 1000;
}

export interface Chosen {
  /** The picture file stem, <post id>-<fingerprint>. */
  stem: string;
  ar: number;
  col: string;
  sc: number;
  /** Suits the opening: wide, bright, sharp. */
  hero: boolean;
  /** 0 under 900 px wide, 1 from 900, 2 from 1200. */
  quality: 0 | 1 | 2;
  small: Buffer;
  large: Buffer;
}

/**
 * Looks at a post's pictures and returns the chosen one, resized for the wall, or null when
 * none of them shows a project. `pick` forces one of the candidates (content/wall/overrides.json).
 * `complete` is false when a picture could not be fetched this time: the result stands for today
 * and the post is looked at again on the next run.
 */
export async function choose(
  postId: number,
  pictures: Picture[],
  cacheDir: string,
  pick?: number
): Promise<{ chosen: Chosen | null; complete: boolean }> {
  const list = candidates(pictures);
  let best: { input: Buffer; m: Measured; sc: number } | null = null;
  let complete = true;
  for (let k = 0; k < list.length; k++) {
    if (pick !== undefined && k !== pick) continue;
    const { body: input, settled } = await download(list[k].url, cacheDir);
    if (!settled) complete = false;
    if (!input) continue;
    const m = await measure(input);
    if (!m) {
      note("unreadable");
      continue;
    }
    const sc = score(m, Boolean(list[k].cover));
    if (!best || sc > best.sc) best = { input, m, sc };
  }
  if (!best || (pick === undefined && best.sc < MIN_SCORE))
    return { chosen: null, complete };

  const { input, m, sc } = best;
  const cropTall = m.height > m.width * MAX_TALL;
  const shownHeight = cropTall ? Math.round(m.width * MAX_TALL) : m.height;
  const base = () =>
    cropTall
      ? open(input).extract({
          left: 0,
          top: 0,
          width: m.width,
          height: shownHeight,
        })
      : open(input);
  const resize = (width: number, quality: number) =>
    base()
      .resize({ width, withoutEnlargement: true, kernel: "lanczos3" })
      .webp({ quality, effort: 4 })
      .toBuffer();
  // The average colour, read back from a one-pixel copy (sharp's stats() describe the file as
  // it came in, before the crop).
  const [small, large, pixel] = await Promise.all([
    resize(640, 78),
    resize(1400, 80),
    base()
      .resize(1, 1, { fit: "fill" })
      .toColourspace("srgb")
      .removeAlpha()
      .raw()
      .toBuffer(),
  ]);
  const [r, g, b] = [pixel[0], pixel[1], pixel[2]];
  const hex = (value: number) => value.toString(16).padStart(2, "0");
  const ar = Math.round((m.width / shownHeight) * 1000) / 1000;
  const chosen: Chosen = {
    stem: `${postId}-${fingerprint(pictures, pick)}`,
    ar,
    col: `#${hex(r)}${hex(g)}${hex(b)}`,
    sc,
    hero:
      ar >= 1.25 &&
      ar <= 2.3 &&
      m.lum >= 0.3 &&
      m.lum <= 0.93 &&
      m.width >= 1000,
    quality: m.width >= 1200 ? 2 : m.width >= 900 ? 1 : 0,
    small,
    large,
  };
  return { chosen, complete };
}
