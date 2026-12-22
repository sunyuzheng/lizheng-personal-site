import type { Lang } from "@/contexts/LanguageContext";
import {
  FLP_AMAZON_URL,
  GROWTH_BOOK_AMAZON_URL,
  GROWTH_BOOK_ZH_PATH,
} from "@shared/book-links";
import { askCorpusLine } from "@shared/ask-corpus";
import {
  PROJECTS_FIGURE,
  PROJECTS_ZH,
  membersFigure,
  membersWan,
  MAP_MEMBERS,
} from "@shared/community-facts";
import { GUEST_COUNT, guestsFigure, guestsZh } from "@shared/guest-facts";

// Homepage copy and curation for / (English) and /zh. Facts and wording follow
// the reviewed homepage handoff of 2026-09-30; see
// docs/reviews/homepage-redesign-2026-09-30.md for sources and boundaries.

export const LINKS = {
  community: "https://www.superlinear.academy/",
  aiBuilders: "https://ai-builders.com/",
  stay: "https://stay.superlinear.academy/",
  youtube: "https://www.youtube.com/@kedaibiao",
  florence:
    "https://www.superlinear.academy/c/ai-resources/ai-second-renaissance-florence",
  chatgptEssay: "https://www.superlinear.academy/c/ai-resources/chatgpt",
  // 《Agent的下一个突破，在文件系统》, published 2026-11-09, and its English version.
  fileSystemEssay:
    "https://www.superlinear.academy/c/ai-resources/agent-file-system",
  fileSystemEssayEn:
    "https://yuzheng.substack.com/p/the-next-breakthrough-for-ai-agents",
  chatgptTalk: "https://youtu.be/mQveBlevbZo",
  growthBook: GROWTH_BOOK_AMAZON_URL,
  growthBookZh: GROWTH_BOOK_ZH_PATH,
  // Feels Like Progress on Amazon (paperback; the page also offers the Kindle edition).
  flpAmazon: FLP_AMAZON_URL,
  openContext: "https://github.com/sunyuzheng/lizheng-open-context",
  askLizheng: "https://ask.lizheng.ai/",
  // The community as a city of connections (client/community-app).
  connections: "https://city.lizheng.ai/",
  connectionsEn: "https://city.lizheng.ai/en",
  // What is inside the free community, as the academy chapter lists it: the Knowledge Bank (in
  // Chinese and in English), member projects, open trainings, and collaboration and hiring posts.
  knowledgeBank: "https://www.superlinear.academy/c/ai-resources/",
  knowledgeBankEn: "https://www.superlinear.academy/c/ai-resources-en/",
  projects: "https://www.superlinear.academy/c/share-your-projects/",
  openTrainings: "https://www.superlinear.academy/c/public/",
  collaborate: "https://www.superlinear.academy/c/collaborate/",
  // Feedback and reports on 问问立正: comments under the community post that introduced it.
  askFeedback: "https://www.superlinear.academy/c/tools/ask-lizheng",
  // AI Engineer Shanghai 2026. The event's first screen lists its organizers, Mengying Li and
  // Yuzheng Sun, and its organizing team section calls both 联合主办人 / Co-organizer.
  aieShanghai: "https://www.ai.engineer/shanghai/2026",
  aieShanghaiZh: "https://www.ai.engineer/shanghai/2026?lang=cn",
};

// Section ids keep the pre-redesign anchor names, so /#judgment,
// /en#conversations and older links (/zh#… redirects to /#…) still land in
// the right place.
export const SECTION = {
  hero: "hero",
  introduction: "experience",
  works: "works",
  books: "books",
  talks: "conversations",
  // The two rows of portraits inside it: where the first screen's line about his guests goes.
  guests: "guests",
  // 「先把判断写下来」 joined the essays on 2026-12-03; its anchor still lands on that chapter.
  calls: "judgment",
  writing: "thinking",
  ask: "ask",
  academy: "superlinear",
  wall: "projects",
  join: "join",
  enterprise: "collaboration",
} as const;

/** Inline rich text: plain strings, emphasis, or links. */
export type Inline =
  | string
  | { strong: string }
  | { link: string; href: string };

export interface Guest {
  name: string;
  role: string;
  image: string;
  /** Guest detail page slug under /guests. */
  slug?: string;
  /** External destination when the guest has no detail page. */
  href?: string;
}

// Cut-outs on a clear ground: the page puts one colour behind them all (home.css, .guest img).
const GUEST_IMAGE = (file: string) => `/home/guests/${file}.webp`;

// ` · ` starts a new line under the name; `|` is where a Chinese title may break when it is narrow.
const GUESTS = {
  diamond: {
    slug: "jared-diamond",
    image: GUEST_IMAGE("diamond"),
    zh: ["贾雷德·戴蒙德", "普利策奖得主 · 《枪炮、病菌|与钢铁》作者"],
    en: ["Jared Diamond", "Pulitzer winner · Author of Guns, Germs, and Steel"],
  },
  tian: {
    slug: "tian-yuandong",
    image: GUEST_IMAGE("tian"),
    zh: [
      "田渊栋",
      "Recursive Superintelligence|联合创始人 · 前Meta FAIR|研究总监",
    ],
    en: [
      "Yuandong Tian",
      "Co-founder, Recursive Superintelligence · Former Research Director, Meta FAIR",
    ],
  },
  bi: {
    slug: "shuchao-bi",
    image: GUEST_IMAGE("bi"),
    zh: [
      "毕树超",
      "Meta超级智能|实验室成员 · YouTube Shorts|联合创始人 · 前OpenAI多模态|后训练负责人",
    ],
    en: [
      "Shuchao Bi",
      "Meta Superintelligence Labs · Co-founder, YouTube Shorts · Former Multimodal Post-Training Lead, OpenAI",
    ],
  },
  xin: {
    slug: "reynold-xin",
    image: GUEST_IMAGE("xin"),
    zh: ["Reynold Xin", "Databricks|联合创始人 · 首席架构师"],
    en: ["Reynold Xin", "Co-founder, Databricks · Chief Architect"],
  },
  raji: {
    slug: "vijaye-raji",
    image: GUEST_IMAGE("raji"),
    zh: ["Vijaye Raji", "OpenAI应用CTO · Statsig创始人 · 前Facebook|副总裁"],
    en: [
      "Vijaye Raji",
      "CTO of Applications, OpenAI · Founder, Statsig · Former Facebook VP",
    ],
  },
  xu: {
    slug: "howie-xu",
    image: GUEST_IMAGE("xu"),
    zh: ["硅谷徐老师", "Howie Xu · Gen首席AI|与创新官"],
    en: ["Howie Xu", "Chief AI & Innovation Officer, Gen"],
  },
  yang: {
    slug: "yang-ying",
    image: GUEST_IMAGE("yang"),
    zh: ["屠龙大实话", "神经科学博士 · 连续创业者"],
    en: ["Yang Ying", "Neuroscience PhD · Serial entrepreneur"],
  },
  wei: {
    slug: "wei-manfredi",
    image: GUEST_IMAGE("wei"),
    zh: ["魏慧", "洲际酒店集团|AI与架构|高级副总裁"],
    en: ["Wei Manfredi", "SVP, AI & Architecture, IHG Hotels & Resorts"],
  },
  vernal: {
    slug: "mike-vernal",
    image: GUEST_IMAGE("vernal"),
    zh: ["Mike Vernal", "前Facebook|副总裁 · 前红杉合伙人 · Conviction|合伙人"],
    en: [
      "Mike Vernal",
      "Former Facebook VP · Former Sequoia partner · Partner, Conviction",
    ],
  },
  evans: {
    slug: "ethan-evans",
    image: GUEST_IMAGE("evans"),
    zh: ["Ethan Evans", "前Amazon副总裁 · 参与创办|Prime Video"],
    en: ["Ethan Evans", "Former Amazon VP · Helped start Prime Video"],
  },
  marco: {
    slug: "marco-casalaina",
    image: GUEST_IMAGE("marco"),
    zh: ["Marco Casalaina", "微软CoreAI|产品副总裁"],
    en: ["Marco Casalaina", "VP Products, Core AI, Microsoft"],
  },
  ryo: {
    slug: "ryo-lu",
    image: GUEST_IMAGE("ryo"),
    zh: ["Ryo Lu", "Cursor设计负责人"],
    en: ["Ryo Lu", "Design Lead, Cursor · Formerly Notion and Stripe"],
  },
  acquired: {
    // Two hosts, no guest page: the episode on his channel, public since 2026-12-19.
    href: "https://www.youtube.com/watch?v=NtWfaMXs1x0",
    image: GUEST_IMAGE("acquired"),
    zh: ["Acquired", "主持人Ben Gilbert、|David Rosenthal"],
    en: ["Acquired", "Hosts Ben Gilbert and David Rosenthal"],
  },
  orosz: {
    // No guest page yet; the English conversation is on YouTube.
    href: "https://www.youtube.com/watch?v=-WvvJBd3hDI",
    image: GUEST_IMAGE("orosz"),
    zh: ["Gergely Orosz", "The Pragmatic Engineer创始人"],
    en: ["Gergely Orosz", "Founder, The Pragmatic Engineer"],
  },
  zhou: {
    slug: "zhou-nan",
    image: GUEST_IMAGE("zhou"),
    zh: ["周楠", "硅谷科技投资人 · Cerebras|早期投资人"],
    en: [
      "Nan Zhou",
      "Silicon Valley tech investor · Early investor in Cerebras",
    ],
  },
} as const;

