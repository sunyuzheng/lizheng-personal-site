/**
 * What a programme's own description says it covers: the paragraphs Yuzheng wrote about the
 * conversation, and the chapters with their times. Read from the description published with the
 * video (Open Context records it in `catalog/guests.json`), never written here.
 *
 * Only a description that lists chapters is read. Since October 2026 every programme's has the
 * same form (summary paragraphs, the guest's line, links, then 章节). Older ones put their links
 * first and their chapters anywhere, and name the links without "https://"; they are read too,
 * with the notices around the summary left out. A description without chapters is mostly a
 * membership notice and is left out whole rather than guessed at.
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

/** An address written without its scheme: "www.ai-builders.com", "lizheng.ai", "aha.inc/?utm_source=social". */
const DOMAIN = /(?<![\w@.-])(?:www\.)?[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|ai|academy|inc|io|org|net|co|fm|cn|so|app|dev|me|tv)(?:\/[^\s，。；）)]*)?/giu;
const letters = (text: string): number => text.replace(/[\s\p{P}\p{S}]/gu, "").length;

/** An address in brackets after a name, inside a sentence: "田渊栋博士（https://yuandong-tian.com/ ）". */
const BRACKETED_URL = /[（(]\s*https?:\/\/[^\s）)]+\s*[）)]/gu;

/**
 * A line that gives an address: any written-out URL that is not such a bracket, or a bare domain
 * with only a label beside it ("课程主页：ai-builders.com"). A sentence about a company
 * ("Arklex.ai创始人…") contains a domain too and is not one.
 */
function isAddressLine(line: string): boolean {
  if (/https?:\/\//u.test(line.replace(BRACKETED_URL, ""))) return true;
  return line.search(DOMAIN) >= 0 && letters(line.replace(DOMAIN, "")) <= 16;
}

/** The label that names who is in the programme: "嘉宾：", "嘉宾 / Guest：", "对谈嘉宾：", "主持人：". */
const PEOPLE_LABEL = /^(?:本期|对谈|访谈)?(?:嘉宾|对谈|主持人?|Guests?|Hosts?)\s*(?:\/\s*[A-Za-z ]+?)?\s*[：:]/iu;
/** The label over what the guests have done: "嘉宾简介：", "嘉宾背景与近况（更新于2026年10月22日）：". */
const ABOUT_GUESTS_LABEL = /^嘉宾(?:简介|介绍|背景)[^\n：:]{0,22}[：:]/u;

/**
 * A paragraph that says who is in the programme; the page says that from the catalog. A sentence
 * such as "嘉宾Riley在不到两年内，完成了…" is about the conversation, and so is a list of what it
 * covers whose first point happens to be "嘉宾背景：…".
 */
function isGuestBlock(paragraph: string): boolean {
  if (PEOPLE_LABEL.test(paragraph)) return true;
  if (!ABOUT_GUESTS_LABEL.test(paragraph)) return false;
  const [first, ...more] = paragraph.split("\n");
  return more.length === 0 || /[：:]$/u.test(first.trim());
}

/** Somebody's contact: an email address, or a WeChat ID after its label. The page does not pass these on. */
const CONTACT = /[\w.+-]+@[\w-]+\.[a-z]{2,}|(?:微信|WeChat|vx)(?:号|ID)?\s*[:：]\s*\S/iu;

/**
 * A paragraph that is about the video's surroundings and not the conversation: links, who the
 * guests are, where to join, the chapter heading, hashtags, rules drawn with box characters, a discount code, somebody's contact.
 */
function isNotice(paragraph: string): boolean {
  return (
    paragraph.split("\n").some(isAddressLine) ||
    isGuestBlock(paragraph) ||
    /^(?:嘉宾简介|会员|完整版|\d+\s*分钟完整版|视频录制|访谈录制|不怕AI天天变|欢迎加入|在\s*App Store|[#@─])/iu.test(paragraph) ||
    /折扣码|优惠码|promo\s*code|coupon/iu.test(paragraph) ||
    CONTACT.test(paragraph) ||
    /^(?:YouTube\s*)?(?:视频)?(?:章节|时间轴|时间戳)/iu.test(paragraph) ||
    /^(?:chapters?|timestamps?)\s*[:：]?$/iu.test(paragraph)
  );
}

/**
 * A line that is only a label for what follows: "嘉宾：", "章节：", "Chapters:". It opens a block of
 * its own even when the description puts no empty line before it.
 */
const BLOCK_LABEL = /^(?:(?:本期|对谈|访谈)?(?:嘉宾|主持人?)[^\n：:，。]{0,24}|Guests?|Hosts?|(?:YouTube\s*)?(?:视频)?(?:章节|时间轴|时间戳)|chapters?|timestamps?)\s*[：:]$/iu;

/**
 * Paragraphs written one to a line with no empty line between them. Each line has to be prose: a
 * sentence or more. A list (bullets, numbers, "要点： …" under a heading) is one paragraph.
 */
function proseLines(paragraph: string): string[] {
  const lines = paragraph.split("\n");
  const isProse = (line: string): boolean =>
    letters(line) >= 30 && /[。！？!?…”）)]$/u.test(line) && !/^(?:[-•*·]|\d+[.、)])/u.test(line) && !/^[^，。,]{1,12}[：:]/u.test(line);
  return lines.length > 1 && lines.every(isProse) ? lines : [paragraph];
}

/** A heading whose list is not there: one line that ends in a colon. */
const isLeadIn = (paragraph: string): boolean => /^[^\n]+[：:]$/u.test(paragraph);

/** Marks that are not words: an address in brackets after a name, bold asterisks, "* " for a bullet. */
function tidy(paragraph: string): string {
  return paragraph
    .replace(BRACKETED_URL, "")
    .replace(/\*\*/gu, "")
    .replace(/^\*[ \t]+/gmu, "- ")
    .replace(/[ \t]*\n[ \t]*/gu, "\n");
}

function chapterOf(line: string): EpisodeChapter | null {
  const match = CHAPTER.exec(line);
  if (!match) return null;
  const [, time, hours, minutes, seconds, title] = match;
  const total = Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds);
  if (Number(seconds) > 59 || !Number.isFinite(total)) return null;
  return { seconds: total, time, title: title.trim() };
}

