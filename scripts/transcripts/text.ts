/**
 * From caption lines to something a person can read: turns, paragraphs and chapters.
 * Nothing here changes a word. It decides where to break and whose name to show.
 */
import type { EpisodeChapter } from "../../shared/guest-episode-notes.ts";
import type { Line } from "./plan.ts";

export interface Turn {
  seconds: number;
  /** "" when the voice match could not tell. */
  speaker: string;
  paragraphs: string[];
}
export interface Section { chapter: EpisodeChapter | null; turns: Turn[] }

const size = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "").length;
const ends = (text: string) => /[。？！?!.…]["”）)]?\s*$/u.test(text);
/** A few words between two lines by the same person ("对对", "嗯") stay inside that person's turn. */
const ASIDE = 24;
const PARAGRAPH = 170;

/** The programme's own name where the captions misheard it, and two notes an editor left in them. Nothing else is corrected. */
const MISHEARD: Array<[string, string]> = [["科特威利症", "课代表立正"], ["（课代表：怎么拼？）", ""], ["（课代表说了什么）", ""]];
/** Marks a caption file carries for a player, not words anyone said: speaker labels, ">>", "[music]". */
const CAPTION_MARKS = /(?:\b(?:Yan Wang|(?:YZ )?Sun)[:：]|<\s*No Speech\s*>|\[(?:music|laughter|applause)\]|>>|\ufffd)\s*/giu;
/** Speech recognition sometimes sticks on one word and writes it dozens of times. */
const STUCK = /([^\s\d，。？！,.?!][^\d，。？！,.?!]{0,13}?)(?:[\s，。？！,.?!]*\1){7,}/gu;
/** Some captions punctuate Chinese with English marks. */
const NARROW = /(?<=\p{Script=Han})[,?!;:]\s*/gu;
const WIDE: Record<string, string> = { ",": "，", "?": "？", "!": "！", ";": "；", ":": "：" };
const heard = (text: string) => MISHEARD.reduce((out, [wrong, right]) => out.replaceAll(wrong, right), text)
  .replace(CAPTION_MARKS, "").replaceAll("&amp;", "&")
  .replace(STUCK, (_, word: string) => (/^\p{Script=Han}$/u.test(word) ? word.repeat(3) : word.trim()))
  .replace(NARROW, mark => WIDE[mark.trim()]);

/** Names for lines the voice match left open, only where the lines around them settle it. */
export function settle(lines: readonly Line[]): Line[] {
  const out = lines.map(line => [...line] as Line);
  let i = 0;
  while (i < out.length) {
    if (out[i][1]) { i++; continue; }
    let j = i;
    while (j < out.length && !out[j][1]) j++;
    const before = i > 0 ? out[i - 1][1] : "";
    const after = j < out.length ? out[j][1] : "";
    const short = size(out.slice(i, j).map(line => line[2]).join("")) <= ASIDE;
    const name = before && before === after && short ? before
      : short && before && after ? (ends(out[i - 1][2]) ? after : before)
      : "";
    for (let k = i; k < j; k++) out[k][1] = name;
    i = j;
  }
  return out;
}

function paragraphsOf(lines: readonly Line[]): string[] {
  const out: string[] = [];
  let current = "";
  for (const [, , text] of lines) {
    current += text;
    if (ends(text) && size(current) >= PARAGRAPH) { out.push(current); current = ""; }
  }
  if (current.trim()) {
    // A last scrap joins the paragraph before it.
    if (out.length && size(current) < 30) out[out.length - 1] += current;
    else out.push(current);
  }
  // A turn that was cut off mid-sentence closes with a full stop on the page.
  return out.map(text => heard(text).trim().replace(/[，、,]$/u, mark => (mark === "," ? "." : "。")));
}

function turnsOf(lines: readonly Line[]): Turn[] {
  const turns: Turn[] = [];
  let from = 0;
  for (let i = 1; i <= lines.length; i++) {
    if (i < lines.length && lines[i][1] === lines[from][1]) continue;
    const part = lines.slice(from, i);
    if (part.length) turns.push({ seconds: Math.floor(part[0][0]), speaker: part[0][1], paragraphs: paragraphsOf(part) });
    from = i;
  }
  return turns;
}

export function sectionsOf(raw: readonly Line[], chapters: readonly EpisodeChapter[]): Section[] {
  const lines = settle(raw);
  if (!lines.length) return [];
  const starts: number[] = [];
  let at = 0;
  for (const chapter of chapters) {
    let i = at;
    while (i < lines.length && lines[i][0] < chapter.seconds - 1) i++;
    // The published time often falls a line or two into a sentence. Let the sentence finish first.
    for (let k = 0; k < 4 && i > at && i < lines.length && !ends(lines[i - 1][2]) && lines[i - 1][1] === lines[i][1]; k++) i++;
    starts.push(i);
    at = i;
  }
  const sections: Section[] = [];
  const first = starts[0] ?? lines.length;
  if (first > 0) sections.push({ chapter: null, turns: turnsOf(lines.slice(0, first)) });
  chapters.forEach((chapter, i) => {
    const part = lines.slice(starts[i], starts[i + 1] ?? lines.length);
    if (part.length) sections.push({ chapter, turns: turnsOf(part) });
  });
  return sections;
}
