/**
 * What the guest directory (/guests) shows that the catalog does not carry. The catalog snapshot
 * is generated from Open Context; these two are this page's own choices.
 */

/**
 * The first row of the directory: the first four faces of the homepage's interviews chapter, in
 * the same order. They stand in their years below as well, so each year's list stays whole.
 */
export const KEY_GUESTS = [
  "jared-diamond",
  "reynold-xin",
  "tian-yuandong",
  "mike-vernal",
] as const;

/**
 * A guest's card shows the cover of their main video. Two covers do not show the guest: 曲凯's is
 * the poster of a livestream with two other people on it, and 鸭哥's is a slide. Their cards take a
 * still of them in the show, both from that livestream (cNn7L4-tmKs). Their own pages keep the
 * covers, beside the videos they belong to.
 */
const IN_THE_SHOW: Record<string, string> = {
  "qu-kai": "/guest-media/qu-kai-in-the-show.webp",
  "ya-ge": "/guest-media/ya-ge-in-the-show.webp",
};

export function guestStill(slug: string): string | undefined {
  return Object.hasOwn(IN_THE_SHOW, slug) ? IN_THE_SHOW[slug] : undefined;
}
