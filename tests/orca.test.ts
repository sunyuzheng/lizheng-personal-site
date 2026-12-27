import { describe, expect, it } from "vitest";
import { guestDirectory, getGuestPageMeta } from "../shared/guest-data";
import { chapterSource, findGuestChapters } from "../shared/guest-chapters";
import {
  englishChapters,
  englishLiang,
  liang,
  liangNotes,
} from "../shared/orca";
import { guestQueryMatch } from "../shared/guest-search";
import {
  followsReaderLanguage,
  withLanguage,
} from "../client/src/lib/language-url";

const zh = guestDirectory().find(g => g.slug === liang)!;
const en = englishLiang(zh);
describe("Orca interviews", () => {
  it("keeps English, Mandarin and timestamp citations on the intended cut", () => {
    for (const [id, labels] of Object.entries(englishChapters)) {
      const source = zh.episodes.find(e => e.videoId === id)!;
      const edited = en.episodes.find(e => e.videoId === id)!;
      expect(source.notes!.chapters.map(c => c.time)).toEqual(
        Object.keys(labels)
      );
      expect(edited.notes!.chapters.map(c => c.title)).toEqual(
        Object.values(labels)
      );
      expect(source.notes!.chapters.map(c => c.seconds)).toEqual(
        edited.notes!.chapters.map(c => c.seconds)
      );
    }
    for (const n of liangNotes)
      expect(
        zh.episodes
          .find(x => x.videoId === n.video)
          ?.notes?.chapters.some(c => c.seconds === n.at)
      ).toBe(true);
    const [{ episode, chapters }] = findGuestChapters(en, "six top priorities");
    expect(chapterSource(en, episode, chapters[0], "en")).toContain(
      "/en/guests/jinjing-liang#video-7Vp_IgXA4QU-at-1785s"
    );
    expect(guestQueryMatch(zh, "Jinjing Liang Lovecast")?.target).toBe(
      "note-founder"
    );
    expect(guestQueryMatch(zh, "梁津晶 优先级")?.target).toBe(
      "video-7Vp_IgXA4QU-at-1785s"
    );
  });
  it("uses self-canonicals, reciprocal alternates and stable chapter IDs", () => {
    const a = getGuestPageMeta(zh),
      b = getGuestPageMeta(en, true);
    expect(a.alternates).toEqual(b.alternates);
    expect(a.alternates?.map(e => e.href)).toEqual([
      b.canonical,
      a.canonical,
      a.canonical,
    ]);
    const route = "/guests/jinjing-liang";
    expect(b.canonical).toBe("https://www.lizheng.ai/en" + route);
    expect(followsReaderLanguage(route)).toBe(false);
    expect(followsReaderLanguage("/guests/howie-xu")).toBe(true);
    expect(withLanguage(route + "#note-review", "en")).toBe(
      "/en" + route + "#note-review"
    );
    expect(withLanguage("/en" + route, "zh")).toBe(route);
    expect(withLanguage("/guests/tian-yuandong", "en")).toBe(
      "/guests/tian-yuandong"
    );
  });
});
