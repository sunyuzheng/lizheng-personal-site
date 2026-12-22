import { guestsFigure, guestsZh } from "./guest-facts";
import { HOME_OG_IMAGE } from "./home-og";

export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  ogImage: string;
  /**
   * The day the page's words last changed, as the sitemap's lastmod and the page's dateModified
   * give it. Change it with the page. A date behind the page tells a search engine there is
   * nothing new to read (on 2026-12-03 the homepage still said 2026-11-10, three rewrites later);
   * `pnpm page:dates` lists each page's date beside the last commits to its files.
   */
  lastModified?: string;
  robots?: string;
}

export type SiteLang = "en" | "zh";

export interface LanguageAlternate {
  hrefLang: "en" | "zh-CN" | "x-default";
  href: string;
}

export function languageAlternates(
  en: string,
  zh: string
): LanguageAlternate[] {
  return [
    { hrefLang: "en", href: en },
    { hrefLang: "zh-CN", href: zh },
    { hrefLang: "x-default", href: zh },
  ];
}

export const HOME_PAGE_META: Record<SiteLang, PageMeta> = {
  en: {
    title: "Yuzheng Sun (课代表立正) — AI will bring a second Renaissance",
    description:
      `Yuzheng Sun (立正), Cornell Economics PhD, founder of Superlinear Academy. Conversations with ${guestsFigure()} guests, AI researchers and founders among them; three books; dated calls on AI.`,
    canonical: "https://www.lizheng.ai/en",
    ogImage: HOME_OG_IMAGE.en,
    lastModified: "2026-12-21",
  },
  zh: {
    title: "课代表立正（孙煜征）｜AI会带来第二次文艺复兴，我们需要自己的佛罗伦萨",
    description:
      `立正（孙煜征，课代表立正），康奈尔经济学博士，超线性学院创始人，《真本事》作者。和AI研究者、创业者等${guestsZh()}嘉宾做了深度对话，关于AI的判断先写下来，再让时间检验。`,
    canonical: "https://www.lizheng.ai/",
    ogImage: HOME_OG_IMAGE.zh,
    lastModified: "2026-12-21",
  },
};

export const INDEPENDENT_PAGE_META: PageMeta = {
  title: "年薪几十万的本事，发到网上只有三个赞｜立正的自媒体挑战",
  description: "差的不是专业能力，是怎么卖，这个能力可以练。大家一起开始，四周露脸发20条视频，第一周稿子立正给，第二周开始自己写。定价$599，现在登记$499，都送一年Stay Superlinear会员。预计2027年2月或3月开始。",
  canonical: "https://www.lizheng.ai/independent",
  ogImage: "https://www.lizheng.ai/og/independent.jpg?v=2",
  lastModified: "2026-12-21",
};

export const ABOUT_PAGE_META: Record<SiteLang, PageMeta> = {
  en: {
    title: "Profile · Yuzheng Sun · 孙煜征",
    description:
      "Yuzheng Sun (孙煜征, 课代表立正) has a PhD in Economics from Cornell and is the founder of Superlinear Academy. His career spans Amazon, Meta, Tencent, and the early Statsig team later acquired by OpenAI.",
    canonical: "https://www.lizheng.ai/en/about",
    ogImage: "https://www.lizheng.ai/yuzheng-sun-headshot.jpg",
    lastModified: "2026-12-03",
  },
  zh: {
    title: "课代表立正（孙煜征）· 人物简介",
    description:
      "课代表立正（孙煜征），康奈尔大学经济学博士、超线性学院（Superlinear Academy）创始人。曾任Amazon经济学家、Meta数据科学家、腾讯IEG副总监，也是OpenAI收购团队早期成员。",
    canonical: "https://www.lizheng.ai/about",
    ogImage: "https://www.lizheng.ai/yuzheng-sun-headshot.jpg",
    lastModified: "2026-12-21",
  },
};

export const BOOKS_PAGE_META: Record<SiteLang, PageMeta> = {
  en: {
    title:
      "Books and publishing · Yuzheng Sun & Superlinear Press",
    description:
      "Read the prologue to Feels Like Progress, explore Growth Data Analytics Playbook and Real Stuff, and see how Superlinear Press published White Lyu’s English edition.",
    canonical: "https://www.lizheng.ai/en/books",
    ogImage: "https://www.lizheng.ai/home/books/gallery-shelf-en.jpg",
    lastModified: "2026-12-11",
  },
  zh: {
    title:
      "书与出版｜孙煜征与Superlinear Press",
    description:
      "试读孙煜征的英文新书《Feels Like Progress》，免费读《Growth Data Analytics Playbook》中文版，了解《真本事》和Superlinear Press为吕白出版《从零开始做内容》英文版的故事。",
    canonical: "https://www.lizheng.ai/books",
    ogImage: "https://www.lizheng.ai/home/books/gallery-shelf-zh.jpg",
    lastModified: "2026-12-11",
  },
};