type GuestKey = keyof typeof GUESTS;

export function guestsFor(lang: Lang, keys: GuestKey[]): Guest[] {
  return keys.map(key => {
    const guest = GUESTS[key];
    const [name, role] = guest[lang];
    return {
      name,
      role,
      image: guest.image,
      ...("slug" in guest ? { slug: guest.slug } : { href: guest.href }),
    };
  });
}

/**
 * Who he has talked with, as the unfolded introduction lists them: a name and the one thing a
 * stranger would know them by, a line each, so the right-hand column reads straight down as the
 * kind of people these are (Yuzheng, 2026-12-19: 让大家快速了解到我的咖位/人脉，不是普通的自媒体访谈).
 * Its own wording, apart from GUESTS: a portrait there carries every title, a line here carries one
 * or two, and the strongest they have today rather than the one they had when they came on
 * (Yuzheng, 2026-12-19: 毕树超 田渊栋 你的title都不是最厉害的). In Chinese `|` marks where a line may
 * break when the column is narrow, and `¦` where a piece that is still too wide may break inside.
 * In English a piece after `|` stays on one line, a space before it.
 * The third is where the line goes (Yuzheng, 2026-12-19: 都连接到对应视频): the guest's page, where
 * their videos are, by its slug. Acquired's hosts shared a stage with him at Significance Summit
 * and have no guest page, so theirs is the episode on his channel: members-only until he opened it
 * on 2026-12-19 (Yuzheng: 我也从一个会员专属改成公开了), before which the line went to a one-minute
 * clip. Fan Deng stands last (Yuzheng, the same day: 樊登放名单最下面吧).
 */
const ACQUIRED_EPISODE = "https://www.youtube.com/watch?v=NtWfaMXs1x0";
export const ROSTER: Record<
  Lang,
  readonly (readonly [name: string, known: string, to: string])[]
> = {
  zh: [
    ["贾雷德·戴蒙德", "《枪炮、病菌与钢铁》|作者", "jared-diamond"],
    ["Reynold Xin", "Databricks|联合创始人", "reynold-xin"],
    [
      "毕树超",
      "Meta超级智能实验室¦成员、|YouTube Shorts¦联合创始人",
      "shuchao-bi",
    ],
    [
      "田渊栋",
      "Recursive Superintelligence|联合创始人、|前Meta FAIR¦研究总监",
      "tian-yuandong",
    ],
    ["Mike Vernal", "Conviction合伙人、|前红杉合伙人", "mike-vernal"],
    ["Acquired", "主持人Ben Gilbert、|David Rosenthal", ACQUIRED_EPISODE],
    ["硅谷徐老师", "Gen（诺顿母公司）|首席AI与创新官", "howie-xu"],
    ["周楠", "硅谷科技投资人、|Cerebras早期投资人", "zhou-nan"],
    ["屠龙大实话", "神经科学博士、|连续创业者", "yang-ying"],
    ["樊登", "帆书（原樊登读书）|创始人", "fan-deng"],
  ],
  en: [
    ["Jared Diamond", "Author of Guns, Germs, and Steel", "jared-diamond"],
    ["Reynold Xin", "Co-founder, Databricks", "reynold-xin"],
    [
      "Shuchao Bi",
      "Meta Superintelligence Labs · Co-founder, YouTube Shorts",
      "shuchao-bi",
    ],
    [
      "Yuandong Tian",
      "Co-founder, Recursive Superintelligence ·|ex-Meta FAIR",
      "tian-yuandong",
    ],
    [
      "Mike Vernal",
      "Partner, Conviction · Former Sequoia partner",
      "mike-vernal",
    ],
    ["Acquired", "Hosts Ben Gilbert and David Rosenthal", ACQUIRED_EPISODE],
    ["Howie Xu", "Chief AI & Innovation Officer, Gen", "howie-xu"],
    ["Nan Zhou", "Early investor in Cerebras", "zhou-nan"],
    ["Yang Ying", "Neuroscience PhD · Serial entrepreneur", "yang-ying"],
    ["Fan Deng", "Founder, Fan Deng Reading (now Fanshu)", "fan-deng"],
  ],
};

export interface Scene {
  image: string;
  alt: string;
  /** Whose room it is, set like the names above the pictures, so each picture answers one of them. */
  where: string;
  /** What he was doing there. */
  caption: string;
  /** Where the room can be seen: a page on this site ("/…"), a video or a replay. */
  href: string;
}

/** A guest in the "also with" strip, linked to their page or conversation. */
export interface AlsoGuest {
  name: string;
  slug?: string;
  href?: string;
}

// Rooms where Yuzheng is the one on stage (teaching, moderating, speaking), and the hall of the
// conference he co-organizes. (Until 2026-12-04 the third was his talk with Mike Develin at
// Significance Summit × Acquired; Yuzheng: 放一下AI Engineer上海的照片，替换掉对话Mike Develin的.)
const SCENE_IMAGES = [
  "doordash-ai-training",
  "causal-debate",
  "aie-shanghai-main-hall",
  "pinterest-data-science",
].map(name => `/english-network/${name}.webp`);

// Where each room can be seen. The conference's site is in two languages, so each page names
// its own (the fourth item of a scene's copy).
const SCENE_LINKS = [
  "/collab/enterprise",
  "https://www.youtube.com/watch?v=tneRWgZGWxM",
  "https://www.ai.engineer/shanghai/2026",
  "https://www.superlinear.academy/c/public/sections/900177/lessons/3409683",
];

