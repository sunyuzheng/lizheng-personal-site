import { describe, expect, it } from "vitest";
import { askCorpusFigures, askCorpusLine, type AskCorpus } from "../shared/ask-corpus";
import { acceptCorpus, mayRewriteCorpus } from "../scripts/sync-ask-corpus";
import { HOME_COPY } from "../client/src/components/home/content";

const corpus: AskCorpus = { zi: 9264767, talks: 258, conversations: 420, articles: 257, firstYear: 2020 };
const counts = (over: Record<string, unknown> = {}) => ({
  counts: {
    corpus_zi: 9264767,
    yuzheng_solo_transcripts: 258,
    guest_sources: 420,
    yuzheng_articles: 257,
    corpus_first_year: 2020,
    ...over,
  },
});

describe("how much 问问立正 answers from, as the homepage says it", () => {
  it("rounds down, so the figures stay true while the material grows", () => {
    expect(askCorpusFigures(corpus).zh).toEqual({ since: "2020年", spoken: "670多期", articles: "250多篇", zi: "920多万字" });
    expect(askCorpusFigures(corpus).en).toEqual({ since: "2020", spoken: "670+", articles: "250+", zi: "9.2 million" });
  });

  it("drops 多 from a round count", () => {
    expect(askCorpusFigures({ ...corpus, talks: 260, articles: 260, zi: 9300000 }).zh).toMatchObject({
      spoken: "680期",
      articles: "260篇",
      zi: "930万字",
    });
  });

  it("writes one sentence in each language", () => {
    expect(askCorpusLine("zh", corpus)).toBe("2020年到现在的670多期视频和对谈、250多篇文章，原文共920多万字");
    expect(askCorpusLine("en", corpus)).toBe(
      "670+ videos and conversations and 250+ essays since 2020, 9.2 million Chinese characters of original text"
    );
  });

  it("is said under the homepage's question box", () => {
    expect(HOME_COPY.zh.ask.body).toContain(askCorpusLine("zh"));
    expect(HOME_COPY.en.ask.body).toContain(askCorpusLine("en"));
  });
});

describe("reading the counts from the answer service", () => {
  it("takes the service's counts", () => {
    expect(acceptCorpus(corpus, counts({ corpus_zi: 9400000, yuzheng_articles: 262 }))).toEqual({
      corpus: { ...corpus, zi: 9400000, articles: 262 },
    });
  });

  it("lets a count go down when material is withdrawn", () => {
    expect(acceptCorpus(corpus, counts({ guest_sources: 410 }))).toEqual({ corpus: { ...corpus, conversations: 410 } });
  });

  it("keeps the committed counts when one is missing or far off", () => {
    expect(acceptCorpus(corpus, {})).toHaveProperty("reason");
    expect(acceptCorpus(corpus, counts({ corpus_zi: "9264767" }))).toHaveProperty("reason");
    expect(acceptCorpus(corpus, counts({ yuzheng_articles: 0 }))).toHaveProperty("reason");
    expect(acceptCorpus(corpus, counts({ corpus_zi: 926 }))).toHaveProperty("reason");
    expect(acceptCorpus(corpus, counts({ guest_sources: 4200 }))).toHaveProperty("reason");
    expect(acceptCorpus(corpus, counts({ corpus_first_year: 2023 }))).toHaveProperty("reason");
  });

  it("rewrites the file on a deploy, never in other CI, and locally only when a figure changes", () => {
    const more = { ...corpus, zi: corpus.zi + 500 };
    const next = { ...corpus, zi: 9300000 };
    expect(mayRewriteCorpus({ VERCEL: "1" }, corpus, more)).toBe(true);
    expect(mayRewriteCorpus({ CI: "true" }, corpus, next)).toBe(false);
    expect(mayRewriteCorpus({}, corpus, more)).toBe(false);
    expect(mayRewriteCorpus({}, corpus, next)).toBe(true);
  });
});
