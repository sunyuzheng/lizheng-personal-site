import type { GuestProfile } from "./guest-data";
import { chapterId } from "./guest-chapters";
import { liang, liangNotes, orcaTopic } from "./orca";
import { interviews } from "./guest-interviews";
import { features, highlights } from "./guest-discovery";
import { listen } from "./library/listen";

const HAN = /[㐀-鿿]/u;
const normalize = (value: string) => value.normalize("NFKC").toLowerCase();
const escape = (value: string) => value.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");

export type GuestMatch = { target?: string; title?: string };

/** A person plus a question should lead to the matching chapter, not just
 * to the first episode. Do not combine words from unrelated interviews. */
export function guestQueryMatch(
  guest: GuestProfile,
  query: string
): GuestMatch | undefined {
  const words = normalize(query).trim().split(/\s+/u).filter(Boolean);
  if (!words.length) return {};
  const fields = [
    guest.guest_name,
    guest.guest_en_name,
    ...(guest.aliases || []),
    ...(guest.search_names || []),
    guest.guest_company,
    guest.guest_title,
  ]
    .filter(Boolean)
    .map(normalize);
  const matches = words.map(word => {
    const pattern = HAN.test(word)
      ? null
      : new RegExp("(?<![a-z0-9])" + escape(word), "u");
    return (text: string) =>
      pattern ? pattern.test(text) : text.includes(word);
  });
  const terms = matches.filter(test => !fields.some(test));
  if (!terms.length) return {};
  const introductions = guest.introductions?.slice(0, 4) ?? [];
  const bio = introductions.find(i =>
    terms.every(test => test(normalize(i.text)))
  );
  if (bio) return { title: bio.text, target: "guest-introductions" };
  const subject = terms.filter(
    test => !introductions.some(i => test(normalize(i.text)))
  );
  if (!subject.length) return {};
  const covers = (text: string) =>
    subject.every(test =>
      test(
        normalize(text).replace(
          /(?<=\p{Script=Han})\s+|\s+(?=\p{Script=Han})/gu,
          ""
        )
      )
    );
  for (const episode of guest.episodes) {
    const hit = episode.notes?.chapters.find(c => covers(c.title));
    if (hit)
      return {
        target: chapterId(episode, hit),
        title: hit.time + "　" + hit.title,
      };
  }
  for (const episode of guest.episodes) {
    if (covers(episode.title))
      return {
        target: episode.videoId ? "video-" + episode.videoId : undefined,
        title: episode.title,
      };
    const hit = episode.notes?.chapters.find(c =>
      covers(episode.title + " " + c.title)
    );
    if (hit)
      return {
        target: chapterId(episode, hit),
        title: hit.time + "　" + hit.title,
      };
  }
  if (guest.slug === liang) {
    const part = liangNotes.find(n => covers(n.zh.join(" ")) || covers(n.en.join(" ")));
    if (part) return { target: "note-" + part.id, title: part.zh[0] };
    if (covers(guest.guest_bio || "") || covers(guest.guest_bio_en || ""))
      return { target: "guest-profile", title: guest.guest_bio };
    if (covers(orcaTopic.en.title) || covers(orcaTopic.zh.intro))
      return { target: "guest-feature", title: orcaTopic.zh.title };
  }
  const interview = interviews[guest.slug];
  if (interview) {
    const passage = interview.passages.find(p =>
      covers([p.title, p.listen, p.quote, ...p.paragraphs].join(" "))
    );
    if (passage) return { target: "note-" + passage.id, title: passage.title };
    if (covers(interview.note))
      return { target: "guest-profile", title: interview.note };
    if (covers(interview.intro))
      return { target: "guest-feature", title: interview.title };
  }
  const feature = features[guest.slug];
  if (feature && covers(feature.title))
    return { target: "guest-feature", title: feature.title };
  const question = highlights[guest.slug]?.question;
  if (question && covers(question)) {
    const { video, seconds } = highlights[guest.slug];
    const episode = guest.episodes.find(e => e.videoId === video);
    const chapter = episode?.notes?.chapters.find(c => c.seconds === seconds);
    if (episode && chapter)
      return { target: chapterId(episode, chapter), title: question };
  }
  const guide = listen[guest.slug];
  if (guide && covers(guide)) return { target: "guest-guide", title: guide };
}

export function guestMatchesQuery(guest: GuestProfile, query: string): boolean {
  return !!guestQueryMatch(guest, query);
}
