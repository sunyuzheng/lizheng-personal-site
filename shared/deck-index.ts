import type { SiteLang } from "./page-meta.ts";

export type DeckCollection = "enterprise" | "public";

export type DeckCategory =
  | "data-decision"
  | "strategy-knowledge"
  | "engineering-organization"
  | "builder-work"
  | "product-delivery";

export type DeckLanguage = "zh" | "en";
export type DeckLinkKind = "deck" | "replay" | "pending";

export interface LocalizedText {
  en: string;
  zh: string;
}

export interface DeckEntry {
  id: string;
  collection: DeckCollection;
  category: DeckCategory;
  organization: string;
  occasion?: LocalizedText;
  title: string;
  shortTitle?: string;
  date: string;
  language: DeckLanguage;
  audience: LocalizedText;
  takeaway: LocalizedText;
  /** The slides: where the deck itself plays. */
  href?: string;
  /**
   * The web version on this site (/decks/<slug>), written at build time by scripts/deck-pages.ts from
   * content/decks/pages/. Cards open it first; the page links back to `href` to play the slides.
   */
  page?: string;
  /** Selected slides on this site support an interactive ?embed=N view inside the reader. */
  inlineSlides?: number[];
  alternateEdition?: {
    title: string;
    language: DeckLanguage;
    href: string;
    page?: string;
  };
  linkKind: DeckLinkKind;
  passwordProtected?: boolean;
  secondaryHref?: string;
  secondaryLinkKind?: Exclude<DeckLinkKind, "pending">;
  sourceHref?: string;
  featured?: boolean;
  accent: string;
  keywords: string[];
}

export interface DeckCategoryDefinition {
  id: DeckCategory;
  label: LocalizedText;
  description: LocalizedText;
}

export const DECK_CATEGORIES: DeckCategoryDefinition[] = [
  {
    id: "data-decision",
    label: { en: "Data & decisions", zh: "数据与决策" },
    description: {
      en: "How AI changes the value of analysis, experimentation, and professional judgment.",
      zh: "当分析本身越来越便宜，数据团队的价值该往哪里走。",
    },
  },
  {
    id: "strategy-knowledge",
    label: { en: "Strategy & knowledge work", zh: "战略与知识工作" },
    description: {
      en: "Turn judgment, context, and repeated research into systems that compound.",
      zh: "把判断、上下文和反复发生的研究，做成能够复利的系统。",
    },
  },
  {
    id: "engineering-organization",
    label: { en: "Engineering & organization", zh: "研发与组织转型" },
    description: {
      en: "Move beyond adoption metrics and redesign how teams build, evaluate, and learn.",
      zh: "不只统计工具采用率，而是重做团队构建、评估和学习的方式。",
    },
  },
  {
    id: "builder-work",
    label: { en: "From user to builder", zh: "从User到Builder" },
    description: {
      en: "Help non-engineering teams move from isolated prompts to end-to-end work.",
      zh: "让非研发团队从零散提问，走向可以交付结果的完整工作流。",
    },
  },
  {
    id: "product-delivery",
    label: { en: "Product & enterprise delivery", zh: "产品与大客户交付" },
    description: {
      en: "Use the customer frontier to improve both enterprise delivery and the product behind it.",
      zh: "让客户现场不只产生一次交付，也反过来推动产品和组织继续学习。",
    },
  },
];

