import type { GuestEpisode, GuestProfile } from "./guest-data";
import { chapterUrl, type EpisodeChapter } from "./guest-episode-notes";

export function searchableChapterCount(guest: GuestProfile): number {
  if (guest.episodes.length < 5) return 0;
  return guest.episodes.reduce(
    (n, e) => n + (e.notes?.chapters.length ?? 0),
    0
  );
}

export function chapterId(episode: GuestEpisode, chapter: EpisodeChapter) {
  return episode.videoId
    ? `video-${episode.videoId}-at-${chapter.seconds}s`
    : undefined;
}

export function chapterSource(
  guest: GuestProfile,
  episode: GuestEpisode,
  chapter: EpisodeChapter,
  lang: "zh" | "en"
): string {
  const guestName =
    lang === "en" && guest.guest_en_name
      ? guest.guest_en_name
      : guest.guest_name;
  const id = chapterId(episode, chapter);
  return [
    [guestName, episode.title, episode.publishedAt?.slice(0, 10)]
      .filter(Boolean)
      .join(" · "),
    `${chapter.time} ${chapter.title}`,
    id ? `${guest.share_url}#${id}` : guest.share_url,
    chapterUrl(episode.url, chapter.seconds),
  ].join("\n");
}

const normalize = (value: string) => value.normalize("NFKC").toLowerCase();
// "AI产品" also finds "AI 产品" without joining two separate English words.
const searchable = (value: string) =>
  normalize(value).replace(
    /(?<=\p{Script=Han})\s+|\s+(?=\p{Script=Han})/gu,
    ""
  );

/** Each word must occur in the episode title or within a single chapter.
 * A title match alone lists the episode once without repeating all its chapters. */
export function findGuestChapters(guest: GuestProfile, query: string) {
  const terms = normalize(query).trim().split(/\s+/u).filter(Boolean);
  if (!terms.length) return [];
  return guest.episodes.flatMap(episode => {
    const title = searchable(episode.title);
    const missing = terms.filter(t => !title.includes(t));
    const chapters = (episode.notes?.chapters ?? []).filter(chapter => {
      const line = searchable(`${chapter.time} ${chapter.title}`);
      return missing.length
        ? missing.every(t => line.includes(t))
        : terms.every(t => line.includes(t));
    });
    return !missing.length || chapters.length ? [{ episode, chapters }] : [];
  });
}
