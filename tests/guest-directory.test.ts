import { describe, expect, it } from "vitest";
import { guestCatalog } from "../shared/guest-catalog-snapshot";
import { guestDirectory, guestLatestDate, guestNeighbours, guestsByYear, guestsNewestFirst, type GuestProfile } from "../shared/guest-data";
import { chapterUrl, episodeNotes } from "../shared/guest-episode-notes";
import { GUEST_FILTERS, guestFilters, guestMatchesFilter } from "../shared/guest-filters";

const DESCRIPTION = [
  "完整版36分钟：https://youtu.be/abcdefghijk",
  "",
  "第一段：这期聊了什么。",
  "",
  "第二段，带一组问题：\n• 问题一？\n• 问题二？",
  "",
  "────────────────",
  "嘉宾 / Guest：某人\n创始人 @ 某公司\n更多嘉宾访谈：https://www.lizheng.ai/guests",
  "────────────────",
  "",
  "章节",
  "00:00 开场",
  "08:44 第一个问题",
  "1:02:10 最后一个问题",
  "",
  "这段在提示之后，不算这期聊了什么。",
  "",
  "不怕AI天天变，就来超线性学院：https://www.superlinear.academy/community",
].join("\n");

describe("what a programme's description says it covers", () => {
  it("reads the paragraphs about the conversation and the chapters with their moments", () => {
    const notes = episodeNotes(DESCRIPTION);
    expect(notes?.summary).toEqual(["第一段：这期聊了什么。", "第二段，带一组问题：\n• 问题一？\n• 问题二？"]);
    expect(notes?.chapters).toEqual([
      { seconds: 0, time: "00:00", title: "开场" },
      { seconds: 524, time: "08:44", title: "第一个问题" },
      { seconds: 3730, time: "1:02:10", title: "最后一个问题" },
    ]);
  });

  it("leaves a description alone unless it lists chapters whose times run forward", () => {
    expect(episodeNotes(undefined)).toBeNull();
    expect(episodeNotes("")).toBeNull();
    expect(episodeNotes("会员专属档里：\n1. 有很多深度视频\n\n点Join按钮加入：https://example.org/join")).toBeNull();
    expect(episodeNotes("一段话。\n\n00:00 开场\n05:00 中段")).toBeNull();
    expect(episodeNotes("日程\n10:00 签到\n09:00 早餐\n11:00 开场")).toBeNull();
  });

  it("opens a YouTube video at the chapter's moment and leaves other addresses as they are", () => {
    expect(chapterUrl("https://www.youtube.com/watch?v=abcdefghijk", 524)).toBe("https://www.youtube.com/watch?v=abcdefghijk&t=524s");
    expect(chapterUrl("https://www.youtube.com/watch?v=abcdefghijk", 0)).toBe("https://www.youtube.com/watch?v=abcdefghijk");
    expect(chapterUrl("https://www.superlinear.academy/c/x/y", 524)).toBe("https://www.superlinear.academy/c/x/y");
  });

  it("finds notes in the catalog's descriptions and puts them on the guests' programmes", () => {
    const read = guestCatalog.sources.filter(source => episodeNotes(source.description));
    expect(read.length).toBeGreaterThanOrEqual(9);
    for (const source of read) {
      const notes = episodeNotes(source.description)!;
      // A paragraph that reached the page is about the conversation: no link, no rule, no sign-off.
      for (const paragraph of notes.summary) expect(paragraph).not.toMatch(/https?:\/\/|─|不怕AI天天变/u);
      expect(notes.summary.length).toBeGreaterThan(0);
    }
    const withNotes = guestDirectory().flatMap(guest => guest.episodes.filter(episode => episode.notes));
    expect(new Set(withNotes.map(episode => episode.url)).size).toBe(read.length);
  });
});

describe("the directory by year", () => {
  const guests = guestDirectory();

  it("puts every guest once, under the year of their newest programme, newest first", () => {
    const years = guestsByYear(guests);
    expect(years.flatMap(group => group.guests).length).toBe(guests.length);
    expect(new Set(years.flatMap(group => group.guests.map(guest => guest.slug))).size).toBe(guests.length);
    const dated = years.map(group => group.year).filter((year): year is number => year !== null);
    expect(dated).toEqual([...dated].sort((a, b) => b - a));
    for (const group of years) for (const guest of group.guests) expect(guest.last_year ?? null).toBe(group.year);
    const order = guestsNewestFirst(guests).map(guestLatestDate);
    expect(order).toEqual([...order].sort((a, b) => b.localeCompare(a)));
  });

  it("names the guests on either side of a guest", () => {
    const ordered = guestsNewestFirst(guests);
    expect(guestNeighbours(guests, ordered[0].slug)).toEqual({ newer: undefined, older: ordered[1] });
    expect(guestNeighbours(guests, ordered[5].slug)).toEqual({ newer: ordered[4], older: ordered[6] });
    expect(guestNeighbours(guests, ordered[ordered.length - 1].slug)).toEqual({ newer: ordered[ordered.length - 2], older: undefined });
    expect(guestNeighbours(guests, "no-such-guest")).toEqual({});
  });
});

describe("the shortcuts under the search box", () => {
  const guests = guestDirectory();
  const person = (fields: Partial<GuestProfile>) => ({ guest_company: "", guest_title: "", ...fields }) as GuestProfile;

  it("matches a Latin word whole and a Chinese word anywhere, in the profile line and the introductions", () => {
    expect(guestMatchesFilter(person({ guest_company: "Meta" }), "meta")).toBe(true);
    expect(guestMatchesFilter(person({ guest_title: "Ex-Facebook engineer" }), "meta")).toBe(true);
    expect(guestMatchesFilter(person({ guest_title: "Metadata platform lead" }), "meta")).toBe(false);
    expect(guestMatchesFilter(person({ guest_title: "前腾讯副总监" }), "tencent")).toBe(true);
    expect(guestMatchesFilter(person({ introductions: [{ text: "在OpenAI做研究", quote: "", url: "", title: "", source_id: "" }] as never }), "openai")).toBe(true);
    expect(guestMatchesFilter(person({ guest_title: "Service engineer" }), "investor")).toBe(false);
  });

  it("shows only shortcuts that find several guests, with the number each finds", () => {
    const shown = guestFilters(guests);
    expect(shown.length).toBeGreaterThanOrEqual(6);
    for (const item of shown) {
      expect(item.count).toBeGreaterThanOrEqual(3);
      expect(item.count).toBe(guests.filter(guest => guestMatchesFilter(guest, item.key)).length);
    }
    expect(new Set(GUEST_FILTERS.map(item => item.key)).size).toBe(GUEST_FILTERS.length);
  });
});
