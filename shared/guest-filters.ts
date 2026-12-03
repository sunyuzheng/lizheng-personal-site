import type { GuestProfile } from "./guest-data";

/**
 * The shortcuts under the directory's search box: a company or a kind of work that several guests
 * share. A shortcut finds a guest by how the programmes introduced them (the profile line and the
 * introductions quoted from the transcripts), not by video titles, so "Meta" finds people who
 * worked there and not every video that mentions it.
 *
 * The counts are read from the catalog each time; a shortcut that finds fewer than MIN_GUESTS is
 * not shown, so the row keeps itself true as guests are added.
 */
export interface GuestFilter {
  key: string;
  label: { zh: string; en: string };
  /** Lower-case words; a Latin word matches whole (meta, not metadata), a Chinese one anywhere. */
  words: readonly string[];
}

export const GUEST_FILTERS: readonly GuestFilter[] = [
  { key: "openai", label: { zh: "OpenAI", en: "OpenAI" }, words: ["openai"] },
  { key: "anthropic", label: { zh: "Anthropic", en: "Anthropic" }, words: ["anthropic"] },
  { key: "meta", label: { zh: "Meta", en: "Meta" }, words: ["meta", "facebook", "instagram"] },
  { key: "google", label: { zh: "Google", en: "Google" }, words: ["google", "谷歌", "deepmind"] },
  { key: "amazon", label: { zh: "Amazon", en: "Amazon" }, words: ["amazon", "亚马逊", "aws"] },
  { key: "microsoft", label: { zh: "Microsoft", en: "Microsoft" }, words: ["microsoft", "微软"] },
  { key: "tencent", label: { zh: "腾讯", en: "Tencent" }, words: ["腾讯", "tencent"] },
  { key: "bytedance", label: { zh: "字节", en: "ByteDance" }, words: ["字节", "bytedance", "tiktok", "抖音"] },
  { key: "founder", label: { zh: "创始人", en: "Founders" }, words: ["创始人", "founder", "ceo"] },
  { key: "investor", label: { zh: "投资", en: "Investors" }, words: ["投资", "investor", "vc", "venture", "基金"] },
  { key: "professor", label: { zh: "教授", en: "Professors" }, words: ["教授", "professor"] },
];

const MIN_GUESTS = 3;
const HAN = /\p{Script=Han}/u;

function escape(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

const patterns = new Map(
  GUEST_FILTERS.map(filter => [
    filter.key,
    filter.words.map(word => (HAN.test(word) ? word : new RegExp(`(?<![a-z0-9])${escape(word)}(?![a-z])`, "u"))),
  ])
);

function introducedAs(guest: Pick<GuestProfile, "guest_company" | "guest_title" | "introductions">): string {
  return [guest.guest_company, guest.guest_title, ...(guest.introductions || []).map(item => item.text)]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();
}

export function guestMatchesFilter(guest: GuestProfile, key: string): boolean {
  const words = patterns.get(key);
  if (!words) return true;
  const text = introducedAs(guest);
  return words.some(word => (typeof word === "string" ? text.includes(word) : word.test(text)));
}

/** The shortcuts worth showing for these guests, each with how many it finds. */
export function guestFilters(guests: readonly GuestProfile[]): Array<GuestFilter & { count: number }> {
  return GUEST_FILTERS.map(filter => ({ ...filter, count: guests.filter(guest => guestMatchesFilter(guest, filter.key)).length }))
    .filter(filter => filter.count >= MIN_GUESTS);
}
