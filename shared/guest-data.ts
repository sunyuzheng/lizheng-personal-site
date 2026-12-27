import { guestCatalog, guestArticleCatalog, guestNameTable } from "./guest-catalog-snapshot";
import { catalogGuestDirectory } from "./guest-catalog";
import type { EpisodeNotes } from "./guest-episode-notes";
import { editionMeta } from "./english-guests";
import type { LanguageAlternate } from "./page-meta";
import type { PageMeta } from "./page-meta";
import type { GuestEntityType } from "./guest-identity";
import { interviews } from "./guest-interviews";
import { DESCRIPTION_COLUMNS, columns, fitTitle } from "./search-text";

export const SITE_URL = "https://www.lizheng.ai";
// Public guest metadata is derived only from the pinned Open Context catalog.

export interface GuestCommunityResource {
  kind: "guest_post" | "student_resource" | "event";
  title: string;
  url: string;
  summary: string;
  author?: string;
}

export interface GuestEpisode {
  videoId: string | null;
  sourceType: "youtube" | "circle";
  url: string;
  title: string;
  thumbnailUrl: string;
  publishedAt?: string;
  viewCount?: number;
  isPrimary: boolean;
  index: number;
  /** What the programme's own description says it covers, when it lists chapters. */
  notes?: EpisodeNotes;
}

export interface GuestPersonLink { name: string; en_name?: string; slug?: string }
/** An introduction a programme gave, with the programme it comes from. */
export interface GuestQuotedIntroduction { text: string; quote: string; title: string; url: string; year?: number }

export interface GuestProfile {
  entity_id: string;
  entity_type: GuestEntityType;
  aliases: readonly string[];
  alias_slugs: readonly string[];
  guest_name: string;
  guest_en_name: string;
  guest_title: string;
  guest_company: string;
  xiaohongshu_url?: string;
  linkedin_url?: string;
  primary_video_id: string | null;
  primary_source_type: "youtube" | "circle";
  interview_date?: string;
  guest_bio?: string;
  guest_bio_en?: string;
  max_views: number | null;
  thumbnail_url: string;
  primary_url: string;
  episode_count: number;
  all_video_ids: string[];
  all_urls: string[];
  slug: string;
  share_url: string;
  episodes: GuestEpisode[];
  primary_episode: GuestEpisode;
  youtube_playlist_url?: string;
  community_resources?: readonly GuestCommunityResource[];
  /** Further names that find this profile (from Open Context's name table). */
  search_names: string[];
  /** A group's members; slug when the member has their own page. */
  members?: GuestPersonLink[];
  /** Groups this person appeared in. */
  member_of?: GuestPersonLink[];
  /** Introductions quoted from the programmes' transcripts, newest first. */
  introductions?: GuestQuotedIntroduction[];
  first_year?: number;
  last_year?: number;
}

let directory: GuestProfile[] | undefined;

/**
 * Every guest, from the snapshot the build carries. The data is in the bundle, so the pages have
 * it on their first render, in the browser and when the build writes them out as HTML.
 */
export function guestDirectory(): GuestProfile[] {
  directory ??= catalogGuestDirectory(guestCatalog, guestArticleCatalog, guestNameTable);
  return directory;
}

export async function fetchGuestDirectory(): Promise<GuestProfile[]> {
  return guestDirectory();
}

/** The day of a guest's newest programme ("2026-11-22"), or "" when no programme has a date. */
export function guestLatestDate(guest: Pick<GuestProfile, "episodes">): string {
  return guest.episodes.reduce((latest, episode) => {
    const day = (episode.publishedAt || "").slice(0, 10);
    return day > latest ? day : latest;
  }, "");
}

/** Newest guest first: by the day of their newest programme, then by name so the order is fixed. */
export function guestsNewestFirst(guests: readonly GuestProfile[]): GuestProfile[] {
  return [...guests].sort((a, b) =>
    guestLatestDate(b).localeCompare(guestLatestDate(a)) || a.guest_name.localeCompare(b.guest_name, "zh-Hans-CN")
  );
}

export interface GuestYearGroup { year: number | null; guests: GuestProfile[] }

/**
 * The directory by year, newest first: a guest sits in the year of their newest programme, so
 * someone who came back this year is found among this year's guests. Guests with no dated
 * programme come last, under no year.
 */
export function guestsByYear(guests: readonly GuestProfile[]): GuestYearGroup[] {
  const groups: GuestYearGroup[] = [];
  for (const guest of guestsNewestFirst(guests)) {
    const year = guest.last_year ?? null;
    const last = groups[groups.length - 1];
    if (last && last.year === year) last.guests.push(guest);
    else groups.push({ year, guests: [guest] });
  }
  return groups;
}

/** The guests on either side of this one in the newest-first order. */
export function guestNeighbours(guests: readonly GuestProfile[], slug: string): { newer?: GuestProfile; older?: GuestProfile } {
  const ordered = guestsNewestFirst(guests);
  const index = ordered.findIndex(guest => guest.slug === slug);
  if (index < 0) return {};
  return { newer: ordered[index - 1], older: ordered[index + 1] };
}

