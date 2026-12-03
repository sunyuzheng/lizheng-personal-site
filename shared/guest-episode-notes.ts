/**
 * What a programme's own description says it covers: the paragraphs Yuzheng wrote about the
 * conversation, and the chapters with their times. Read from the description published with the
 * video (Open Context records it in `catalog/guests.json`), never written here.
 *
 * Only a description that lists chapters is read. That is the form every programme has had since
 * October 2026 (summary paragraphs, the guest's line, links, then 章节). Older descriptions are
 * mostly membership notices and are left out whole rather than guessed at.
 */

export interface EpisodeChapter {
  /** Seconds from the start of the video. */
  seconds: number;
  /** The time as the description writes it: "08:44", "1:02:10". */
  time: string;
  title: string;
}

export interface EpisodeNotes {
  /** The paragraphs about the conversation, in order; the first is the one shown at a glance. */
  summary: string[];
  chapters: EpisodeChapter[];
}

const CHAPTER = /^\s*((?:(\d{1,2}):)?(\d{1,3}):(\d{2}))\s+(\S.*)$/u;
const MIN_CHAPTERS = 3;

/**
 * A paragraph that is about the video's surroundings and not the conversation: a line of links,
 * who the guest is (the page says that from the catalog), where to join, the chapter heading,
 * hashtags, rules drawn with box characters.
 */
function isNotice(paragraph: string): boolean {
  return (
    /https?:\/\//u.test(paragraph) ||
    /^(?:嘉宾|对谈|主持|章节|会员|完整版|视频录制|访谈录制|不怕AI天天变|[#@─])/u.test(paragraph)
  );
}

function chapterOf(line: string): EpisodeChapter | null {
  const match = CHAPTER.exec(line);
  if (!match) return null;
  const [, time, hours, minutes, seconds, title] = match;
  const total = Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds);
  if (Number(seconds) > 59 || !Number.isFinite(total)) return null;
  return { seconds: total, time, title: title.trim() };
}

export function episodeNotes(description: string | undefined): EpisodeNotes | null {
  if (!description) return null;
  const lines = description.replace(/\r\n?/gu, "\n").split("\n");
  const chapters = lines.flatMap(line => chapterOf(line) ?? []);
  // Times that do not run forward are not a chapter list (a schedule, a list of durations).
  const ordered = chapters.every((chapter, index) => index === 0 || chapter.seconds > chapters[index - 1].seconds);
  if (chapters.length < MIN_CHAPTERS || !ordered) return null;

  const paragraphs = lines
    .filter(line => !chapterOf(line))
    .join("\n")
    .split(/\n\s*\n/u)
    .map(paragraph => paragraph.trim())
    .filter(Boolean);
  // The conversation's paragraphs are the first unbroken run of them: a notice may come before
  // (a link to the full version) and everything after the first notice that follows is notices.
  const start = paragraphs.findIndex(paragraph => !isNotice(paragraph));
  if (start < 0) return { summary: [], chapters };
  const rest = paragraphs.slice(start);
  const end = rest.findIndex(isNotice);
  const summary = (end < 0 ? rest : rest.slice(0, end)).map(paragraph => paragraph.replace(/[ \t]*\n[ \t]*/gu, "\n"));
  return { summary, chapters };
}

/** The address of the moment a chapter starts; only YouTube addresses take a time. */
export function chapterUrl(episodeUrl: string, seconds: number): string {
  if (!/^https:\/\/(?:www\.)?youtube\.com\/watch\?/u.test(episodeUrl)) return episodeUrl;
  return seconds > 0 ? `${episodeUrl}&t=${seconds}s` : episodeUrl;
}
