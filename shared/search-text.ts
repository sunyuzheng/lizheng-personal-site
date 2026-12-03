/**
 * Titles and descriptions as a search result shows them.
 *
 * A result line is cut by width, not by count: a CJK character takes two columns, a Latin letter one.
 * Past about 70 columns a title loses its end; past about 300 a description does. The pages built
 * from data (decks, book chapters) put several things in a title (what, where it was given, who), so
 * a long name pushes the line over. These helpers choose what to leave out, instead of leaving the
 * cut to the search engine.
 */

export const TITLE_COLUMNS = 70;
export const DESCRIPTION_COLUMNS = 300;

/** Width in columns: 2 for CJK and full-width forms, 1 for the rest. */
export function columns(text: string): number {
  let width = 0;
  for (const ch of text) width += (ch.codePointAt(0) ?? 0) > 0x2e80 ? 2 : 1;
  return width;
}

/** The first candidate that fits, in the order given (fullest first); the last one if none does. */
export function fitTitle(candidates: Array<string | undefined | false>, max = TITLE_COLUMNS): string {
  const real = candidates.filter((c): c is string => Boolean(c));
  return real.find(c => columns(c) <= max) ?? real[real.length - 1] ?? "";
}

/**
 * Whole sentences from the start, as many as fit. A description is never cut inside a sentence; the
 * first sentence is kept even when it alone is too long.
 */
export function fitDescription(text: string, max = DESCRIPTION_COLUMNS): string {
  if (columns(text) <= max) return text;
  // A sentence ends at 。！？, or at . ! ? followed by a space (so 3.5 and e.g. stay whole); closing
  // quotes and brackets stay with it.
  const ends = /[。！？]+[”’」』）)"']*|[.!?]+[”’)"']*(?=\s|$)/g;
  let kept = 0;
  for (const end of text.matchAll(ends)) {
    const upTo = end.index + end[0].length;
    if (kept && columns(text.slice(0, upTo)) > max) break;
    kept = upTo;
  }
  return kept ? text.slice(0, kept) : text;
}
