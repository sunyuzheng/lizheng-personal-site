/**
 * The opening of www.lizheng.ai/wall: 做点真东西 across the screen, with the wall showing through
 * the words (door.ts draws it). Scrolling pushes through the thickest stroke until the wall is all
 * there is; from then on a picture can be pointed at (who made it) and opened. This file decides
 * where the words and the line beside them go.
 */
import type { WallFile } from "@shared/project-wall";
import { pictureUrl } from "./data";
import {
  clamp,
  lineWidth,
  mountDoor,
  setLine,
  type DoorGlyph,
  type DoorLayout,
  type Pointed,
} from "./door";
import { PHRASE, WORDS_ZH } from "./glyphs";

export type { Pointed };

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

/** Type sizes are pixels to the em; a line's width in ems comes from its glyphs. */
const ems = (text: string) => lineWidth(WORDS_ZH, text) / 1000;
/** Space between two lines, as a share of the upper line's size. */
const LEAD = 0.075;

export function mountHero(file: WallFile, parts: HeroParts) {
  function place(W: number, H: number): DoorLayout {
    const narrow = W < 820;
    const gut = narrow ? 18 : clamp(W * 0.04, 18, 56);
    const room = W - gut * 2;
    const chars = [...PHRASE];
    const cut = Math.floor(chars.length / 2);
    const first = chars.slice(0, cut).join("");
    const second = chars.slice(cut).join("");

    // On a wide screen: two lines of one size, the sentence beside the first.
    // On a phone held upright: each line as wide as the screen, so the shorter line is larger.
    const oneLine = Math.min(room / ems(PHRASE), H * 0.5);
    const twoLines = Math.min(room / ems(second), (H - 150) / 2.08);
    let lines: { text: string; size: number }[];
    if (narrow && H > W) {
      const full = [room / ems(first), room / ems(second)];
      const shrink = Math.min(1, (H - 330) / ((full[0] + full[1]) * 1.04));
      lines = [
        { text: first, size: full[0] * shrink },
        { text: second, size: full[1] * shrink },
      ];
    } else if (twoLines > oneLine * 1.12) {
      lines = [
        { text: first, size: twoLines },
        { text: second, size: twoLines },
      ];
    } else lines = [{ text: PHRASE, size: oneLine }];

    const ink = (WORDS_ZH.bottom - WORDS_ZH.top) / 1000;
    const block =
      lines.reduce((sum, line) => sum + line.size * ink, 0) +
      lines.slice(0, -1).reduce((sum, line) => sum + line.size * LEAD, 0);
    let y = (H - block) / 2 + (narrow ? -34 : 16);
    const top = y;
    const glyphs: DoorGlyph[] = [];
    for (const line of lines) {
      const set = setLine(WORDS_ZH, line.text, gut, y, line.size);
      glyphs.push(...set.glyphs);
      y += set.height + line.size * LEAD;
    }
    const bottom = y - lines[lines.length - 1].size * LEAD;

    const beside = gut + ems(first) * lines[0].size + lines[0].size * 0.2;
    if (lines.length === 2 && !narrow && W - gut - beside >= 260) {
      parts.side.style.left = `${beside}px`;
      parts.side.style.top = `${top + lines[0].size * 0.1}px`;
      parts.side.style.maxWidth = `${Math.min(460, W - gut - beside)}px`;
    } else {
      parts.side.style.left = `${gut}px`;
      parts.side.style.top = `${bottom + (narrow ? 22 : 26)}px`;
      parts.side.style.maxWidth = `${room}px`;
    }
    return {
      glyphs,
      rows: narrow ? 8 : H > 1050 ? 6 : 5,
      gap: narrow ? 6 : 10,
      centre: [W / 2, top + block / 2],
    };
  }

  return mountDoor({
    box: parts.stage,
    wall: parts.wall,
    mask: parts.mask,
    pictures: file.hero
      .filter(index => file.items[index])
      .map(index => ({ item: file.items[index], index })),
    pictureUrl: item => pictureUrl(item, "s"),
    place,
    onPoint: parts.onPoint,
    onOpen: parts.onOpen,
  });
}