function scenes(
  copy: Array<[alt: string, where: string, caption: string, href?: string]>
): Scene[] {
  return copy.map(([alt, where, caption, href], index) => ({
    image: SCENE_IMAGES[index],
    alt,
    where,
    caption,
    href: href ?? SCENE_LINKS[index],
  }));
}

const also = (name: string, target: string): AlsoGuest =>
  target.startsWith("http") ? { name, href: target } : { name, slug: target };

export interface Essay {
  date: string;
  /** Under the date, when the time of writing is the point (写于GPT-4发布前). */
  note?: string;
  title: string;
  line: string;
  href: string;
}

/** One thing the free community holds, as the academy chapter lists them under its head. */
export interface CityPlace {
  title: string;
  body: string;
  href: string;
}

export interface CityCopy {
  label: (count: string) => string;
  fallbackLabel: string;
  caption: (count: string) => [string, string];
  fallbackCaption: [string, string];
  updated: (date: string) => string;
  open: string;
  openNamed: (name: string) => string;
  joined: (year: number, month: number) => string;
  /** Labels shown under the member card's figures. */
  posts: (count: number) => string;
  comments: (count: number) => string;
  /** Between the parts of the member card, for screen readers. */
  separator: string;
  /** Inside the search box while it is empty (shorter in English). */
  random: string;
  randomLabel: string;
  find: {
    label: string;
    placeholder: string;
    empty: (query: string) => string;
  };
  join: string;
}

/**
 * The homepage window onto city.lizheng.ai (CityWindow.tsx). Its member card
 * borrows the dot map's words for when someone joined and their posts and
 * comments (CityCopy).
 */
export interface WindowCopy {
  caption: (count: string) => [string, string];
  label: (count: string, links: string) => string;
  /** The same two for the homepage's skyline (the aerial window keeps the ones above). */
  skyline: {
    totals: (count: string, links: string) => [string, string];
    caption: [string, string];
    /** On a phone the skyline is wider than the screen: said over the water until it is first dragged. */
    drag: (year: number) => string;
    /** With someone chosen: how many of the people they know are past an edge of the screen. */
    beyond: (count: string) => string;
    /** The buttons over the picture on a phone, where it can be magnified. */
    zoom: { label: string; larger: string; smaller: string; all: string };
    /** Magnified, each building in view says which month it is. */
    month: (year: number, month: number) => string;
    label: (count: string, months: number) => string;
  };
  /** The way in: the frame's corner on hover, and beside the join button. */
  enter: string;
  /** The same in fewer words, where a phone's row has no room for all of them. */
  enterShort?: string;
  /** The label under the number of people someone is in touch with. */
  linked: (count: number) => string;
  /** On a person's card while pointing: what a click does. */
  hint: string;
  /** The ways on from an open card, and closing it. */
  profile: string;
  explore: string;
  close: string;
  /** For a member who has asked not to be named. */
  someone: string;
}

