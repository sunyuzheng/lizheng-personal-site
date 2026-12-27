/**
 * Which programmes have a page of their own with the whole conversation in words, and where it lives.
 *
 * One recording, one address: /guests/<guest>/<date>, or /en/guests/<guest>/<date> when the guest has an
 * English page and spoke English. A short clip whose words are already in the full
 * recording gets no page; its link leads to the full one. The words come from content/transcripts/, the
 * reading copy that punctuate.py makes from Open Context.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { englishEditions, englishEpisode } from "../../shared/english-guests.ts";
import { guestDirectory, type GuestEpisode, type GuestProfile } from "../../shared/guest-data.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FOLDER = path.join(ROOT, "content", "transcripts");
/** Shorter than this is a clip (in letters, without marks). */
const CLIP = 2500;
/** A clip with nothing longer behind it still gets a page, but a very short one is not offered to search. */
const THIN = 900;

export type Line = [seconds: number, speaker: string, text: string];
export interface Transcript { id: string; language: string; transcript_quality: string; lines: Line[] }
export interface TranscriptPage {
  videoId: string;
  path: string;
  guest: GuestProfile;
  /** Everyone else in the conversation who has a page. */
  others: GuestProfile[];
  episode: GuestEpisode;
  transcript: Transcript;
  letters: number;
  /** The words are English. */
  spoken: "en" | "zh";
  /** The page around them is English too. */
  lang: "en" | "zh";
  /** The same conversation in the other language. */
  twin?: string;
  indexed: boolean;
}

const HAN = /\p{Script=Han}/u;
/** Captions' own language field is not reliable for conversations held in English; the words are. */
const spokenIn = (transcript: Transcript): "en" | "zh" => {
  const text = transcript.lines.map(line => line[2]).join(" ");
  return (text.match(/[A-Za-z]+/g)?.length ?? 0) > (text.match(new RegExp(HAN, "gu"))?.length ?? 0) ? "en" : "zh";
};
const read = (name: string): Transcript | undefined => {
  const file = path.join(FOLDER, `youtube-${name}.json`);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf-8")) as Transcript : undefined;
};

const bare = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "");

function shingles(text: string, size = 12): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i + size <= text.length; i++) out.add(text.slice(i, i + size));
  return out;
}

export function planTranscripts(): { pages: TranscriptPage[]; links: Record<string, string>; english: Record<string, string> } {
  const guests = guestDirectory();
  const owners = new Map<string, { episode: GuestEpisode; guests: GuestProfile[] }>();
  for (const guest of guests) {
    for (const episode of guest.episodes) {
      if (!episode.videoId) continue;
      const known = owners.get(episode.videoId);
      if (known) known.guests.push(guest);
      else owners.set(episode.videoId, { episode, guests: [guest] });
    }
  }

  const loaded = [...owners].flatMap(([videoId, { episode, guests: people }]) => {
    const transcript = read(videoId);
    if (!transcript) return [];
    const text = bare(transcript.lines.map(line => line[2]).join(""));
    // The pair has its own page (Leo & Mandy); otherwise the guest with the most programmes hosts it.
    const [guest, ...others] = [...people].sort((a, b) =>
      Number(b.entity_type === "group") - Number(a.entity_type === "group") ||
      b.episode_count - a.episode_count || a.slug.localeCompare(b.slug));
    return [{ videoId, episode, guest, others, transcript, text }];
  });

  const full = loaded.filter(item => item.text.length >= CLIP);
  // A clip may carry only the English half of a conversation captioned in both languages.
  const englishHalf = (videoId: string) => bare(read(`${videoId}.en`)?.lines.map(line => line[2]).join("") ?? "");
  const fullShingles = new Map(full.map(item => [item.videoId, shingles(item.text + englishHalf(item.videoId))]));
  const links: Record<string, string> = {};
  const covered = new Map<string, string>();
  for (const item of loaded) {
    if (item.text.length >= CLIP) continue;
    const mine = shingles(item.text);
    const whole = full.find(other => {
      if (![other.guest, ...other.others].some(guest => guest.slug === item.guest.slug)) return false;
      const theirs = fullShingles.get(other.videoId)!;
      let shared = 0;
      for (const piece of mine) if (theirs.has(piece)) shared++;
      return mine.size > 0 && shared / mine.size > 0.35;
    });
    if (whole) covered.set(item.videoId, whole.videoId);
  }

  const taken = new Set<string>();
  const english: Record<string, string> = {};
  const pages = loaded
    .filter(item => !covered.has(item.videoId))
    .sort((a, b) => b.text.length - a.text.length)
    .flatMap((item): TranscriptPage[] => {
      const spoken = spokenIn(item.transcript);
      const edition = englishEditions[item.guest.slug];
      // An English title over English words is an English page; so is anyone's who has an English edition.
      const lang = spoken === "en" && (edition || !HAN.test(item.episode.title)) ? "en" : "zh";
      const root = lang === "en" && edition ? "/en/guests" : "/guests";
      const day = (item.episode.publishedAt ?? "").slice(0, 10) || item.videoId.toLowerCase();
      let address = `${root}/${item.guest.slug}/${day}`;
      for (let n = 2; taken.has(address); n++) address = `${root}/${item.guest.slug}/${day}-${n}`;
      taken.add(address);
      links[item.videoId] = address;
      if (spoken === "en") english[item.videoId] = address;
      const page: TranscriptPage = {
        videoId: item.videoId, path: address, guest: item.guest, others: item.others,
        episode: lang === "en" ? englishEpisode(item.guest.slug, item.episode) : item.episode,
        transcript: item.transcript, letters: item.text.length, spoken, lang, indexed: item.text.length >= THIN,
      };
      // Captions in both languages (punctuate.py writes the English half beside the Chinese one).
      const other = edition && lang === "zh" ? read(`${item.videoId}.en`) : undefined;
      if (!other) return [page];
      const twin = `/en${address}`;
      english[item.videoId] = twin;
      return [{ ...page, twin }, {
        ...page, path: twin, twin: address, lang: "en", spoken: "en", transcript: other,
        episode: englishEpisode(item.guest.slug, item.episode),
        letters: bare(other.lines.map(line => line[2]).join("")).length,
      }];
    });
  for (const [clip, whole] of covered) {
    links[clip] = links[whole];
    if (english[whole]) english[clip] = english[whole];
  }
  return { pages, links, english };
}
