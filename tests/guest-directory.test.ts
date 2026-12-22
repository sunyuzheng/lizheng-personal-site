import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HOME_COPY } from "../client/src/components/home/content";
import { KEY_GUESTS, guestStill } from "../shared/guest-cards";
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

  it("reads an older description: links first, chapters in the middle, addresses without a scheme", () => {
    const older = [
      "完整版56分钟：https://youtu.be/abcdefghijk",
      "",
      "课程主页：ai-builders.com",
      "会员频道3美元一个月：www.superlinear.academy",
      "",
      "YouTube 章节",
      "00:00 简介",
      "03:26 嘉宾自我介绍",
      "21:44 为什么大语言模型能工作",
      "",
      "内容介绍:",
      "本期访谈邀请了哥伦比亚大学教授、Arklex.ai创始人俞舟（https://example.org/zhou ）。",
      "",
      "核心亮点提炼：",
      "",
      "嘉宾背景： 俞舟教授有很深的NLP研究背景。",
      "**NLP未死论**： 大模型推动了这个领域。",
      "* 研究的多样性： 不只是提出新算法。",
      "",
      "你还会听到：",
      "",
      "嘉宾：",
      "俞舟：哥伦比亚大学教授",
      "",
      "这段在嘉宾之后，不算这期聊了什么。",
      "",
      "在App Store搜索Superlinear Academy",
    ].join("\n");
    expect(episodeNotes(older)?.summary).toEqual([
      "本期访谈邀请了哥伦比亚大学教授、Arklex.ai创始人俞舟。",
      "核心亮点提炼：",
      "嘉宾背景： 俞舟教授有很深的NLP研究背景。\nNLP未死论： 大模型推动了这个领域。\n- 研究的多样性： 不只是提出新算法。",
    ]);
  });

  it("tells a sentence about the guest from the guests' block, and stops at a paragraph that gives a link", () => {
    const chapters = ["00:00 开场", "05:00 中段", "10:00 结尾"];
    const sentence = [
      "嘉宾Riley在不到两年内，完成了三次转岗。",
      "",
      "11月5–6日，他会在上海做演讲。官网：https://example.org/shanghai 购票：https://example.org/tickets",
      "",
      "嘉宾 / Guest：Riley Shu",
      "",
      ...chapters,
    ].join("\n");
    expect(episodeNotes(sentence)?.summary).toEqual(["嘉宾Riley在不到两年内，完成了三次转岗。"]);

    const withBio = ["这期聊了什么。", "", "嘉宾：郑昌熙（Changxi Zheng）", "哥伦比亚大学计算机科学教授；录制时在World Labs全职工作。", "", "章节：", ...chapters].join("\n");
    expect(episodeNotes(withBio)?.summary).toEqual(["这期聊了什么。"]);

    const english = ["What the conversation covers.", "", "Guest: Jared Diamond, author", "", "Chapters:", "00:00 Opening", "05:00 Middle", "10:00 End"].join("\n");
    expect(episodeNotes(english)?.summary).toEqual(["What the conversation covers."]);
  });

  it("reads paragraphs set one to a line, and stops at a label that has no empty line before it", () => {
    const first = "如果钱已经够了，我们仍然放不下成功，真正驱动我们的可能也不是钱，这是第一段要说的事情。";
    const second = "这两个看似很远的问题，在这场对话里被串到了一起，第二段把它讲开，一直讲到人的不甘从哪里来。";
    const text = [
      "完整版+文字解读：https://example.org/full",
      "",
      first,
      second,
      "嘉宾：",
      "王路：学者、作者。",
      "章节：",
      "00:00 开场",
      "05:00 中段",
      "10:00 结尾",
    ].join("\n");
    expect(episodeNotes(text)?.summary).toEqual([first, second]);
  });

  it("leaves out a discount code, somebody's contact and a heading that stands alone over the opening", () => {
    const chapters = ["章节：", "00:00 开场", "05:00 中段", "10:00 结尾"];
    const coded = [
      "【课程信息】",
      "https://example.org/course?promo_code=abc",
      "课代表专属半价折扣码：KE-DAI-BIAO",
      "",
      "目前有效的折扣码是：leverage",
      "",
      "66分钟完整版：https://youtu.be/abcdefghijk",
      "",
      "AI 时代，我们还需要刷题吗？",
      "",
      ...chapters,
    ].join("\n");
    expect(episodeNotes(coded)?.summary).toEqual(["AI 时代，我们还需要刷题吗？"]);

    const contact = ["这期聊了什么。", "", "感兴趣的话，可以加团队负责人微信：someone-id", "", "投递邮箱：someone@example.org", "", ...chapters].join("\n");
    expect(episodeNotes(contact)?.summary).toEqual(["这期聊了什么。"]);

    const headed = ["摘抄与阐述", "", "“我不以工作时间长为荣。”", "聪明工作，而不是长时间工作。", "", ...chapters].join("\n");
    expect(episodeNotes(headed)?.summary).toEqual(["“我不以工作时间长为荣。”\n聪明工作，而不是长时间工作。"]);
    // A short opening that is a sentence is the description's own hook and stays.
    const hooked = ["你确定自己真的理解A/B实验吗？", "", "如果我告诉你，教科书里的很多知识在工业界是错的，你会怎么想？", "", ...chapters].join("\n");
    expect(episodeNotes(hooked)?.summary[0]).toBe("你确定自己真的理解A/B实验吗？");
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
      // A paragraph that reached the page is about the conversation: no link, no rule, no sign-off,
      // none of the membership notices older descriptions open with, no bold asterisks.
      for (const paragraph of notes.summary) expect(paragraph).not.toMatch(/https?:\/\/|www\.|─|\*\*|不怕AI天天变|美元一个月|App Store/u);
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

describe("the first row and the cards that show a still", () => {
  const guests = guestDirectory();

  it("opens with the first four faces of the homepage, all of them in the directory", () => {
    for (const slug of KEY_GUESTS) expect(guests.some(guest => guest.slug === slug), slug).toBe(true);
    for (const lang of ["zh", "en"] as const) {
      expect(HOME_COPY[lang].talks.guests.slice(0, KEY_GUESTS.length).map(guest => guest.slug)).toEqual([...KEY_GUESTS]);
    }
  });

  it("has the picture on disk for a card that does not show its cover", () => {
    const stills = guests.flatMap(guest => guestStill(guest.slug) ?? []);
    expect(stills).toHaveLength(2);
    for (const still of stills) expect(existsSync(`client/public${still}`), still).toBe(true);
    expect(guestStill("constructor")).toBeUndefined();
  });
});