const zh = {
  // The first screen says one thing (sample, 2026-12-17): what he believes about AI, and the
  // city he is building for it. His field and level are in the line under his name; the big
  // sentence is the title of his essay; the city under it is the academy itself, alive, with a
  // caption that says what it is and how many people are in it.
  hero: {
    thesis: ["AI会带来第二次文艺复兴，", "我们需要自己的佛罗伦萨。"],
    // Under the sentence, to the essay it is the title of.
    why: "为什么是佛罗伦萨",
    founder: "超线性学院创始人",
    former: "前腾讯数据与AI副总监",
    degree: "康奈尔经济学博士",
    // Who he talks with, so the interviews do not read as any creator's (Yuzheng, 2026-12-19:
    // 首屏未必要强调嘉宾数量，而是应该强调嘉宾质量). He then asked for one sentence that sums them up:
    // 「各界成功人士不太好啊，各界名流可能也不太好」「看上去是个 factual 的 statement，但是其实是就让别人一眼就知道我的厉害」.
    // So no word that ranks people (成功, 名流, 顶尖): three kinds of guest, each named by something a
    // stranger can check (a company founded, a prize, a rank in two countries), then the count.
    // The three come from three worlds, which is what 各界 was for. A phone keeps it to one line:
    // it leaves the count out, and the narrowest leave the third kind out too.
    guests: {
      first: "对话Databricks联合创始人",
      second: "、普利策奖得主",
      third: "、中美大厂高管",
      count: `等${guestsFigure()}嘉宾`,
      // The same in the fewest words, where a phone's line has no room for `first` and `second`
      // together. Chinese fits as it is.
      short: "",
    },
    primary: "免费加入超线性学院",
    secondary: "我的经历",
    // Under the skyline: what the picture is, in the academy's own words, then the count.
    place: "超线性学院",
    what: "全球一线AI从业者的中文社区",
    // "31,778位成员" once today's count is here; "31,000+成员" until then. In two parts: an
    // English phone keeps the count beside the academy's name and leaves the rest out.
    windows: (count: string) => [
      `${count}${count.endsWith("+") ? "" : "位"}成员`,
      "，一人一扇窗。",
    ],
  },
  career: {
    label: "履历",
    title: "履历",
    // On the homepage the three parts under the hero are told one way (Yuzheng, 2026-12-01): each
    // sentence says something modest and of use to the reader (he has stood in different places,
    // so he can offer more than one view) and names only kinds; the names themselves stand under
    // it, at an unassuming size, and do the rest. This is the first.
    // One short line each since 2026-12-02 (Yuzheng: 「字儿太多了，想办法大幅精简和变得 punchy」):
    // his own words with the parts the names already show taken out. Until then, two lines:
    // 中国和美国，研究、大厂和创业公司，我都做过。／所以讲AI的时候，能多给你几个视角。
    // (On 2026-12-02 first 中美大厂、创业都做过，多给你几个视角。 Then, the same day, the three
    // sentences were brought to one length, each a third of the page wide (Yuzheng: 「不是完全的
    // balance，长短啊和这个字号啊」): this one keeps what it gives the reader, and the places under
    // it show where he has been. About carries the two lines in full.)
    story: ["讲AI，能多给你几个视角。"],
    // The same sentence as he said it, two lines: About's, where there is room for it.
    storyFull: [
      "中国和美国，研究、大厂和创业公司，我都做过。",
      "所以讲AI的时候，能多给你几个视角。",
    ],
    // What he does beside the school, as one more line of the path (Yuzheng, 2026-12-02): the
    // companies he has put his own money into, each opening its own site, spelled as it spells
    // itself. Names only: no amounts, no rounds.
    invest: {
      label: "投资",
      sep: "、",
      list: [
        { name: "Orca", href: "https://orca.dev" },
        { name: "Cookiy AI", href: "https://cookiy.ai" },
        { name: "AhaCreator", href: "https://www.ahacreator.com" },
        { name: "Futamura Project", href: "https://futamura.ai" },
      ],
    },
    line: "从研究、大厂到创业，一路离真实的用户和结果越来越近",
    // The way from the path to the page that tells it in full (About).
    more: "看完整经历",
    // `brief`: where the three parts stand as three equal columns (a wide window), a place has
    // one line and says one thing; the rest is on About, and on a phone.
    steps: [
      { org: "康奈尔大学", latin: false, role: ["经济学博士"] },
      { org: "Amazon", latin: true, role: ["经济学家"] },
      { org: "Meta", latin: true, role: ["数据科学家", "Tech Lead"] },
      {
        org: "腾讯IEG",
        latin: false,
        // "|" marks where a narrow column may break (Phrases), so no character is left alone on a line.
        role: ["数据与AI|副总监", "带领30人团队"],
        brief: "数据与AI副总监",
      },
      {
        org: "Statsig",
        latin: true,
        role: ["Principal|数据科学家", "OpenAI收购团队|早期成员"],
        brief: "OpenAI收购团队早期成员",
      },
      {
        org: "超线性学院",
        latin: false,
        role: ["创始人 · 全职投入"],
        brief: "创始人",
      },
    ],
  },
  proof: {
    label: "受邀机构与同行评价",
    // One row on a laptop: the names a reader knows at a glance, then 等. Binance, Safeway, Monzo,
    // FlowGPT, 华盛顿大学 and 美国统计协会 were also listed until 2026-10-12; 等 stands for them.
    // The second and third sentences (see career.story), in Yuzheng's own words (2026-12-01; only
    // the full stops are added). They carry on from the first: he keeps learning from and sharing
    // with four kinds of people, and along the way made friends who vouch for him. Kinds in the
    // sentence, names under it.
    // (Until 2026-12-01 the labels named kinds of thing: 受邀分享与培训, 来自同行的评价.)
    // (Until 2026-12-02 each was two lines: 我努力跟中美大厂、一线创业公司、高校和超级个体，／不断
    // 学习和分享。 and 过程中，也结识了各个背景的朋友，／收获了他们的认可。 The kinds are what the
    // names under each sentence show, so the sentence no longer lists them.)
    // (Later that day the second took back its first words, 我努力, so that the three sentences
    // are one length. On 2026-12-04 Yuzheng took them out again: 改成我不断学习和分享.)
    invited: ["我不断学习和分享。"],
    peers: ["也结识了各个背景的朋友。"],
    // The two as he said them, for About.
    invitedFull:
      "我努力跟中美大厂、一线创业公司、高校和超级个体，不断学习和分享。",
    peersFull: "过程中，也结识了各个背景的朋友，收获了他们的认可。",
    // Three lists, set large: the names are what this part shows. America's companies, China's,
    // and the universities. (Until 2026-12-04 two lists, with Netflix and one university.
    // Yuzheng that day: Netflix out, 毕竟讲的东西比较少; Yale, Cornell, CUHK and Microsoft in.
    // Microsoft is the talk he gave to its Windows team while he was at Statsig.) The last
    // university is a short name, so that 等 after it stays inside the column on a wide screen.
    orgRows: [
      [
        ["Amazon"],
        ["Microsoft"],
        ["LinkedIn"],
        ["Walmart"],
        ["Pinterest"],
        ["DoorDash"],
      ],
      [
        ["腾讯", "zh"],
        ["美团", "zh"],
        ["小红书", "zh"],
      ],
      [
        ["耶鲁大学", "zh"],
        ["哥伦比亚大学", "zh"],
        ["香港中文大学", "zh"],
        ["康奈尔大学", "zh"],
      ],
    ] as Array<Array<[string, "zh"?]>>,
    orgsMore: "等",
    // What opens in place under each sentence, said plainly, and closing it again: the pictures
    // of the rooms (with the ways to look further), and what the four said.
    scenesMore: "看现场照片",
    wordsMore: "读他们的原话",
    less: "收起",
    // Where the talks and trainings can be looked at: under the pictures.
    orgsLink: "看演讲资料",
    // The other direction, under the places that invited him: a conference he co-organizes. One
    // line with no tense, so it reads the same before and after the event; its name (and the
    // link under the pictures) opens the event's own site, whose first screen names its organizers.
    cohost: {
      label: "联合主办",
      name: "AI Engineer 上海站",
      // What it is, then when: beside the way to its site, under the pictures (until 2026-12-02
      // beside its name, where it was two more things to read at a glance).
      note: ["硅谷的AI工程师大会第一次来中国", "2026年11月5–6日"],
      link: "大会官网",
      href: LINKS.aieShanghaiZh,
    },
  },
  scenesLabel: "现场",
  scenes: scenes([
    [
      "DoorDash数据分析团队线下AI培训现场",
      "DoorDash",
      "Analytics团队线下AI培训 · 西雅图",
    ],
    [
      "主持Statsig实验与因果推断辩论",
      "Statsig",
      "主持「实验vs因果推断」辩论：Amazon、Meta、Causara",
    ],
    [
      "AI Engineer上海站主会场，座无虚席",
      "AI Engineer 上海站",
      "联合主办 · 主会场",
      LINKS.aieShanghaiZh,
    ],
    [
      "Pinterest数据科学团队分享",
      "Pinterest",
      "数据科学团队分享：Augmenting Data Science in the AI Era",
    ],
  ]),
  // The books chapter (the stable id stays "works"). The show is the conversations chapter and
  // the academy is the city, so this chapter is only the books: the new English book first.
  works: {
    eyebrow: "书",
    title: ["想清楚的事，", "写成了书。"],
    // One line: until 2026-11-10 it summarised each book, which the three cards under it do again.
    intro: "三本书，各回答一个问题。",
    flp: {
      meta: "著 · 英文 · 2026",
      title: "Feels Like Progress",
      body: "三天的活，用AI三分钟就干完了。是你更值钱了，还是这活儿更便宜了？",
      go: "在Amazon查看",
      alt: "《Feels Like Progress》封面",
    },
    zbs: {
      meta: "著 · 人民邮电出版社 · 2026",
      title: "真本事：从会工作到会赚钱",
      body: "拿掉证书、职位和公司名，你还有什么真本事？一本讲能力、主动性和收入的书。",
      go: "了解这本书",
      alt: "《真本事：从会工作到会赚钱》封面",
    },
    growth: {
      meta: "合著 · 入选2025年WSJ CIO Journal书单",
      title: "Growth Data Analytics Playbook",
      body: "产品有人用了，怎么知道真的找到了市场？讲增长与实验的实战书。与Mengying Li、Joe Kumar合著。中文版可以免费读。",
      go: "免费读中文版",
      alt: "《Growth Data Analytics Playbook》封面",
    },
  },
  // The show: the eyebrow says what kind of thing it is and the title names it, as Ask does.
  talks: {
    eyebrow: "访谈节目",
    title: ["课代表立正"],
    intro: `从2020年开始，我和研究者、创业者、投资人等${guestsZh()}嘉宾长谈。聊他们看见了什么，为什么敢下注，现实又怎样改写了答案。`,
    // Two rows of six, by stature (Yuzheng, 2026-12-21: 总之就是两排 综合咖位很强 就对了; 周楠 and 魏慧 are his picks); everyone
    // else is a name in the strip below. The first two are the ones the first screen speaks of
    // (普利策奖得主, Databricks联合创始人). The second row opens with the four from big tech, side by
    // side in both languages (亚马逊VP、微软VP、Facebook VP、VJ 可以bundle在一起). The English page has
    // its own set (英文的嘉宾可以和中文完全不一样): the people its readers know.
    guests: guestsFor("zh", [
      "diamond",
      "xin",
      "bi",
      "tian",
      "zhou",
      "wei",
      "raji",
      "vernal",
      "evans",
      "marco",
      "xu",
      "yang",
    ]),
    alsoLabel: "还聊过",
    alsoAria: "更多对话嘉宾",
    also: [
      also("Acquired", ACQUIRED_EPISODE),
      also("刘嘉", "liu-jia"),
      also("戴雨森", "dai-yusen"),
      also("Gergely Orosz", "https://www.youtube.com/watch?v=-WvvJBd3hDI"),
      also("樊登", "fan-deng"),
      also("Leon", "leon"),
      also("尚书", "https://www.youtube.com/watch?v=vCzj0Fth_8A"),
      also("郭宇", "guo-yu"),
      also("杜磊", "du-lei"),
      also("Indigo", "indigo"),
      also("Ryo Lu", "ryo-lu"),
      also("查晟", "zha-sheng"),
      also("佘昶", "https://www.superlinear.academy/c/ai-resources/lancedb"),
      also(
        "韦晓亮",
        "https://www.superlinear.academy/c/ai-resources/result-certainty-general-intelligence-wei-xiaoliang"
      ),
      also("夏淳", "https://www.superlinear.academy/c/posts/xiachun"),
      also("刘未末", "https://www.superlinear.academy/c/main/puppygraph"),
      also("Kevin Chen", "kevin-chen"),
      also("董有超", "devin-dong"),
      also("Vivian Wang", "vivian-wang"),
    ],
    // The chapter's picture: Yuzheng on the Significance Summit stage with Acquired's hosts. It sets the
    // scale of the show for those who know them; it is not an episode to watch, so it has no link,
    // play button or title, only the event's name.
    stage: {
      image: "/english-network/acquired.webp",
      alt: "在Significance Summit的舞台上，与Acquired主持人Ben Gilbert、David Rosenthal对谈",
      caption: "Significance Summit × Acquired",
    },
    all: `浏览全部${GUEST_COUNT}位嘉宾`,
    subscribe: "在YouTube订阅",
  },
  writing: {
    // 立正, 2026-12-03: 「先把判断写下来」和「文章」合并成一个区域，叫「代表文章」。 The public calls
    // that were essays joined this list (file system, Jev, Agents, ChatGPT). The three that were only
    // videos (2021.04 the last generation's ceiling, 2025.03 MCP, 2026.03 OpenClaw) and the 后来 notes
    // left the page with that chapter; they are in this file's history. Each line is the essay's own
    // sentence, or one this page already carried.
    // The order is by weight, not by date (立正, 2026-12-20: 「不要按照时间，还是按照重要程度」): the
    // ChatGPT essay first, nouns and verbs second, the Florence essay third. Those three are what
    // the page shows before 「看全部」; he did not rank the rest, which stay newest first.
    eyebrow: "写作",
    title: ["代表文章"],
    intro:
      "在教学、访谈和做产品的过程中，反复遇到的问题。每篇都尽量讲到能被检验的程度。",
    essays: [
      {
        date: "2023.02",
        note: "写于GPT-4发布前",
        title: "关于ChatGPT|最重要的五个问题",
        line: "ChatGPT是“自然语言计算机”，是人类调用数据与算力的近乎完美的形态。",
        href: LINKS.chatgptEssay,
      },
      {
        date: "2026.04",
        title: "为什么所有人都在学名词，但真正拉开差距的是动词",
        line: "名词是零件。动词是组装能力。",
        href: "https://www.superlinear.academy/c/ai-resources/verb",
      },
      {
        date: "2026.09",
        title: "AI会带来第二次文艺复兴，我们需要自己的佛罗伦萨",
        line: "人从生产的工具，重新成为生产的目的。",
        href: LINKS.florence,
      },
      {
        date: "2026.11",
        title: "Agent的下一个突破，|在文件系统",
        // From the essay's TL;DR.
        line: "文件归人，不归设备，也不归哪一家的云；在哪儿打开都是同一份；哪个Agent能读写什么，由你来定。",
        href: LINKS.fileSystemEssay,
      },
      {
        date: "2026.11",
        title:
          "AIE上海幕后：50多位嘉宾、千人大会，小团队如何|无感用AI接住几十轮改动？",
        line: "AI native不是每个环节都用上AI，而是找到最卡的那个限制，用AI把它撑大。",
        href: "https://www.superlinear.academy/c/ai-resources/aie-shanghai-ai-workflow-retrospective",
      },
      {
        date: "2026.09",
        title: "通过Jev，|辨清AI新技术的叙事陷阱",
        line: "新技术常先让你接受什么才算“厉害”，再证明自己厉害。",
        href: "https://www.superlinear.academy/c/ai-resources/ai-builders-learning-path",
      },
      {
        date: "2026.08",
        title: "如何识别与消灭|fake work",
        line: "Fake work，就是用可见的动作，代替难以衡量的价值。",
        href: "https://www.superlinear.academy/c/ai-resources/fake-work",
      },
      {
        date: "2025.01",
        // The post's own title (「AI Agents的第一性原理定义｜Define AI Agents」) and a sentence from it.
        title: "AI Agents的|第一性原理定义",
        line: "ChatGPT的输出是模型本身的输出，Agentic AI的输出是模型调度工具的输出。",
        href: "https://www.superlinear.academy/c/posts/ai-agents",
      },
    ] as Essay[],
  },
  ask: {
    eyebrow: "AI问答",
    title: "问问立正",
    // Under the question box since 2026-12-03 (立正: 「应该放在对话框下面，对这个功能进行说明。这段说明
    // 也应该讲，说是依据多少的材料，让大家对“厉害”有一个直观感受」). Until then it sat in the chapter's
    // head and, since 2026-10-04, deliberately listed no material. The amounts are the answer
    // service's own (shared/ask-corpus.ts). That answers are public is said over 别人在问什么.
    body: `卡住的时候，先来这里问。AI主要依据我写过、讲过的内容回答：${askCorpusLine("zh")}。每一段都能点回原文。`,
    cta: "去问问立正",
    examplesLabel: "比如，你可以问",
    examples: [
      "用AI做出了一个项目，怎样知道自己真的学会了？",
      "工作越来越忙，怎样判断哪些是fake work？",
    ],
    openContext: {
      title: "想自己做一个？",
      body: "问问立正的材料库Open Context已在GitHub开源，可以拿去做你自己的问答或Agent。",
      cta: "在GitHub查看",
      href: LINKS.openContext,
    },
  },
  city: {
    eyebrow: "超线性学院",
    // The title of his essay, word for word (Yuzheng, 2026-12-01; before that the academy's
    // outward line, 「不怕AI天天变，就来超线性学院。」).
    // The essay's title is the first screen's sentence now (sample, 2026-12-17), over the city
    // itself. This chapter opens on what was the paragraph beside it, his words unchanged: its
    // first sentence is the title, and the members' projects right under it are the answer to
    // 「事情还能做到什么程度」.
    title: ["你需要有人让你看见，", "事情还能做到什么程度。"],
    why: ["和这样的人待久了，你对自己的要求也会变。"] as Inline[],
    intro: ["全球一线AI从业者的中文社区"] as Inline[],
    insideLabel: "超线性学院里有什么",
    inside: [
      {
        title: "读深度文章",
        body: "我和联合创始人鸭哥写AI的原理、工程和产品，从热点讲到背后的机制。",
        href: LINKS.knowledgeBank,
      },
      {
        title: "分享你做的东西",
        // How many is said once, under the project wall right below this list.
        body: "成员把自己用AI做的东西发在这里，评论里有试用、追问和建议。",
        href: LINKS.projects,
      },
      {
        title: "看公开培训",
        body: "给腾讯、小红书、美团等团队讲的AI课，录像公开。",
        href: LINKS.openTrainings,
      },
      {
        title: "找人合作",
        body: "成员在这里发合作和招聘，也有公司专门来招AI人才。",
        href: LINKS.collaborate,
      },
    ] as CityPlace[],
    field: {
      label: (count: string) =>
        `社区地图：${count}个点，每个点是一位成员，越亮，发帖和评论越多`,
      fallbackLabel: `社区示意：${membersWan(MAP_MEMBERS)}个点，每个点是一位成员`,
      caption: (count: string) => [
        `这里有${count}个点，每个点是一位真实成员。`,
        "越亮，发帖和评论越多；每个点都能点开，看看是谁。",
      ],
      fallbackCaption: [`${membersFigure()}位成员在这里学习、分享和讨论。`, ""],
      updated: (date: string) => `成员数据更新于${date}`,
      open: "打开TA的主页",
      openNamed: (name: string) => `打开${name}的主页`,
      joined: (year: number, month: number) => `${year}年${month}月加入`,
      posts: () => "帖子",
      comments: () => "评论",
      separator: "，",
      random: "随机遇见一位",
      randomLabel: "随机遇见一位成员",
      find: {
        label: "按名字找一位成员",
        placeholder: "按名字找成员",
        empty: (query: string) => `没有找到“${query}”。`,
      },
      // The same words as every other join button on the page.
      join: "免费加入超线性学院",
    } as CityCopy,
    window: {
      caption: (count: string) => [
        `这里有${count}盏灯，每一盏是一位真实成员。`,
        "两盏灯之间的线，是他们给对方的留言和点赞。",
      ],
      label: (count: string, links: string) =>
        `社区关系图：${count}位成员，${links}条连接。点一盏灯，看看是谁。`,
      skyline: {
        totals: (count: string, links: string) => [
          `${count} 位成员`,
          `${links} 次留言和点赞`,
        ],
        caption: ["一人一扇窗。", "线越亮，两人互动越多。"],
        // The year is not said here any more: the years are written along the waterline.
        drag: () => "左右拖动，双指放大",
        beyond: (count: string) => `还有${count}位`,
        zoom: {
          label: "放大或缩小这座城",
          larger: "放大",
          smaller: "缩小",
          all: "全景",
        },
        month: (year: number, month: number) => `${year}年${month}月`,
        label: (count: string, months: number) =>
          `社区的天际线：${count}位成员，每人一扇窗，按加入的月份排成${months}栋楼。窗越亮，往来的人越多。线越亮，两人互动越多。点窗查看。`,
      },
      // Opens city.lizheng.ai; 「进入这座城」 read like joining.
      enter: "打开社区地图",
      linked: () => "人有来往",
      hint: "点一下，看TA的主页和来往",
      profile: "打开TA的主页",
      explore: "看TA和谁连着",
      close: "关闭",
      someone: "一位成员",
    } as WindowCopy,
  },
  // The project wall's door (docs/project-wall.md). The words on the band are a drawing; `title`
  // says them to screen readers and search engines.
  wall: {
    eyebrow: "超线性学院 · 成员项目",
    title: "做点真东西：成员用AI做出来的项目",
    caption: [
      "这几个字里的每一张图，都是一位成员用AI做出来的东西。",
      `${PROJECTS_ZH}个项目，每天都有新的。`,
    ],
    enter: "打开项目墙",
  },
  join: {
    eyebrow: "三种方式，走进这座城",
    // The academy's outward line (brand platform §7, 2026-10-30), word for word. It was the city
    // chapter's title until that became the essay's (2026-12-01).
    title: ["不怕AI天天变，", "就来超线性学院。"],
    intro:
      "从免费社区开始。想系统地学，选AI Builders；想长期跟上变化，加入Stay Superlinear会员。",
    paths: [
      {
        kind: "免费社区",
        title: "从这里开始",
        // The academy chapter already lists what is inside; this card says what to come and see.
        body: "先进来看看大家在用AI做什么，再决定要不要往深里走。",
        stats: [
          [membersFigure(), "成员"],
          [PROJECTS_FIGURE, "项目分享"],
        ],
        cta: "免费加入超线性学院",
        href: LINKS.community,
        main: true,
      },
      {
        kind: "付费课程",
        title: "AI Builders",
        // Name the instructors and courses for visitors arriving from branded searches.
        body: "三门自学课。跟鸭哥练技术直觉，知道AI容易在哪儿出错。跟我练产品直觉，判断谁需要、什么值得做。",
        stats: [
          ["3,000+", "付费学员"],
          ["5.0", "Maven评分"],
        ],
        review: ["这门课帮你建立正确的思维方式，也让你更有效地继续自学。", "Shuyang · OpenAI"],
        cta: "了解课程",
        href: LINKS.aiBuilders,
      },
      {
        kind: "年度会员",
        title: "Stay Superlinear",
        body: "每天有拆解AI热点的Deep News，鸭哥和我每月直播答疑，每年12+场闭门大师课。带着你自己的问题来。",
        stats: [["12+", "场大师课/年"]],
        cta: "了解会员",
        href: LINKS.stay,
      },
    ],
    enterprise: {
      title: "企业AI培训与定制",
      body: "团队购课、专属班、课程定制。",
      price: ["完整定制企业AI项目", "$100,000起"],
      cta: "企业合作",
      photo: {
        src: "/home/amazon-session.webp",
        caption: "与鸭哥一起为Amazon团队分享：Build useful things (with AI)",
      },
    },
  },
  invite: {
    // The project wall's words (做点真东西), as the English closing echoes MAKE WHAT LASTS.
    title: ["做点真东西，", "从一件小事开始。"],
    body: "选一件你能负责到底的事，做出来，拿给真实的人看，哪怕被拒绝。",
    primary: "免费加入超线性学院",
    secondary: "合作与邀约",
    shop: "逛逛周边店",
  },
};

