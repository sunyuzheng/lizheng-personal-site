/**
 * The homepage's way into the wall: the same words with the members' pictures showing through
 * (door.ts), as one band across the chapter. Pointing at it pushes the door ajar; a click goes
 * through a stroke, and the page that opens (www.lizheng.ai/wall#in) is already inside.
 *
 * Chinese: 做点真东西 in one line (two on a phone, each as wide as the column). English:
 * MAKE WHAT / LASTS, with the chapter's line beside the second (three lines on a phone).
 * The band's height follows its width; home.css reserves the same height before this loads.
 */
import type { WallItem } from "@shared/project-wall";
import { loadWall, pictureUrl } from "./data";
import {
  lineWidth,
  mountDoor,
  setLine,
  smooth,
  type DoorGlyph,
  type DoorLayout,
} from "./door";
import { WORDS_EN, WORDS_ZH, type WordSet } from "./glyphs";

export interface WallDoorOptions {
  box: HTMLElement;
  wall: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  lang: "zh" | "en";
  /** The page's text column inside the box: its left and right edges in pixels. */
  column(): [number, number];
  /** English, wide screens: the chapter's line, placed beside the last word. */
  side?: HTMLElement | null;
  projects?: (items: WallItem[]) => void;
}

/** Below this width the words take the lines of a phone. */
export const NARROW = 760;
/** Room above and below the words, for the push when the pointer arrives. */
const PAD = { wide: 26, narrow: 14 };
/** How many pictures drift behind the words: enough to fill the rows, few enough to load fast. */
const PICTURES = 36;
/** The homepage's night (home.css --lz-night). */
const NIGHT: [number, number, number] = [4, 23, 12];

interface Band extends DoorLayout {
  height: number;
  side: { left: number; bottom: number; width: number } | null;
}

function band(
  W: number,
  lang: "zh" | "en",
  [left, right]: [number, number]
): Band {
  const narrow = W < NARROW;
  const col = right - left;
  const set: WordSet = lang === "en" ? WORDS_EN : WORDS_ZH;
  const ems = (text: string) => lineWidth(set, text) / 1000;
  const pad = narrow ? PAD.narrow : PAD.wide;
  const full = (text: string) => ({ text, size: col / ems(text) });
  let lines: { text: string; size: number }[];
  let lead: number;
  if (lang === "en") {
    if (narrow) {
      lines = [full("MAKE"), full("WHAT"), full("LASTS")];
      lead = col * 0.035;
    } else {
      const size = col / ems("MAKE WHAT");
      lines = [
        { text: "MAKE WHAT", size },
        { text: "LASTS", size },
      ];
      lead = size * 0.14;
    }
  } else if (narrow) {
    lines = [full("做点"), full("真东西")];
    lead = lines[1].size * 0.07;
  } else {
    lines = [full("做点真东西")];
    lead = 0;
  }
  const glyphs: DoorGlyph[] = [];
  let y = pad;
  let lastTop = pad,
    lastHeight = 0;
  lines.forEach((line, i) => {
    const placed = setLine(set, line.text, left, y, line.size);
    glyphs.push(...placed.glyphs);
    lastTop = y;
    lastHeight = placed.height;
    y += placed.height + (i < lines.length - 1 ? lead : 0);
  });
  const height = Math.round(y + pad);
  const last = lines[lines.length - 1];
  const beside = left + ems(last.text) * last.size + last.size * 0.34;
  return {
    glyphs,
    height,
    rows: Math.max(1, Math.round(height / (narrow ? 104 : 136))),
    gap: narrow ? 6 : 10,
    centre: [W / 2, height / 2],
    side:
      lang === "en" && !narrow && right - beside >= 300
        ? {
            left: beside,
            bottom: height - (lastTop + lastHeight),
            width: right - beside,
          }
        : null,
  };
}

export function mountWallDoor(options: WallDoorOptions) {
  const { box, lang } = options;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true;
  let progress = 0;
  let animation = 0;
  let stopped = false;

  // The band's height follows its width, so it is set before the drawing is measured.
  const fit = () => {
    const width = Math.round(box.getBoundingClientRect().width);
    if (!width) return;
    const shape = band(width, lang, options.column());
    box.style.height = `${shape.height}px`;
    if (options.side) {
      const side = options.side;
      side.classList.toggle("beside", !!shape.side);
      side.style.left = shape.side ? `${shape.side.left}px` : "";
      side.style.bottom = shape.side ? `${shape.side.bottom}px` : "";
      side.style.width = shape.side ? `${shape.side.width}px` : "";
    }
  };
  fit();
  const door = mountDoor({
    box,
    wall: options.wall,
    mask: options.mask,
    pictures: [],
    pictureUrl: item => pictureUrl(item, "s"),
    place: width => band(width, lang, options.column()),
    night: NIGHT,
  });
  const apply = () => door.set(progress, visible);

  void loadWall().then(file => {
    if (stopped || !file) return;
    const pictures = file.hero
      .slice(0, PICTURES)
      .map(i => file.items[i])
      .filter(Boolean);
    options.projects?.(
      pictures
        .filter(item => item.u && item.a && item.c > 0 && item.n.length <= 50)
        .sort((a, b) => Math.min(30, b.c) - Math.min(30, a.c))
        .slice(0, 5)
    );
    door.setPictures(
      file.hero
        .slice(0, PICTURES)
        .filter(index => file.items[index])
        .map(index => ({ item: file.items[index], index }))
    );
  });

  const observer = new IntersectionObserver(
    entries => {
      visible = entries.some(entry => entry.isIntersecting);
      apply();
    },
    { rootMargin: "120px 0px" }
  );
  observer.observe(box);

  let width = window.innerWidth;
  let timer = 0;
  const onResize = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      fit();
      door.layout();
    }, 120);
  };
  window.addEventListener("resize", onResize);

  // A recording can drive the clock by hand (window.__wallClock, in milliseconds), as in door.ts.
  const clock = (now: number) => {
    const manual = (window as { __wallClock?: number }).__wallClock;
    return typeof manual === "number" ? manual : now;
  };

  /** Moves the push-through to `to` over `ms`; a later call takes over from wherever it is. */
  function move(to: number, ms: number, ease: (t: number) => number) {
    cancelAnimationFrame(animation);
    return new Promise<void>(resolve => {
      const from = progress;
      const start = clock(performance.now());
      const step = (raw: number) => {
        const now = clock(raw);
        const t = ms <= 0 ? 1 : Math.min(1, (now - start) / ms);
        progress = from + (to - from) * ease(t);
        apply();
        if (t < 1) animation = requestAnimationFrame(step);
        else resolve();
      };
      animation = requestAnimationFrame(step);
    });
  }

  return {
    /** The pointer is over the words: the door gives a little. */
    ajar(on: boolean) {
      if (reduced || progress > 0.2) return;
      void move(on ? 0.05 : 0, 420, smooth);
    },
    /** Through the stroke, until the wall fills the band. Resolves when it has. */
    open() {
      if (reduced) return Promise.resolve();
      return move(1, 760, t => t * t * (3 - 2 * t));
    },
    /** Back to the words (the visitor came back with the browser's Back button). */
    reset() {
      cancelAnimationFrame(animation);
      progress = 0;
      apply();
    },
    destroy() {
      stopped = true;
      cancelAnimationFrame(animation);
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      observer.disconnect();
      door.destroy();
    },
  };
}

export type WallDoor = ReturnType<typeof mountWallDoor>;
