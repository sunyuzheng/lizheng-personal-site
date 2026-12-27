import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CopySource,
  EpisodeNotesBlock,
  GuestChapterSearch,
  GuestHashTarget,
  searchableChapterCount,
} from "../client/src/components/guests/GuestChapters";
import {
  chapterId,
  chapterSource,
  findGuestChapters,
} from "../shared/guest-chapters";
import type { GuestEpisode, GuestProfile } from "../shared/guest-data";

const notes = {
  summary: ["第一段\n第二行", "完整简介的末段。"],
  chapters: [
    { seconds: 0, time: "00:00", title: "开场" },
    { seconds: 700, time: "11:40", title: "如何做 AI 产品" },
    { seconds: 3610, time: "1:00:10", title: "AI 评测" },
  ],
};
const episodes: GuestEpisode[] = [
  "产品设计",
  "AI 投资",
  "Data infrastructure",
  "第四期",
  "第五期",
].map((title, index) => ({
  title,
  index,
  isPrimary: index === 0,
  videoId: `a_1-bcdefg${index}`,
  sourceType: "youtube",
  url: `https://www.youtube.com/watch?v=a_1-bcdefg${index}`,
  thumbnailUrl: "",
  publishedAt: "2025-12-18T07:00:00Z",
  notes: index ? undefined : notes,
}));
const guest = {
  slug: "example",
  guest_name: "嘉宾",
  guest_en_name: "Guest",
  share_url: "https://www.lizheng.ai/guests/example",
  episodes,
} as GuestProfile;

describe("guest chapter search", () => {
  it("starts at five episodes and requires at least one chapter", () => {
    expect(searchableChapterCount(guest)).toBe(3);
    for (const ineligible of [
      { ...guest, episodes: episodes.slice(0, 4) },
      { ...guest, episodes: episodes.map(e => ({ ...e, notes: undefined })) },
    ]) {
      expect(searchableChapterCount(ineligible)).toBe(0);
      expect(
        renderToStaticMarkup(
          <GuestChapterSearch guest={ineligible} lang="zh" />
        )
      ).toBe("");
    }
  });

  it("groups hits, matches full-width characters and includes titles without notes", () => {
    expect(findGuestChapters(guest, "  ａＩ ")).toEqual([
      { episode: episodes[0], chapters: notes.chapters.slice(1) },
      { episode: episodes[1], chapters: [] },
    ]);
    expect(findGuestChapters(guest, "设计")).toEqual([
      { episode: episodes[0], chapters: [] },
    ]);
    expect(findGuestChapters(guest, "ai产品")).toEqual([
      { episode: episodes[0], chapters: [notes.chapters[1]] },
    ]);
  });

  it("requires every term within one episode and one chapter", () => {
    expect(findGuestChapters(guest, "设计 评测")).toEqual([
      { episode: episodes[0], chapters: [notes.chapters[2]] },
    ]);
    expect(findGuestChapters(guest, "开场 评测")).toEqual([]);
    expect(findGuestChapters(guest, "投资 评测")).toEqual([]);
    expect(findGuestChapters(guest, "　")).toEqual([]);
  });

  it("prerenders the search controls and hash helper without a browser", () => {
    const html = renderToStaticMarkup(
      <>
        <GuestHashTarget slug={guest.slug} />
        <GuestChapterSearch guest={guest} lang="en" />
        <CopySource text="custom source" lang="en" />
      </>
    );
    expect(html).toContain('id="find-chapters"');
    expect(html).toContain("Search episodes and chapters");
    expect(html).toContain("Copy source");
    expect(html).not.toContain("custom source");
  });
});

describe("guest chapter sources", () => {
  const episode = episodes[0];
  it("preserves the summary, direct links and a unique stable target for each chapter", () => {
    const html = renderToStaticMarkup(
      <EpisodeNotesBlock
        guest={guest}
        episode={episode}
        notes={notes}
        lang="zh"
      />
    );
    expect(html).toContain("第一段");
    expect(html).toContain("<br/>第二行");
    expect(html).toContain("完整简介的末段。");
    expect(html).toContain("<details><summary>");
    expect(html).toContain('aria-label="章节"');
    expect(html).toContain(`href="${episode.url}&amp;t=3610s"`);
    expect(html.match(/复制出处/g)).toHaveLength(notes.chapters.length);
    for (const chapter of notes.chapters) {
      expect(html.split(`id="${chapterId(episode, chapter)}"`)).toHaveLength(2);
    }
  });

  it("copies the canonical guest page and the original video URL at the same time", () => {
    expect(chapterSource(guest, episode, notes.chapters[2], "zh")).toBe(
      [
        "嘉宾 · 产品设计 · 2025-12-18",
        "1:00:10 AI 评测",
        "https://www.lizheng.ai/guests/example#video-a_1-bcdefg0-at-3610s",
        "https://www.youtube.com/watch?v=a_1-bcdefg0&t=3610s",
      ].join("\n")
    );
    const opening = chapterSource(guest, episode, notes.chapters[0], "en");
    expect(opening).toMatch(/^Guest · /);
    expect(opening).toContain("#video-a_1-bcdefg0-at-0s");
    expect(opening.endsWith(episode.url)).toBe(true);
  });
});
