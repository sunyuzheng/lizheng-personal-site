import {
  ASK_CORPUS_ARTICLES,
  ASK_CORPUS_CONVERSATIONS,
  ASK_CORPUS_FIRST_YEAR,
  ASK_CORPUS_TALKS,
  ASK_CORPUS_ZI,
} from "./ask-corpus.generated";

/*
 * How much material 问问立正 answers from, as the homepage says it under the question box
 * (立正, 2026-12-03: 「这段说明也应该讲，说是依据多少的材料，让大家对“厉害”有一个直观感受」).
 *
 * The numbers are the answer service's own (`counts` in /api/meta, computed when its release is
 * built), the same ones ask.lizheng.ai shows; `pnpm build` reads them first
 * (scripts/sync-ask-corpus.ts), so they follow the material as it grows:
 *   zi             corpus_zi: 字数 of the original texts (articles, talks, conversations)
 *   talks          yuzheng_solo_transcripts: videos where he alone speaks, with full text
 *   conversations  guest_sources: programmes with guests
 *   articles       yuzheng_articles
 * Which of the service's counts to show, and that they are rounded down, was chosen in carrying
 * that out. Only numbers, no adjectives: the rule ask.lizheng.ai follows since 2026-10-15
 * (say how much, and let readers draw the conclusion).
 */
export interface AskCorpus {
  zi: number;
  talks: number;
  conversations: number;
  articles: number;
  firstYear: number;
}

export const ASK_CORPUS: AskCorpus = {
  zi: ASK_CORPUS_ZI,
  talks: ASK_CORPUS_TALKS,
  conversations: ASK_CORPUS_CONVERSATIONS,
  articles: ASK_CORPUS_ARTICLES,
  firstYear: ASK_CORPUS_FIRST_YEAR,
};

/** 678 → "670多"; 680 → "680": a figure that stays true while the material grows. */
const zhOver = (count: number) =>
  `${Math.floor(count / 10) * 10}${count % 10 === 0 ? "" : "多"}`;

/** 678 → "670+". */
const enOver = (count: number) => `${Math.floor(count / 10) * 10}+`;

/** The figures as the pages write them. A build rewrites the committed counts when any of these changes. */
export function askCorpusFigures(corpus: AskCorpus = ASK_CORPUS) {
  const spoken = corpus.talks + corpus.conversations;
  return {
    zh: {
      since: `${corpus.firstYear}年`,
      spoken: `${zhOver(spoken)}期`,
      articles: `${zhOver(corpus.articles)}篇`,
      zi: `${zhOver(Math.floor(corpus.zi / 10000))}万字`,
    },
    en: {
      since: String(corpus.firstYear),
      spoken: enOver(spoken),
      articles: enOver(corpus.articles),
      // 9,264,767 → "9.2 million"
      zi: `${(Math.floor(corpus.zi / 100000) / 10).toFixed(1)} million`,
    },
  };
}

/** The sentence under the homepage's question box that says how much there is to answer from. */
export function askCorpusLine(lang: "en" | "zh", corpus: AskCorpus = ASK_CORPUS): string {
  const f = askCorpusFigures(corpus)[lang];
  return lang === "zh"
    ? `${f.since}到现在的${f.spoken}视频和对谈、${f.articles}文章，原文共${f.zi}`
    : `${f.spoken} videos and conversations and ${f.articles} essays since ${f.since}, ${f.zi} Chinese characters of original text`;
}