export const DECK_LIBRARY: DeckEntry[] = [
  {
    id: "strategy-analysis",
    collection: "public",
    category: "data-decision",
    organization: "超线性学院",
    title: "战略分析的三个形态",
    date: "2026-12-16",
    language: "zh",
    audience: {
      en: "People who analyze a business, recommend a course of action or decide how to spend a budget",
      zh: "做业务分析、提建议或决定预算怎么花的人",
    },
    takeaway: {
      en: "What takes a strategy report from 60 to 90? Three stories from my work in games show how to change a leader’s mind, explain who gets what out of every 100 yuan, and turn an analysis into a budget proposal.",
      zh: "该调研的都调研了，事实准确，逻辑自洽，结构清楚。这样的战略报告，我觉得能打60分。怎么做到90分？我讲三个自己的故事，怎么颠覆老板原来的想法，怎么把混乱事情讲清楚，怎么把判断推到行动。",
    },
    href: "https://www.lizheng.ai/decks/strategy-analysis/slides",
    page: "/decks/strategy-analysis",
    inlineSlides: [11, 13],
    linkKind: "deck",
    accent: "#08766c",
    keywords: [
      "战略分析", "数据分析", "广告归因", "反事实", "分账", "预算", "增量", "战略汇报",
      "strategy", "attribution", "experiments", "incrementality",
    ],
  },
  {
    id: "zimeiti-shouyi-2026",
    collection: "public",
    category: "builder-work",
    organization: "超线性学院",
    occasion: {
      en: "Superlinear Academy community livestream · with Jiabin Lu",
      zh: "超线性学院社区直播·立正×Jiabin Lu",
    },
    title: "自媒体不是玄学，是手艺",
    date: "2026-11-24",
    language: "zh",
    audience: {
      en: "Engineers and professionals who keep exploring side projects while their own channel sits half-done, and anyone who thinks going viral is a matter of luck",
      zh: "到处探索副业、自媒体却迟迟没做好的工程师和打工人，和觉得火不火全看运气的人",
    },
    takeaway: {
      en: "It took Yuzheng 73 videos to get the first one that brought in a thousand subscribers. Of his 629 videos, only 20 ever did. You only see other people's hits, never the hundreds that missed, which is why content looks like luck when it is a craft. The first half is the why: every side project ends up stuck at the same place, not knowing anyone who will pay. Building a brand takes hundreds of millions in ads a year, while a face is remembered after one look, and one 28-minute video has been watched for 25,000 hours. Saying you want to make money while leaving the cheapest, highest-leverage move undone is a question of attitude. The second half is the how: a feel for the medium can be trained, every stage of a piece has a number in the analytics, three months out of 83 account for 28% of all subscribers, and what it takes to really commit.",
      zh: "立正发到第73个视频，才出了第一个涨粉过千的。他的629个视频里，带来上千订阅的只有20个。你刷到的是别人中了的那几个，没中的那几百个看不见，所以自媒体看起来像玄学，其实它是手艺。上半场讲为什么要做：每条副业的路最后都卡在同一个地方，不认识会付钱的人。打造一个品牌一年要两三亿广告，一张人脸看一次就记住。一期28分钟的视频被看了两万五千小时。嘴上说想赚钱却放着这件成本最低、杠杆最大的事不做，是态度问题。下半场讲怎么做：网感练得出来，一条内容的每个环节后台都有一个数，83个月里3个月占了28%的订阅，以及怎么才算死磕。",
    },
    href: "https://www.lizheng.ai/decks/zimeiti/slides",
    page: "/decks/zimeiti",
    linkKind: "deck",
    accent: "#238343",
    keywords: [
      "content creation",
      "personal brand",
      "leverage",
      "craft",
      "YouTube analytics",
      "show your face",
      "自媒体",
      "露脸",
      "个人品牌",
      "杠杆",
      "手艺",
      "死磕",
      "YouTube后台",
      "打工人",
      "做题家",
      "超线性学院",
    ],
  },
  {
    id: "end-of-fake-work-2026",
    collection: "public",
    category: "strategy-knowledge",
    organization: "刘润直播间",
    occasion: {
      en: "Liu Run's livestream · talk on the book 《真本事》",
      zh: "刘润直播间·《真本事》作者分享",
    },
    title: "假工作的终结",
    date: "2026-10-29",
    language: "zh",
    audience: {
      en: "Professionals and managers who stay busy all week but can't say what their work changed, and anyone asking what still counts once AI can write the reports",
      zh: "忙了一周却说不清做成了什么的职场人和管理者，和在想AI能写报告以后什么还值钱的人",
    },
    takeaway: {
      en: "Fake work swaps value that is hard to measure for actions that are easy to see. AI makes looking busy nearly free, so fake work will first explode and then lose its price. We could never tell real from fake because the visible layer of reports, plans and decks was costly to produce and served as a proxy for the skill below the waterline. That proxy has now failed, so we have to look directly at judgment and at what it grows from: a world model shaped by the scientific method, and craft shaped by practice. What most people lack is the ability, the habits and the mechanisms to see it.",
      zh: "假工作，是用看得见的动作代替难以衡量的价值。AI让“看起来很努力”几乎免费，假工作会先爆炸，再贬值。以前分不清真假，是因为水面上的汇报和方案生产起来贵，一直被当成水面下真本事的代理指标；现在这个指标失效了，只能直接看水面下：判断，和长出判断的世界模型与手艺。世界模型用科学方法论塑造，手艺用实践塑造。多数人缺的，是看见它的能力、习惯和机制。",
    },
    href: "https://www.lizheng.ai/decks/end-of-fake-work/slides",
    page: "/decks/end-of-fake-work",
    linkKind: "deck",
    accent: "#EE4B2B",
    keywords: [
      "fake work",
      "real skills",
      "proxy metric",
      "judgment",
      "craft",
      "world model",
      "Liu Run",
      "假工作",
      "真本事",
      "代理指标",
      "冰山",
      "判断",
      "手艺",
      "世界模型",
      "刘润直播间",
    ],
  },
  {
    id: "what-ai-cant-give-2026",
    collection: "public",
    category: "builder-work",
    organization: "课代表立正",
    occasion: {
      en: "Open class · long-form video",
      zh: "公开课·长视频",
    },
    title: "AI都会教你了，为什么还要上课？",
    date: "2026-10-28",
    language: "zh",
    audience: {
      en: "Chinese-speaking learners deciding whether a class is still worth it now that AI can teach, and people who have watched plenty but still can't get results",
      zh: "想学AI、在想还要不要上课的中文学习者，和看了很多却用不好的人",
    },
    takeaway: {
      en: "AI has made answers nearly free. What a class still has to teach is what AI can't hand you: the judgment below the waterline, and the drive to build it. Judgment comes from a world model, shaped by the scientific method, and from craft, shaped by practice; the parts that can be said, we turn into lessons. The drive leaks into watching videos and into anxiety; small concrete loops and someone beside you bring it back.",
      zh: "AI让答案几乎免费，一门课要上的，是AI给不了的两样：水面下的判断，和把它练出来的那股劲。判断来自世界模型和手艺：用科学方法论塑造世界模型，用实践塑造手艺；能说出来的部分我们做成课。劲常漏到看视频和焦虑里，靠具体的小闭环和旁边有人补回来。",
    },
    href: "https://www.lizheng.ai/decks/what-ai-cant-give/slides",
    page: "/decks/what-ai-cant-give",
    linkKind: "deck",
    accent: "#FFD43B",
    keywords: [
      "learning AI",
      "AI course",
      "world model",
      "craft",
      "judgment",
      "学AI",
      "AI课",
      "冰山",
      "世界模型",
      "手艺",
      "技术直觉",
      "产品直觉",
    ],
  },
  {
    id: "waytoagi-silicon-valley-2026",
    collection: "public",
    category: "builder-work",
    organization: "通往AGI之路",
    occasion: {
      en: "Livestream: What can you actually see in Silicon Valley now?",
      zh: "直播「现在去硅谷，到底能看到什么？」",
    },
    title: "差的不是人，是市场",
    date: "2026-10-16",
    language: "zh",
    audience: {
      en: "Chinese-speaking AI practitioners and learners following the US–China AI gap",
      zh: "关心中美AI差距的中文AI从业者与学习者",
    },
    takeaway: {
      en: "Between the US and China, the people are on par and the markets are far apart: US companies pay for software, so AI becomes productivity, while in China much of the compute goes to content such as short dramas. You can't change the market, but you decide how you use AI: practice the verbs, install an agentic tool tonight, and manage AI by its results.",
      zh: "中美AI之间，人没有代差，市场差得很远：美国企业为软件买单，AI成了生产力；中国的算力很多流向了短剧。市场改变不了，怎么用AI自己说了算：练动词、今晚装一个Agentic工具、像管理者一样管结果。",
    },
    href: "https://www.lizheng.ai/decks/waytoagi-silicon-valley-2026/slides",
    page: "/decks/waytoagi-silicon-valley-2026",
    linkKind: "deck",
    featured: true,
    accent: "#97E2B2",
    keywords: [
      "WaytoAGI",
      "Silicon Valley",
      "US China AI",
      "agentic tools",
      "Claude Code",
      "通往AGI之路",
      "硅谷",
      "中美AI",
      "结果确定性",
      "学AI",
    ],
  },
  {
    id: "columbia-fake-work-fake-learning-2026",
    collection: "public",
    category: "builder-work",
    organization: "Columbia University",
    occasion: {
      en: "Guest session · October 2, 2026",
      zh: "哥伦比亚大学Guest Session · 2026年10月2日",
    },
    title: "The End of Fake Learning",
    date: "2026-10-02",
    language: "en",
    audience: {
      en: "Undergraduate and graduate students building with AI",
      zh: "使用AI开展实践的本科生与研究生",
    },
    takeaway: {
      en: "What it means to learn when AI can do the work: why your feeling of learning is often backwards, why AI is most dangerous when it’s right, and how to use it as a spotter instead of a forklift.",
      zh: "当AI能替你完成任务，怎样才算真正学会？为什么学会的感觉常常是反的，为什么AI做对的时候最危险，以及怎样把AI当保护员，而不是叉车。",
    },
    href: "https://www.lizheng.ai/decks/fake-work-fake-learning/slides",
    page: "/decks/fake-work-fake-learning",
    alternateEdition: {
      title: "假学习的终结",
      language: "zh",
      href: "https://www.lizheng.ai/decks/fake-work-fake-learning/zh/slides",
      page: "/decks/fake-work-fake-learning/zh",
    },
    linkKind: "deck",
    featured: true,
    accent: "#238343",
    keywords: [
      "Columbia",
      "fake work",
      "fake learning",
      "AI learning",
      "tutorial",
      "transfer",
      "哥伦比亚大学",
      "假工作",
      "假学习",
    ],
  },
  {
    id: "aie-shanghai-2026",
    collection: "enterprise",
    category: "product-delivery",
    organization: "AI Engineer Shanghai",
    occasion: {
      en: "Partnership briefing for the Shanghai AI industry association",
      zh: "上海市人工智能行业协会合作会谈",
    },
    title: "把全球AI工程师网络与上海产业生态连接起来",
    date: "2026-08-24",
    language: "zh",
    audience: {
      en: "Industry associations, technology companies, and ecosystem partners",
      zh: "产业协会、技术企业与生态合作方",
    },
    takeaway: {
      en: "Introduce the joint operating team, show how AIE creates a two-way bridge between Shanghai and the global AI engineering network, and define a focused first cooperation package with the association.",
      zh: "介绍共同运营团队，说明AIE如何让全球工程资源进入上海、也帮助中国AI企业连接国际市场，并与协会确认一个边界清楚的首轮合作包。",
    },
    href: "https://www.lizheng.ai/decks/aie-shanghai-2026/slides",
    page: "/decks/aie-shanghai-2026",
    linkKind: "deck",
    featured: true,
    accent: "#238343",
    keywords: [
      "AI Engineer",
      "AIE Shanghai",
      "open source",
      "AI infrastructure",
      "physical AI",
      "上海",
      "产业合作",
      "技术会议",
    ],
  },
  {
    id: "binance-data-analytics-ai",
    collection: "enterprise",
    category: "data-decision",
    organization: "Binance",
    occasion: {
      en: "Data Analytics team session",
      zh: "Data Analytics团队分享",
    },
    title: "AI时代，Data Analytics要重新定义自己",
    date: "2026-07-31",
    language: "zh",
    audience: {
      en: "Data analysts and analytics leaders",
      zh: "数据分析师与分析负责人",
    },
    takeaway: {
      en: "When AI can produce analysis directly, the durable advantage moves from output volume to problem framing, evidence, and decision quality.",
      zh: "当AI能直接完成分析，数据团队的价值要从产出数量，转向问题定义、证据和决策质量。",
    },
    href: "https://binance-data-analytics-ai.vercel.app",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/binance-data-analytics-ai",
    featured: true,
    accent: "#D7FF64",
    keywords: ["data analytics", "decision", "judgment", "binance", "数据分析"],
  },
  {
    id: "pinterest-data-science",
    collection: "enterprise",
    category: "data-decision",
    organization: "Pinterest",
    occasion: {
      en: "Data Science team session",
      zh: "Data Science团队分享",
    },
    title: "Augmenting Data Science in the AI Era",
    date: "2025-01-16",
    language: "en",
    audience: { en: "Data scientists", zh: "数据科学家" },
    takeaway: {
      en: "AI should expand the questions a data scientist can answer—not merely shorten the time to the next query.",
      zh: "AI不只把下一条查询写得更快，更应该扩大数据科学家能够回答的问题。",
    },
    href: "https://www.superlinear.academy/c/public/sections/900177/lessons/3409683",
    linkKind: "replay",
    accent: "#FF6B78",
    keywords: ["pinterest", "data science", "augmentation", "数据科学"],
  },
  {
    id: "tencent-judgment-engineering",
    collection: "enterprise",
    category: "strategy-knowledge",
    organization: "Tencent IEG",
    occasion: {
      en: "Delivered · Judgment Engineering strategy briefing",
      zh: "已交付 · Judgment Engineering战略汇报",
    },
    title: "什么是好的战略分析？",
    date: "2026-07-09",
    language: "zh",
    audience: {
      en: "Strategy, business analysis, and AI leaders",
      zh: "战略、商业分析与AI负责人",
    },
    takeaway: {
      en: "A strong strategic analysis challenges the starting view, clarifies what is tangled, and turns judgment into action. AI can build the 60-point factual base; people must push the judgment to 90.",
      zh: "好的战略分析，不只是把信息写得更完整。它要颠覆原有判断、讲清混乱，再把判断推到行动。AI把事实底座做到60分，人负责把判断推到90分。",
    },
    href: "https://www.lizheng.ai/decks/tencent-judgment-engineering",
    linkKind: "deck",
    passwordProtected: true,
    featured: true,
    accent: "#FFB15C",
    keywords: [
      "tencent",
      "judgment engineering",
      "strategy",
      "strategic analysis",
      "AI native",
      "腾讯",
      "什么是好的战略分析",
      "战略分析",
    ],
  },
  {
    id: "tencent-game-strategy",
    collection: "enterprise",
    category: "strategy-knowledge",
    organization: "腾讯游戏战略",
    occasion: {
      en: "May 2026 session edition",
      zh: "2026年5月现场版",
    },
    title: "战略研究的第三界面",
    date: "2026-05-07",
    language: "zh",
    audience: {
      en: "Strategy researchers and leaders",
      zh: "战略研究者与负责人",
    },
    takeaway: {
      en: "Strategy teams do not lack information. The scarce work is turning information into organizational judgment—and preserving the context so the next cycle starts further ahead.",
      zh: "战略研究不缺信息；真正稀缺的是把信息变成组织判断，并让每一轮研究留下可以继续复利的上下文。",
    },
    href: "https://tencent-game-strategy-ai-enablement.vercel.app",
    page: "/decks/tencent-game-strategy",
    linkKind: "deck",
    accent: "#FB923C",
    keywords: [
      "tencent",
      "game",
      "strategy",
      "research",
      "context",
      "腾讯游戏",
      "战略研究",
    ],
  },
  {
    id: "linkedin-engineering-ai",
    collection: "enterprise",
    category: "engineering-organization",
    organization: "LinkedIn",
    occasion: {
      en: "Engineering leadership briefing",
      zh: "研发管理者分享",
    },
    title: "Common Misconceptions in AI Transformation for Engineering Teams",
    shortTitle: "AI Transformation for Engineering Teams",
    date: "2026-05-26",
    language: "en",
    audience: {
      en: "Engineering and technical leaders",
      zh: "研发与技术负责人",
    },
    takeaway: {
      en: "AI adoption is not transformation. The real work is changing how a team builds, evaluates, and learns.",
      zh: "工具用起来，不等于组织完成了转型。真正要变的是团队构建、评估和学习的方式。",
    },
    href: "https://linkedin-engineering-ai.vercel.app",
    page: "/decks/linkedin-engineering-ai",
    linkKind: "deck",
    featured: true,
    accent: "#76A7FF",
    keywords: [
      "linkedin",
      "engineering",
      "transformation",
      "AI native",
      "研发",
    ],
  },
  {
    id: "tencent-academy-engineering",
    collection: "enterprise",
    category: "engineering-organization",
    organization: "腾讯学堂",
    occasion: {
      en: "Delivered enterprise session for engineering leaders",
      zh: "已交付 · 研发管理者企业培训",
    },
    title: "研发团队AI转型的常见误区与正确坐标系",
    date: "2026-05-27",
    language: "zh",
    audience: {
      en: "Engineering teams and leaders",
      zh: "研发团队与技术管理者",
    },
    takeaway: {
      en: "A useful transformation coordinate system separates tool usage, workflow redesign, and new organizational capability.",
      zh: "把工具使用、工作流重做和组织能力放进同一张坐标系，才能知道团队到底走到了哪一步。",
    },
    href: "https://html-deck-beta.vercel.app",
    page: "/decks/tencent-academy-engineering",
    linkKind: "deck",
    secondaryHref:
      "https://www.superlinear.academy/c/public/sections/900177/lessons/3964350",
    secondaryLinkKind: "replay",
    featured: true,
    accent: "#5EEAD4",
    keywords: [
      "tencent",
      "engineering",
      "transformation",
      "enterprise training",
      "研发",
      "腾讯学堂",
      "企业培训",
      "已交付",
    ],
  },
  {
    id: "amazon-stop-chatting",
    collection: "enterprise",
    category: "engineering-organization",
    organization: "Amazon",
    occasion: {
      en: "AI agent workshop",
      zh: "AI Agent工作坊",
    },
    title: "Stop Chatting, Start Scaling",
    date: "2026-04-22",
    language: "en",
    audience: {
      en: "Technical and non-technical builders",
      zh: "技术与非技术Builder",
    },
    takeaway: {
      en: "Move from one-off chats to agentic loops with context, evaluation, and standards that survive the first request.",
      zh: "从一次性聊天走向有上下文、有评估、有标准，而且第二次还能继续工作的Agent系统。",
    },
    href: "https://deck-pi-three.vercel.app",
    page: "/decks/amazon-stop-chatting",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/stop-chatting-start-scaling",
    accent: "#A7F3D0",
    keywords: ["amazon", "agent", "coding", "context", "evaluation"],
  },
  {
    id: "meituan-user-to-builder",
    collection: "enterprise",
    category: "builder-work",
    organization: "美团",
    occasion: {
      en: "Company-wide AI session",
      zh: "全员AI分享",
    },
    title: "从User到Builder：AI时代的个人进化指南",
    date: "2026-06-10",
    language: "zh",
    audience: {
      en: "Company-wide, cross-functional teams",
      zh: "全员，以非研发团队为主",
    },
    takeaway: {
      en: "When non-engineers can build, the ceiling moves from using a tool well to redesigning an entire workflow.",
      zh: "当非研发同学也能build，能力上限就从用好一个工具，变成重做一整段工作流。",
    },
    href: "https://www.superlinear.academy/c/public/sections/900177/lessons/4030640",
    linkKind: "replay",
    accent: "#FFD84D",
    keywords: ["meituan", "builder", "workflow", "美团", "非研发"],
  },
  {
    id: "xiaohongshu-productivity",
    collection: "enterprise",
    category: "builder-work",
    organization: "小红书",
    occasion: {
      en: "Company-wide productivity session",
      zh: "公司级生产力分享",
    },
    title: "从30%到x10：AI时代的个人生产力跃迁",
    date: "2026-06-02",
    language: "zh",
    audience: {
      en: "Content, product, operations, and business teams",
      zh: "内容、产品、运营与商业团队",
    },
    takeaway: {
      en: "When production gets cheaper, judgment, context, trust, and coordination become more valuable.",
      zh: "当生产变便宜，判断、上下文、信任和协作会变得更贵。",
    },
    href: "https://www.superlinear.academy/c/public/sections/900177/lessons/3990267",
    linkKind: "replay",
    featured: true,
    accent: "#FF788A",
    keywords: ["xiaohongshu", "productivity", "content", "小红书", "生产力"],
  },
  {
    id: "sisi-ai-value",
    collection: "enterprise",
    category: "builder-work",
    organization: "斯斯·小私董",
    occasion: {
      en: "AI internal workshop",
      zh: "AI内训",
    },
    title: "从“会用AI”到“用AI创造价值”",
    date: "2026-03-21",
    language: "zh",
    audience: {
      en: "Creators and small-business operators",
      zh: "内容创业者与小企业经营者",
    },
    takeaway: {
      en: "The gap between using AI and creating value with it is a better problem, a complete workflow, and a reusable asset.",
      zh: "会用AI和用AI创造价值之间，差的是一个更好的问题、一条完整工作流和一份可复用资产。",
    },
    href: "https://sisi-internal-training-deck.ai-builders.space",
    page: "/decks/sisi-ai-value",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/sisi-internal-training-deck",
    accent: "#F9A8D4",
    keywords: ["creator", "small business", "AI value", "内训", "私董"],
  },
  {
    id: "tencent-ieg-intensive-bootcamp",
    collection: "enterprise",
    category: "product-delivery",
    organization: "腾讯游戏IEG",
    occasion: {
      en: "Three-track custom training proposal · public-safe edition",
      zh: "三方向定制培训方案 · 脱敏公开版",
    },
    title: "腾讯游戏AI Intensive Bootcamp",
    date: "2026-03-16",
    language: "zh",
    audience: {
      en: "Game development teams and learning leaders",
      zh: "游戏开发团队与人才发展负责人",
    },
    takeaway: {
      en: "Enterprise AI training should start with real role-level constraints, then connect capability progression, project practice, and reusable organizational assets.",
      zh: "企业AI培训不该从通用工具清单开始，而要从真实岗位瓶颈出发，把能力进阶、项目实践和组织沉淀设计在一起。",
    },
    href: "https://ai-coding-app-deck.ai-builders.space/assets/Superlinear_x_IEG_Desensitized.pdf",
    linkKind: "deck",
    featured: true,
    accent: "#6EE7B7",
    keywords: [
      "tencent",
      "IEG",
      "bootcamp",
      "enterprise training",
      "context",
      "agent",
      "腾讯游戏",
      "企业培训",
      "定制课程",
    ],
  },
  {
    id: "fake-work-2026",
    collection: "public",
    category: "strategy-knowledge",
    organization: "课代表立正",
    occasion: {
      en: "Long-form video argument · public cue-card edition",
      zh: "长视频论证·公开口播导航卡",
    },
    title: "AI会让假工作先爆炸，再贬值",
    date: "2026-09-01",
    language: "zh",
    audience: {
      en: "Knowledge workers and leaders rethinking what remains valuable when AI makes work evidence abundant",
      zh: "正在重新理解AI时代什么工作仍然值钱的知识工作者与管理者",
    },
    takeaway: {
      en: "AI first makes reports, plans, and other work evidence abundant. As those signals lose scarcity, value moves back toward problems, judgment, responsibility, and real-world results.",
      zh: "AI会先让报告、方案和其他工作证据泛滥；当这些信号失去稀缺性，真正值钱的会重新回到问题、判断、责任与现实结果。",
    },
    href: "https://www.lizheng.ai/decks/fake-work/slides",
    page: "/decks/fake-work",
    linkKind: "deck",
    featured: true,
    accent: "#72D893",
    keywords: [
      "fake work",
      "knowledge work",
      "AI and work",
      "organizational incentives",
      "假工作",
      "知识工作",
      "组织激励",
      "做点真东西",
    ],
  },
  {
    id: "ai-side-income-career-capital",
    collection: "public",
    category: "builder-work",
    organization: "课代表立正",
    occasion: {
      en: "Public talk deck · Career capital edition",
      zh: "AI副业公开演讲·职业复利版",
    },
    title: "AI副业，别越做越不值钱",
    date: "2026-08-21",
    language: "zh",
    audience: {
      en: "Programmers and AI builders exploring side projects",
      zh: "正在考虑AI副业、独立产品或一人公司的技术从业者",
    },
    takeaway: {
      en: "A side project is not only an income bet; it allocates time, reputation, and career capital. Use three ledgers—cash, commercial evidence, and durable assets—to decide when to stop, pivot, or double down.",
      zh: "AI副业表面上是找项目，实质上是在配置时间、信誉与职业资本。用现金、商业证据和竞争力三本账，决定何时停止、转向或加码。",
    },
    href: "https://www.lizheng.ai/decks/ai-side-income-career-capital/slides",
    page: "/decks/ai-side-income-career-capital",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/ai-side-income-2026",
    featured: true,
    accent: "#238343",
    keywords: [
      "AI side income",
      "side project",
      "growth",
      "indie hacker",
      "AI副业",
      "独立开发",
      "增长",
      "一人公司",
      "职业资本",
      "商业证据",
    ],
  },
  {
    id: "ai-side-income-commercial-gates",
    collection: "public",
    category: "builder-work",
    organization: "课代表立正",
    occasion: {
      en: "Public talk deck · Commercial gates edition",
      zh: "AI副业公开演讲·商业门槛版",
    },
    title: "AI副业，从做出来到持续赚钱",
    date: "2026-08-21",
    language: "zh",
    audience: {
      en: "Programmers and AI builders exploring side projects",
      zh: "正在考虑AI副业、独立产品或一人公司的技术从业者",
    },
    takeaway: {
      en: "AI makes building cheaper, but durable income still depends on demand, distribution, trust, retention, margin, and the willingness to keep taking responsibility.",
      zh: "AI降低了构建成本，却没有替你完成需求、分发、信任、留存、毛利和长期责任。",
    },
    href: "https://www.lizheng.ai/decks/ai-side-income-commercial-gates/slides",
    page: "/decks/ai-side-income-commercial-gates",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/ai-side-income-2026",
    featured: true,
    accent: "#155D30",
    keywords: [
      "AI side income",
      "side project",
      "business model",
      "distribution",
      "retention",
      "AI副业",
      "独立开发",
      "持续赚钱",
      "商业门槛",
    ],
  },
  {
    id: "tsvc-netease-ai-learning",
    collection: "public",
    category: "builder-work",
    organization: "TSVC×网易新闻",
    occasion: {
      en: "Joint public online session",
      zh: "联合线上公开分享",
    },
    title: "普通人应该怎么学AI",
    date: "2026-06-26",
    language: "zh",
    audience: {
      en: "Professionals and investors without a technical background",
      zh: "非技术背景的职场人与投资者",
    },
    takeaway: {
      en: "The useful leap is not from one chatbot to another. It is from isolated conversations to a personal AI work system that compounds.",
      zh: "真正有用的跨越，不是从一个聊天工具换到另一个，而是从零散对话走向能够复利的个人AI工作系统。",
    },
    linkKind: "pending",
    accent: "#FDE68A",
    keywords: [
      "TSVC",
      "NetEase News",
      "AI learning",
      "网易新闻",
      "普通人学AI",
      "个人AI系统",
    ],
  },
  {
    id: "fde-enterprise-engineering",
    collection: "public",
    category: "product-delivery",
    organization: "Superlinear Academy",
    occasion: {
      en: "Public product and organization talk",
      zh: "产品与组织公开分享",
    },
    title: "FDE模式：从Statsig Enterprise Engineering看产品化的大客户交付",
    date: "2026-06-06",
    language: "zh",
    audience: { en: "Founders and product leaders", zh: "创始人与产品负责人" },
    takeaway: {
      en: "FDE is not merely onsite delivery. Done well, it turns the customer frontier into a high-speed product learning loop.",
      zh: "FDE不只是驻场交付；做对了，它会把客户现场变成高速的产品学习回路。",
    },
    href: "https://fde-enterprise-engineering-statsig.vercel.app",
    page: "/decks/fde-enterprise-engineering",
    linkKind: "deck",
    accent: "#C4B5FD",
    keywords: ["fde", "statsig", "enterprise engineering", "product", "大客户"],
  },
  {
    id: "opc-ai-leverage",
    collection: "public",
    category: "builder-work",
    organization: "XWZ OPC Founder Alliance",
    occasion: {
      en: "Founder workshop and live demo",
      zh: "创业者分享与现场Demo",
    },
    title: "用AI提效30%VS提效10倍，本质差别到底在哪儿？",
    date: "2026-05-21",
    language: "zh",
    audience: { en: "One-person-company founders", zh: "一人公司创业者" },
    takeaway: {
      en: "A 10x outcome rarely comes from a better prompt. It comes from changing the operating system around the work.",
      zh: "10倍提效很少来自一条更好的prompt，更多来自把工作背后的系统一起改掉。",
    },
    href: "https://opc-founder-alliance-ai-demo.vercel.app/deck/",
    page: "/decks/opc-ai-leverage",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/xwz-opc-ai-demo-kit",
    accent: "#C4B5FD",
    keywords: ["opc", "founder", "leverage", "workflow", "一人公司"],
  },
  {
    id: "seattle-ai-startup-summit",
    collection: "public",
    category: "builder-work",
    organization: "Seattle (AI) Startup Summit",
    occasion: {
      en: "Hands-on workshop",
      zh: "现场工作坊",
    },
    title: "Learning to Code When AI Does the Heavy Lifting",
    date: "2026-04-01",
    language: "en",
    audience: {
      en: "Founders and first-time builders",
      zh: "创业者与第一次build的人",
    },
    takeaway: {
      en: "When AI writes much of the code, beginners should learn to specify, inspect, debug, and own the result.",
      zh: "当AI写掉大部分代码，初学者更该学会定义、检查、调试，并对结果负责。",
    },
    href: "https://workshop-cursor-deck.ai-builders.space",
    page: "/decks/seattle-ai-startup-summit",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/workshop-cursor-deck",
    accent: "#C4B5FD",
    keywords: ["seattle", "coding", "cursor", "workshop", "startup"],
  },
  {
    id: "acemode-cursor",
    collection: "public",
    category: "builder-work",
    organization: "Superlinear × AceMode",
    occasion: {
      en: "Public online session",
      zh: "线上公开分享",
    },
    title: "从ChatGPT到Cursor：普通人如何抓住AI实战红利",
    date: "2026-03-27",
    language: "zh",
    audience: {
      en: "Knowledge workers and new builders",
      zh: "知识工作者与新Builder",
    },
    takeaway: {
      en: "The important move is not from one tool to another, but from asking for answers to building work that can be inspected and reused.",
      zh: "真正重要的不是从一个工具换到另一个工具，而是从要答案，走到做出能检查、能复用的东西。",
    },
    href: "https://acemode-deck.ai-builders.space",
    page: "/decks/acemode-cursor",
    linkKind: "deck",
    sourceHref: "https://github.com/sunyuzheng/acemode-deck",
    accent: "#C4B5FD",
    keywords: ["acemode", "cursor", "chatgpt", "builder", "实战"],
  },
];

export function localized(text: LocalizedText, lang: SiteLang) {
  return text[lang];
}

export function deckForLanguage(deck: DeckEntry, lang: SiteLang): DeckEntry {
  if (
    !deck.alternateEdition ||
    deck.alternateEdition.language !== lang ||
    !deck.href
  )
    return deck;
  return {
    ...deck,
    ...deck.alternateEdition,
    alternateEdition: {
      title: deck.title,
      language: deck.language,
      href: deck.href,
      page: deck.page,
    },
  };
}

export function categoryDefinition(category: DeckCategory) {
  const definition = DECK_CATEGORIES.find(item => item.id === category);
  if (!definition) throw new Error(`Unknown deck category: ${category}`);
  return definition;
}

export const ENTERPRISE_DECKS = DECK_LIBRARY.filter(
  deck => deck.collection === "enterprise"
);

export const PUBLIC_TALK_DECKS = DECK_LIBRARY.filter(
  deck => deck.collection === "public"
);