/** "2020" or "2020–2025": the years of a guest's programmes. */
export function guestYears(guest: Pick<GuestProfile, "first_year" | "last_year">): string {
  if (!guest.first_year || !guest.last_year) return "";
  return guest.first_year === guest.last_year ? `${guest.first_year}` : `${guest.first_year}–${guest.last_year}`;
}

/** How the programmes introduced the guest, at the time; the site never states it as a current title. */
export function guestIntro(guest: Pick<GuestProfile, "guest_company" | "guest_title">): string {
  return [guest.guest_company, guest.guest_title].filter(Boolean).join(" · ");
}

/**
 * The line under a guest's name in the directory: the catalog's profile line, or, for a guest who
 * has none yet (a new guest may be published before one is written), what their newest programme
 * said about them. Empty when there is neither.
 */
export function guestLine(guest: Pick<GuestProfile, "guest_company" | "guest_title" | "introductions">): string {
  return guestIntro(guest) || guest.introductions?.[0]?.text || "";
}

/** Ask Lizheng opened on 从哪读起 with this guest's name in the box (not sent). */
export function guestAskLink(guest: Pick<GuestProfile, "guest_name">): string {
  return `https://ask.lizheng.ai/?${new URLSearchParams({ q: guest.guest_name, mode: "find" })}`;
}

export function getGuestsPageMeta(guests: GuestProfile[]): PageMeta {
  const totalGuests = guests.length;
  const uniqueProgrammes = new Set(guests.flatMap(guest => guest.episodes.map(episode => episode.url))).size;
  return {
    title: `嘉宾与对谈 · 课代表立正 — ${totalGuests}位嘉宾，${uniqueProgrammes}个视频`,
    description: `课代表立正的嘉宾与对谈：${totalGuests}位嘉宾、${uniqueProgrammes}个视频，可按名字、公司或话题查找。`,
    canonical: `${SITE_URL}/guests`,
    ogImage: `${SITE_URL}/yuzheng-sun-headshot.jpg`,
  };
}

/** "2024年《标题》" — which programme an introduction comes from. */
export function introductionSource(intro: Pick<GuestQuotedIntroduction, "title" | "year">, lang: "en" | "zh" = "zh"): string {
  const title = intro.title.length > 28 ? `${intro.title.slice(0, 27).trimEnd()}…` : intro.title;
  return lang === "en" ? `${intro.year ? `${intro.year}, ` : ""}“${title}”` : `${intro.year ? `${intro.year}年` : ""}《${title}》`;
}

/**
 * The line a search result shows for a guest: the name, then the about line the page shows under it.
 * People search a guest by name and what they do (「周楠 投资人」「ryo lu cursor」), so the line says
 * both when it fits; the company alone when the whole line is too wide; the name alone otherwise.
 */
export function guestSearchTitle(guest: Pick<GuestProfile, "guest_name" | "guest_company" | "guest_title">): string {
  const about = guestIntro(guest);
  const suffix = "｜课代表立正对谈";
  return fitTitle([
    about && `${guest.guest_name}：${about}${suffix}`,
    guest.guest_company && guest.guest_title && `${guest.guest_name}：${guest.guest_company}${suffix}`,
    `${guest.guest_name} · 课代表立正`,
  ]);
}

export function getGuestPageMeta(guest: GuestProfile, en = false): PageMeta & { alternates?: LanguageAlternate[]; locale?: string } {
  const latest = guest.introductions?.[0];
  const about = guestIntro(guest);
  const years = guestYears(guest);
  const lead = guest.primary_episode.title;
  // Who the guest is comes first: a result shows only the start of a description. The catalog's
  // line is an "about"; an introduction is labelled as the programme's own, with its year, so a
  // search result never presents either as a current job.
  const who = about ? `${guest.guest_name}：${about}。` : "";
  const subject = who ? "" : guest.guest_name;
  // One recording is often several videos (a full version, parts, clips), so the page counts videos.
  const programmes = guest.episode_count === 1
    ? `${subject}在「课代表立正」的对谈${years ? `（${years}）` : ""}：《${lead}》。`
    : `${subject}在「课代表立正」的对谈共${guest.episode_count}个视频${years ? `（${years}）` : ""}，包括《${lead}》。`;
  const quoted = latest ? `${latest.year ? `${latest.year}年` : ""}节目中的介绍：${latest.text}。` : "";
  // Whole sentences only: the introduction is left out when it does not fit, nothing is cut short.
  const core = `${who}${programmes}`;
  const description = quoted && columns(core + quoted) <= DESCRIPTION_COLUMNS ? core + quoted : core;

  return {
    title: guestSearchTitle(guest),
    description: interviews[guest.slug]?.description ?? description,
    canonical: guest.share_url,
    ...editionMeta(guest, en),
    ogImage: new URL(
      guest.primary_episode.thumbnailUrl || guest.thumbnail_url,
      SITE_URL
    ).href,
  };
}
