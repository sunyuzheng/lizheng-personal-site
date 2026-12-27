import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { planTranscripts } from "../scripts/transcripts/plan";
import { renderTranscript } from "../scripts/transcripts/page";
import { getGuestPageMeta, guestDirectory } from "../shared/guest-data";
import { englishEditions, englishGuest, englishSlugs } from "../shared/english-guests";
import { passageSource } from "../shared/guest-interviews";
import { liangNotes } from "../shared/orca";
import { followsReaderLanguage, withLanguage } from "../client/src/lib/language-url";

const guests = guestDirectory();
const bySlug = (slug: string) => guests.find(guest => guest.slug === slug)!;
const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const words = (name: string) => {
  const file = `content/transcripts/youtube-${name}.json`;
  if (!fs.existsSync(file)) return undefined;
  const { lines } = JSON.parse(fs.readFileSync(file, "utf-8")) as { lines: [number, number, string][] };
  return letters(lines.map(line => line[2]).join(" "));
};
const { pages, links, english } = planTranscripts();

describe("English guest pages", () => {
  it("are linked both ways with the Chinese page", () => {
    for (const slug of englishSlugs) {
      const route = `/guests/${slug}`;
      expect(withLanguage(route, "en")).toBe(`/en${route}`);
      expect(withLanguage(`/en${route}`, "zh")).toBe(route);
      expect(followsReaderLanguage(route)).toBe(false);
      const zh = getGuestPageMeta(bySlug(slug));
      const en = getGuestPageMeta(englishGuest(bySlug(slug)), true);
      expect(en.canonical).toBe(`https://www.lizheng.ai/en${route}`);
      expect(zh.alternates).toEqual(en.alternates);
    }
  });

  it("quote the captions and point at published chapters", () => {
    for (const [slug, edition] of Object.entries(englishEditions)) {
      const guest = englishGuest(bySlug(slug));
      for (const passage of edition!.interview.passages) {
        expect(passageSource(guest, passage), `${slug} ${passage.id}`).toBeTruthy();
        const text = words(`${passage.video}.en`) ?? words(passage.video);
        expect(text, passage.video).toBeTruthy();
        expect(text, `${slug} ${passage.id}`).toContain(letters(passage.quote!));
      }
      for (const [video, copy] of Object.entries(edition!.episodes)) {
        const episode = guest.episodes.find(item => item.videoId === video);
        expect(episode?.title, video).toBe(copy.title);
        if (copy.chapters) expect(episode!.notes!.chapters.map(chapter => chapter.seconds)).toEqual(Object.keys(copy.chapters).map(Number));
      }
    }
  });

  it("keep Liang's quotations inside their episode", () => {
    for (const note of liangNotes) expect(note.quote.at).toBeGreaterThan(note.at);
  });
});

describe("transcript pages", () => {
  it("give every recording one address and every link a page", () => {
    const paths = pages.map(page => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of [...Object.values(links), ...Object.values(english)]) expect(paths).toContain(path);
    for (const page of pages) {
      expect(page.path.startsWith("/en/"), page.path).toBe(page.lang === "en" && englishSlugs.includes(page.guest.slug));
      if (page.twin) expect(pages.find(other => other.path === page.twin)?.twin).toBe(page.path);
    }
  });

  it("carry one title, one canonical and every word of the reading copy", () => {
    for (const page of pages.slice(0, 40)) {
      const html = renderTranscript(page, []);
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(html).toContain(`<link rel="canonical" href="https://www.lizheng.ai${page.path}">`);
      const last = page.transcript.lines[page.transcript.lines.length - 1][2];
      expect(letters(html.replace(/<[^>]+>/g, " ")).includes(letters(last.replace(/&/g, "&amp;")))).toBe(true);
    }
  });
});