export const ZHENBENSHI_PAGE_META: PageMeta = {
  title: "《真本事：从会工作到会赚钱》· 孙煜征",
  description:
    "孙煜征所著《真本事：从会工作到会赚钱》，由人民邮电出版社出版。关于工作、能力、副业与长期价值的一套实践框架。",
  canonical: "https://www.lizheng.ai/zbs",
  ogImage: "https://www.lizheng.ai/book/cover-front.png",
  lastModified: "2026-12-03",
};

export const PODCAST_PAGE_META: PageMeta = {
  title: "课代表立正Podcast｜AI到底怎么用，钱到底怎么赚",
  description:
    "课代表立正（孙煜征）的中文播客：AI到底怎么用，钱到底怎么赚？他替你去问硅谷和国内一线的研究者、创业者、投资人。嘉宾有Databricks联合创始人Reynold Xin、Cursor设计负责人Ryo Lu、前Meta FAIR研究总监田渊栋、清华教授刘嘉等。",
  canonical: "https://podcast.lizheng.ai/",
  ogImage: "https://podcast.lizheng.ai/podcast/avatar.png",
  lastModified: "2026-12-03",
};

export const GUEST_INVITATION_PAGE_META: PageMeta = {
  title: "和课代表立正把一个重要的问题谈透",
  description:
    "课代表立正的定向嘉宾邀请：提前读你的作品与公开表达，录制时让你的答案决定下一问。",
  canonical: "https://speaker.lizheng.ai/",
  ogImage: "https://podcast.lizheng.ai/podcast/og.png",
  lastModified: "2026-12-03",
};

export const DECKS_PAGE_META: Record<SiteLang, PageMeta> = {
  en: {
    title: "Enterprise AI Training & Strategic Briefings · Yuzheng Sun",
    description:
      "Enterprise AI training, strategic briefings, and workshop decks by Yuzheng Sun, designed for teams across data, engineering, investment, and knowledge work.",
    canonical: "https://www.lizheng.ai/en/decks",
    ogImage: "https://www.lizheng.ai/english-network/doordash-ai-training.webp",
    lastModified: "2026-12-16",
  },
  zh: {
    title: "企业AI培训与课件｜课代表立正（孙煜征）",
    description:
      "课代表立正（孙煜征）的企业AI培训与课件索引：为数据、研发、投资与知识工作团队定制的战略汇报、工作坊和公开分享。",
    canonical: "https://www.lizheng.ai/decks",
    ogImage: "https://www.lizheng.ai/english-network/doordash-ai-training.webp",
    lastModified: "2026-12-16",
  },
};

export const DECKS_LANGUAGE_ALTERNATES: LanguageAlternate[] = [
  { hrefLang: "en", href: DECKS_PAGE_META.en.canonical },
  { hrefLang: "zh-CN", href: DECKS_PAGE_META.zh.canonical },
  { hrefLang: "x-default", href: DECKS_PAGE_META.zh.canonical },
];

// The slides at /decks/aie-shanghai-2026/slides. Its canonical is the web version at
// /decks/aie-shanghai-2026 (scripts/deck-pages.ts), which search engines should show instead.
export const AIE_SHANGHAI_DECK_PAGE_META: PageMeta = {
  title: "AIE Shanghai 2026｜上海市人工智能行业协会合作会谈",
  description:
    "AI Engineer Shanghai 2026合作会谈材料：介绍共同运营团队、上海与全球AI工程网络的双向连接，以及与上海市人工智能行业协会的首轮合作方案。",
  canonical: "https://www.lizheng.ai/decks/aie-shanghai-2026",
  ogImage: "https://www.lizheng.ai/decks/aie-shanghai-2026/assets/og.png",
  lastModified: "2026-08-24",
};

export const FAMILY_PARTY_CUE_CARDS_PAGE_META: PageMeta = {
  title: "0905三校校友Family Party｜讲者提示卡",
  description: "《AI时代的求职与创业》现场讲者提示卡。",
  canonical: "https://www.lizheng.ai/decks/0905",
  ogImage: "https://www.lizheng.ai/yuzheng-sun-headshot.jpg",
  lastModified: "2026-09-03",
  robots: "noindex, nofollow",
};