/** A chapter line that lost its line breaks: "38:02 两条建议 39:45 FDE 42:07 总结" is three chapters. */
function unjoined(line: string): string[] {
  if (!chapterOf(line)) return [line];
  const parts = line.trim().split(/\s+(?=(?:\d{1,2}:)?\d{1,3}:\d{2}\s+\S)/u);
  const times = parts.map(part => chapterOf(part)?.seconds ?? -1);
  return times.every((time, index) => time >= 0 && (index === 0 || time > times[index - 1])) ? parts : [line];
}

export function episodeNotes(description: string | undefined): EpisodeNotes | null {
  if (!description) return null;
  const lines = description.replace(/\r\n?/gu, "\n").split("\n").flatMap(unjoined);
  const chapters = lines.flatMap(line => chapterOf(line) ?? []);
  // Times that do not run forward are not a chapter list (a schedule, a list of durations).
  const ordered = chapters.every((chapter, index) => index === 0 || chapter.seconds > chapters[index - 1].seconds);
  if (chapters.length < MIN_CHAPTERS || !ordered) return null;

  const paragraphs = lines
    .filter(line => !chapterOf(line))
    .map(line => (BLOCK_LABEL.test(line.trim()) ? `\n${line}` : line))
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
  const run = end < 0 ? rest : rest.slice(0, end);
  while (run.length > 1 && isLeadIn(run[run.length - 1])) run.pop();
  const summary = run.map(tidy);
  // A heading over the opening says nothing the paragraphs do not: "内容介绍:" as its first line,
  // or a short line of its own with no sentence in it ("摘抄与阐述").
  if (summary.length) summary[0] = summary[0].replace(/^(?:内容|本期|视频|节目)?(?:介绍|简介|摘要|概要)\s*[：:]\s*\n/u, "");
  if (summary.length > 1 && /^[^\n。？！?!…：:，,]{1,12}$/u.test(summary[0])) summary.shift();
  return { summary: summary.flatMap(proseLines), chapters };
}

/** The address of the moment a chapter starts; only YouTube addresses take a time. */
export function chapterUrl(episodeUrl: string, seconds: number): string {
  if (!/^https:\/\/(?:www\.)?youtube\.com\/watch\?/u.test(episodeUrl)) return episodeUrl;
  return seconds > 0 ? `${episodeUrl}&t=${seconds}s` : episodeUrl;
}