type HomeCopy = typeof zh;

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

const en: HomeCopy = {
  hero: {
    thesis: [
      "AI will bring a second Renaissance.",
      "We need a Florence of our own.",
    ],
    why: "Why Florence? (in Chinese)",
    founder: "Founder of Superlinear Academy",
    former: "Former Vice Director of Data & AI, Tencent",
    degree: "PhD in Economics, Cornell",
    guests: {
      first: "Guests include a Databricks co-founder",
      second: "and a Pulitzer winner",
      third: ", plus Big Tech executives",
      count: `· ${guestsFigure()} in all`,
      short: `${guestsFigure()} guests, incl. a Pulitzer winner`,
    },
    // The site's own English for the free way in, as the academy and join chapters say it.
    primary: "Join the free community",
    secondary: "My background",
    place: "Superlinear Academy",
    what: "A Chinese-language community for AI practitioners worldwide",
    windows: (count: string) => [`${count} members`, ", one window each."],
  },
  career: {
    label: "Career",
    title: "Path",
    story: [
      "I’ve worked at big companies and startups, in China and in the US.",
      "So on AI, I can give you more than one point of view.",
    ],
    storyFull: [
      "I’ve worked at big companies and startups, in China and in the US.",
      "So on AI, I can give you more than one point of view.",
    ],
    invest: {
      label: "Investing in",
      sep: ", ",
      list: [
        { name: "Orca", href: "https://orca.dev" },
        { name: "Cookiy AI", href: "https://cookiy.ai" },
        { name: "AhaCreator", href: "https://www.ahacreator.com" },
        { name: "Futamura Project", href: "https://futamura.ai" },
      ],
    },
    line: "From research to big tech to building my own, each move closer to real users and results",
    more: "More about me",
    steps: [
      { org: "Cornell University", latin: true, role: ["PhD, Economics"] },
      { org: "Amazon", latin: true, role: ["Economist"] },
      { org: "Meta", latin: true, role: ["Data Scientist", "Tech Lead"] },
      {
        org: "Tencent IEG",
        latin: true,
        role: ["Vice Director, Data & AI", "Led a 30-person team"],
      },
      {
        org: "Statsig",
        latin: true,
        role: [
          "Principal Data Scientist · early team, later acquired by OpenAI",
        ],
      },
      { org: "Superlinear Academy", latin: true, role: ["Founder, full time"] },
    ],
  },
  proof: {
    label: "Organizations and peers",
    // One short line each, as in Chinese (2026-12-02): the kinds are what the names show.
    invited: ["I keep learning and sharing."],
    peers: ["Along the way I’ve made friends from many backgrounds."],
    invitedFull:
      "I try to keep learning and sharing with big tech in the US and China, leading startups, universities and independent creators.",
    peersFull:
      "Along the way I’ve made friends from many backgrounds, and earned their recognition.",
    // The same names as in Chinese, in the same three lists. (Meituan and Xiaohongshu were left
    // out while the names had to fit one row; until 2026-12-01.)
    orgRows: [
      [
        ["Amazon"],
        ["Microsoft"],
        ["LinkedIn"],
        ["Walmart"],
        ["Pinterest"],
        ["DoorDash"],
      ],
      [["Tencent"], ["Meituan"], ["Xiaohongshu"]],
      [
        ["Yale University"],
        ["Columbia University"],
        ["Chinese University of Hong Kong"],
        ["Cornell University"],
      ],
    ],
    orgsMore: "and more",
    scenesMore: "See the rooms",
    wordsMore: "Read what they said",
    less: "Show less",
    orgsLink: "See the slides",
    cohost: {
      label: "Co-organizer of",
      name: "AI Engineer Shanghai",
      note: ["The first AI Engineer conference in China", "Nov 5–6, 2026"],
      link: "Event site",
      href: LINKS.aieShanghai,
    },
  },
  scenesLabel: "On stage",
  scenes: scenes([
    [
      "AI training session for DoorDash Analytics",
      "DoorDash",
      "AI training for the Analytics team · Seattle",
    ],
    [
      "Moderating the Statsig debate on experimentation and causal inference",
      "Statsig",
      "Moderating the Experimentation vs. Causal Inference debate: Amazon, Meta, Causara",
    ],
    [
      "The main hall of AI Engineer Shanghai, every seat taken",
      "AI Engineer Shanghai",
      "Co-organizer · the main hall",
      LINKS.aieShanghai,
    ],
    [
      "Talk for Pinterest Data Science",
      "Pinterest",
      "Data Science team: Augmenting Data Science in the AI Era",
    ],
  ]),
  works: {
    eyebrow: "Books",
    title: ["What I’ve worked out,", "written down."],
    intro: "Three books, each answering one question.",
    flp: {
      meta: "Author · 2026",
      title: "Feels Like Progress",
      body: "AI turns three days of work into three minutes. Did you get more valuable, or did the work get cheaper?",
      go: "View on Amazon",
      alt: "Cover of Feels Like Progress",
    },
    zbs: {
      meta: "Author · in Chinese · 2026",
      title: "Real Stuff",
      body: "A Chinese book on capability, agency, and income: what you can still do once the credential, title, and company name are taken away.",
      go: "About the book",
      alt: "Cover of Real Stuff (真本事)",
    },
    growth: {
      meta: "Co-author · 2025 WSJ CIO Journal reading list",
      title: "Growth Data Analytics Playbook",
      body: "A practical guide to product-market fit, growth, and experimentation. With Mengying Li and Joe Kumar.",
      go: "View on Amazon",
      alt: "Growth Data Analytics Playbook cover",
    },
  },
  talks: {
    eyebrow: "My interview show",
    title: [`Long conversations with ${guestsFigure()} guests`],
    intro:
      "Since 2020. Researchers, founders, and investors on what they saw, why they were willing to bet, and how reality rewrote the answer. Mostly in Chinese, some in English.",
    guests: guestsFor("en", [
      "diamond",
      "xin",
      "bi",
      "tian",
      "acquired",
      "orosz",
      "raji",
      "vernal",
      "evans",
      "marco",
      "ryo",
      "zhou",
    ]),
    alsoLabel: "Also with",
    alsoAria: "More guests",
    also: [
      also("Howie Xu", "howie-xu"),
      also("Wei Manfredi", "wei-manfredi"),
      also("Liu Jia", "liu-jia"),
      also("Kevin Chen", "kevin-chen"),
      also("Yang Ying", "yang-ying"),
      also(
        "Chang She",
        "https://www.superlinear.academy/c/ai-resources/lancedb"
      ),
      also("Richard Liu", "richard-liu"),
      also("Dai Yusen", "dai-yusen"),
      also("Devin Dong", "devin-dong"),
      also("Vivian Wang", "vivian-wang"),
      also("Indigo", "indigo"),
      also("Fan Deng", "fan-deng"),
      also("Howard Li", "howard-li"),
      also("Eugene Wang", "eugene-wang"),
      also("Leon", "leon"),
    ],
    stage: {
      image: "/english-network/acquired.webp",
      alt: "On the Significance Summit stage with Ben Gilbert and David Rosenthal of Acquired",
      caption: "Significance Summit × Acquired",
    },
    all: `Browse all ${GUEST_COUNT} guests`,
    subscribe: "Subscribe on YouTube",
  },
  writing: {
    // The Chinese chapter in English (2026-12-03): the public calls that were essays and the essays,
    // as one list. The ChatGPT essay has no English version here, so its note says so.
    // By weight like the Chinese list (2026-12-20), with what exists in English: nouns and verbs
    // leads. The ChatGPT essay, first in Chinese, is in Chinese only and stays at the end; the
    // Florence essay has no English version.
    eyebrow: "Writing",
    title: ["Selected essays"],
    intro:
      "Questions that keep coming up in teaching, interviews, and building. Most are English versions of essays first written in Chinese.",
    essays: [
      {
        date: "2026.04",
        title:
          "Why Everyone Is Learning the Nouns, but the Real Gap Comes from the Verbs",
        line: "Nouns are parts. Verbs are the ability to assemble.",
        href: "https://www.superlinear.academy/c/ai-resources-en/why-everyone-is-learning-the-nouns-but-the-real-gap-comes-from-the-verbs",
      },
      {
        date: "2026.11",
        title: "The next breakthrough for AI agents is the file system",
        line: "What agents need is one set of files that belongs to you, the same copy everywhere, read and written by you and by your agents.",
        href: LINKS.fileSystemEssayEn,
      },
      {
        date: "2026.11",
        title:
          "Behind AIE Shanghai: How a Small Team Quietly Absorbed Dozens of Rounds of Changes with AI",
        line: "Being AI-native doesn’t mean using AI at every step. It means finding the one constraint that binds hardest, and using AI to widen it.",
        href: "https://yuzheng.substack.com/p/behind-aie-shanghai-how-a-small-team",
      },
      {
        date: "2026.09",
        title: "Jev and the AI Narrative Trap",
        line: "A new technology can win every comparison you are shown and still be the wrong thing to learn.",
        href: "https://yuzheng.substack.com/p/jev-and-the-ai-narrative-trap",
      },
      {
        date: "2026.04",
        title: "The Six Levels of AI Products",
        line: "Knowing how to build things with AI coding does not mean knowing how to build AI systems.",
        href: "https://www.superlinear.academy/c/ai-resources-en/ai-products-levels",
      },
      {
        date: "2026.04",
        title: "Quality and AI",
        line: "AI can only handle “goodness that has already been defined,” while you can feel “goodness that hasn’t yet been defined.”",
        href: "https://www.superlinear.academy/c/ai-resources-en/quality-and-ai-why-the-most-irreplaceable-human-capacity-is-knowing-it-s-good-at-a-glance",
      },
      {
        date: "2023.02",
        note: "Written before GPT-4, in Chinese",
        title: "The five most important questions about ChatGPT",
        line: "ChatGPT is a natural-language computer, close to the ideal way for people to call on data and compute.",
        href: LINKS.chatgptEssay,
      },
    ] as Essay[],
  },
  ask: {
    eyebrow: "AI Q&A",
    title: "Ask Lizheng",
    body: `Stuck on something? Ask here first. An AI answers mainly from what I have written and said, mostly in Chinese: ${askCorpusLine("en")}. Every paragraph links back to its source.`,
    cta: "Open Ask Lizheng",
    examplesLabel: "Questions you could bring",
    examples: [
      "I built a project with AI. How do I know I actually learned something?",
      "I’m busier than ever. How can I tell if I’m doing fake work?",
    ],
    openContext: {
      title: "Want to build your own?",
      body: "The material behind Ask Lizheng is open source on GitHub as Open Context, ready for your own Q&A tool or agent.",
      cta: "View on GitHub",
      href: LINKS.openContext,
    },
  },
  city: {
    eyebrow: "Superlinear Academy",
    // The Chinese chapter, said in English (2026-12-01): the title of his essay, the principle
    // behind it, then what the academy is. (Until then: "We’re building a city.") Each paragraph
    // is three lines beside the title on a laptop, so the chapter still fits one screen.
    title: ["You need people who show you", "how good the work can be."],
    why: [
      "Spend enough time with them and you start expecting more of yourself. ",
    ],
    intro: ["A Chinese-language community for AI practitioners worldwide"],
    insideLabel: "What’s inside Superlinear Academy",
    inside: [
      {
        title: "Read in-depth essays",
        body: "My co-founder Yage and I write on how AI works, how to build with it, and what it changes, past the news to the mechanism.",
        href: LINKS.knowledgeBankEn,
      },
      {
        title: "Share what you build",
        body: "Members post what they build with AI, with tryouts, questions, and suggestions in the comments.",
        href: LINKS.projects,
      },
      {
        title: "Watch open trainings",
        body: "AI sessions for teams at Tencent, Xiaohongshu, Meituan, and others, open to watch (in Chinese).",
        href: LINKS.openTrainings,
      },
      {
        title: "Find collaborators",
        body: "Members post collaborations and roles, and companies come here to hire AI talent.",
        href: LINKS.collaborate,
      },
    ],
    field: {
      label: count =>
        `Community map: ${count} dots, one per member, brighter for more posts and comments`,
      fallbackLabel: `Community sketch: ${membersFigure(MAP_MEMBERS)} dots, one per member`,
      caption: count => [
        `${count} dots, one for each real member.`,
        "The brighter the dot, the more they have posted and commented. Every dot opens a member’s profile.",
      ],
      fallbackCaption: [
        `${membersFigure()} members learn, share, and discuss here.`,
        "",
      ],
      updated: date => `Member data updated ${date}`,
      open: "Open this member’s profile",
      openNamed: name => `Open ${name}’s profile`,
      joined: (year, month) => `Joined ${MONTHS[month - 1]} ${year}`,
      posts: count => (count === 1 ? "post" : "posts"),
      comments: count => (count === 1 ? "comment" : "comments"),
      separator: ". ",
      random: "At random",
      randomLabel: "Meet a random member",
      find: {
        label: "Find a member by name",
        placeholder: "Find a member by name",
        empty: query => `No member named “${query}”.`,
      },
      join: "Join the free community",
    },
    window: {
      caption: count => [
        `${count} lights, one for each real member.`,
        "The lines between them are the comments and likes they have left each other.",
      ],
      label: (count, links) =>
        `Community map: ${count} members and ${links} connections. Click a light to see who it is.`,
      skyline: {
        totals: (count, links) => [
          `${count} members`,
          `${links} comments and likes`,
        ],
        caption: [
          "One window per member. ",
          "Brighter lines mean more interactions.",
        ],
        drag: () => "Drag sideways, pinch to zoom",
        beyond: count => `${count} more`,
        zoom: {
          label: "Zoom the city",
          larger: "Zoom in",
          smaller: "Zoom out",
          all: "Fit city",
        },
        month: (year, month) => `${MONTHS[month - 1]} ${year}`,
        label: (count, months) =>
          `The community's skyline: ${count} members, a window each, in ${months} buildings by the month they joined. Brighter windows mean more contacts. Brighter lines mean more interactions. Pick a window to explore.`,
      },
      enter: "Community map",
      enterShort: "Map",
      linked: count => (count === 1 ? "person in touch" : "people in touch"),
      hint: "Click for their profile and connections",
      profile: "Open their profile",
      explore: "See who they’re connected to",
      close: "Close",
      someone: "A member",
    },
  },
  wall: {
    eyebrow: "Superlinear Academy · Member projects",
    title: "MAKE WHAT LASTS: what members have built with AI",
    caption: [
      "Every picture inside these letters is something a member built with AI.",
      `${PROJECTS_FIGURE} projects, with new ones every day. Most are written up in Chinese.`,
    ],
    enter: "Open the project wall",
  },
  join: {
    eyebrow: "Join Superlinear Academy",
    title: ["Three ways into the city."],
    intro:
      "Start with the free community. For structured learning, take AI Builders; to keep up over the long run, join Stay Superlinear.",
    paths: [
      {
        kind: "Free community",
        title: "Start here",
        body: "Come in and see what people are making with AI, then decide how far you want to go.",
        stats: [
          [membersFigure(), "members"],
          [PROJECTS_FIGURE, "project posts"],
        ],
        cta: "Join the free community",
        href: LINKS.community,
        main: true,
      },
      {
        kind: "Courses",
        title: "AI Builders",
        body: "Three self-paced courses. Yage helps you spot where AI is likely to go wrong. I help you figure out what’s worth building and who would use it.",
        stats: [
          ["3,000+", "paying learners"],
          ["5.0", "on Maven"],
        ],
        review: ["…this course helps you build the right mindset and empower you to teach yourself more effectively.", "Shuyang · OpenAI"],
        cta: "Explore the courses",
        href: LINKS.aiBuilders,
      },
      {
        kind: "Membership",
        title: "Stay Superlinear",
        body: "Deep News on the day's AI stories, a monthly live Q&A with Yage and me, and 12+ closed-door masterclasses a year.",
        stats: [["12+", "masterclasses a year"]],
        cta: "Explore the membership",
        href: LINKS.stay,
      },
    ],
    enterprise: {
      title: "AI training for teams",
      body: "Team seats, private cohorts, course customization.",
      price: ["Fully custom programs", "$100,000+"],
      cta: "Enterprise",
      photo: {
        src: "/home/amazon-session.webp",
        caption: "With Yage at Amazon: Build useful things (with AI)",
      },
    },
  },
  invite: {
    title: ["What lasts", "starts small."],
    body: "Pick one thing you can own from judgment to consequence, and that someone else is free to reject. Make it, then show it to real people.",
    primary: "Join the free community",
    secondary: "Work with me",
    shop: "Visit the shop",
  },
};

export const HOME_COPY: Record<Lang, HomeCopy> = { zh, en };
export type { HomeCopy };
