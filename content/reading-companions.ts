// Original study prompts. Keep these outside translated articles, book chapters and speaker notes.
export type Companion = [string, string, string];
const book = "/book/growth-data-analytics-playbook";
const post = "/writing/statsig";
const deck = "/decks";
export const companions: Record<string, Companion> = {};
function pair(path: string, text: string, to: string, label: string) {
  if (companions[path] || path === to) throw new Error(path);
  companions[path] = [text, to, label];
}
const articles: [string, string, string, string][] = [
  [
    "pragmatic-data-science-launch",
    "分析师把基本概念讲清楚，会议的结果就会不同吗？听立正讲一次人人都同意、会后却没人行动的汇报。",
    "/ideas#evidence",
    "从一次汇报到一笔广告预算",
  ],
  [
    "novelty-effects",
    "上线第一天大家都来试，这些人下周还来吗？按第一次使用的日期把用户分组，分开看新鲜劲和回访。",
    book + "/5",
    "第 5 章 · 留住用户",
  ],
  [
    "hypothesis-testing-explained",
    "先写下一个值得为它上线的最小变化。再看看现在的流量，实验要跑多久才有机会看清这个变化？",
    post + "/speeding-up-a-b-tests-with-discipline",
    "实验太慢时，先改哪一步",
  ],
  [
    "technical-insights-to-a-scalable-experimentation-system",
    "让每个人都能开实验以后，谁能找回半年前失败的那一次？换到团队视角，看看重复的假设和重复的计算分别要怎么处理。",
    post + "/addressing-complexity-in-enterprise-scale-experimentation",
    "实验多到成千上万以后",
  ],
  [
    "what-is-a-b-testing-and-why-is-it-important",
    "试着把买家一分为二，再问一次，两组人会不会买到同一位卖家手里仅有的一件货？",
    post + "/marketplace-challenges-in-ab-testing",
    "当两组用户互相影响",
  ],
  [
    "meta-a-b-testing",
    "把商品图换成白底，点击和成交朝不同方向走，该看哪一个？回到用户最早得到产品价值的那一步，再选指标。",
    book + "/2",
    "第 2 章 · 价值的早期信号",
  ],
  [
    "hypothesis-testing-accept-null",
    "把同一份没有显著差异的报告交给两个人。一个要排除任何影响，另一个只关心会不会跌到需要回滚的程度。他们各自还缺什么？",
    post + "/hypothesis-testing-explained",
    "从标准误算到能发现的最小效应",
  ],
  [
    "how-ab-testing-platforms-make-data-science-more-interesting",
    "如果平台下周就能自动出完所有报告，分析师最该腾出时间追问哪一个实验？看看数字互相打架时还剩哪些判断。",
    post + "/why-ab-testing-is-ultimately-qualitative",
    "实验之外的取舍",
  ],
  [
    "balancing-scale-cost-performance-experimentation-systems",
    "同一张报表跑得更快，团队能提前做决定吗？把计算等待和等待样本的时间分开算。",
    post + "/speeding-up-a-b-tests-with-discipline",
    "怎样缩短一次实验",
  ],
  [
    "bayesian-vs-frequentist-statistics",
    "两种解读如果都会导向上线，争论就还没有改变决定。试着加入一条有根据的历史信息，再做一次判断。",
    post + "/informed-bayesian-ab-testing",
    "有信息的先验怎么用",
  ],
  [
    "correlation-vs-causation-guide",
    "留下来的人都做过某个动作，安排新用户做同一个动作有用吗？先猜一猜，最愿意主动尝试的人本来就有什么不同。",
    book + "/2",
    "第 2 章 · 找到早期信号",
  ],
  [
    "data-driven-marketing-attribution-shortcomings",
    "预算会上有人说，把用户的路径记得更完整，问题就解决了。试试用一次下载解释，再多记一条行为也填不上的空白是什么。",
    deck + "/strategy-analysis#slide-18",
    "游戏广告案例 · 缺失的反事实",
  ],
  [
    "informed-bayesian-ab-testing",
    "先验让区间变窄了，决策反而可能要等更久。回到实验开始前，把什么条件下停、什么条件下继续写出来。",
    book + "/10",
    "第 10 章 · 设计实验",
  ],
  [
    "marketplace-challenges-in-ab-testing",
    "让一个组的卖家多卖一件货，可能让另一组少卖一件。再看 Marketplace 的白底图实验，你会怎样检查全站的净变化？",
    post + "/meta-a-b-testing",
    "回到 Facebook Marketplace",
  ],
  [
    "why-ab-testing-is-ultimately-qualitative",
    "当收入上涨、用户信任却可能受损，谁来定什么代价可以接受？先沿着转化过程，找出这笔收入是从哪一步多出来的。",
    book + "/7",
    "第 7 章 · 转化和收入",
  ],
  [
    "marketing-attribution-models-tech-survey",
    "同一笔订单，用不同模型分给渠道的功劳不同。如果撤掉这个渠道，会少多少单？看看哪些模型有足够的信息回答。",
    post + "/data-driven-marketing-attribution-shortcomings",
    "给渠道分功劳与估计增量",
  ],
  [
    "addressing-complexity-in-enterprise-scale-experimentation",
    "再多开一千次实验，团队先在哪儿吃不消？把找不到过去的结果和计算资源不够分开，前者换机器也解决不了。",
    post + "/technical-insights-to-a-scalable-experimentation-system",
    "回到平台的四个设计选择",
  ],
  [
    "speeding-up-a-b-tests-with-discipline",
    "用第一天的使用情况代替长期留存，能提前拿到读数。要是用户只图新鲜，这份提前交出的结论会往哪边偏？",
    post + "/novelty-effects",
    "把效果按天画出来",
  ],
  [
    "ai-startups-lessons-learned",
    "看一个用量涨了却把网站拖垮的例子。给数据库升级和删掉一个列表，都能让网站恢复，区别在于用户明天还需不需要那个列表。",
    "/ideas#builder",
    "问问立正的两次取舍",
  ],
];
for (const [slug, text, to, label] of articles)
  pair(post + "/" + slug, text, to, label);
pair(
  post,
  "第一次读实验文章，可以从同一个例子读三篇。先看白底图引起的争论，再问市场两边会怎样互相影响，最后决定哪些得失能放进同一张表。",
  post + "/meta-a-b-testing",
  "从商品图片开始"
);
const chapters: Companion[] = [
  [
    "拿一个你自己在用的产品读这本书。先画出一个人第一次来、再回来、最后付钱的过程。每读完一章，在图上写下一个能被数据推翻的猜测。",
    book + "/1",
    "从一项产品决定读起",
  ],
  [
    "分析最后要交给谁？想一个听完报告会改变手上预算的人，看看他相信什么，哪项证据才会让他改主意。",
    "/ideas#evidence",
    "立正给游戏业务高管做汇报的例子",
  ],
  [
    "先用一个行为预测谁会回来，再问，如果让每个人都完成这个动作，他们也会回来吗？这两件事需要不同的证据。",
    post + "/correlation-vs-causation-guide",
    "相关、因果和选择偏差",
  ],
  [
    "把一次产品发布的数字抄成两栏。下载、注册是流入，活跃人数还要算上留住、流失和回来的用户。只拿到作者公开的这几个数，哪些栏还填不了？",
    "/wall/p/lingolumi-1000",
    "goodXie 的 LingoLumi 记录",
  ],
  [
    "同一个人先看了广告，又从搜索进来。两个渠道都报功劳，下一笔钱该投给谁？",
    post + "/marketing-attribution-models-tech-survey",
    "比较渠道归因的算法",
  ],
  [
    "用户上周回来过，也许只因为新功能刚上线。把开始使用的日期和上线日期分开，看看哪一批人的行为先变了。",
    post + "/novelty-effects",
    "新奇效应会持续多久",
  ],
  [
    "收到召回消息后回来的人里，有多少本来今天就会回来？留出一组先不发，才有机会估算这次召回多带来了多少人。",
    post + "/what-is-a-b-testing-and-why-is-it-important",
    "随机分组解决了什么问题",
  ],
  [
    "作者给出了一个时段内的首次下载和自然购买数。动手算转化率前，先查两个数的统计对象，能否确认付款的都是这段时间第一次下载的人？",
    "/wall/p/relay-voice-3",
    "Robin Niu 的 Relay Voice 记录",
  ],
  [
    "同一个检索服务从 260 MB 降到 103 MB，怎么保证省下内存没有牺牲结果？看一次改造里拿来验收的 1,556 次检索。",
    deck + "/what-ai-cant-give#slide-13",
    "问问立正的性能改造",
  ],
  [
    "假设明年流量翻倍，收入和成本都会翻倍吗？换成一个每次使用都产生推理成本的产品，试着重新估算增长空间。",
    post + "/ai-startups-lessons-learned",
    "AI 产品的用量和定价",
  ],
  [
    "把实验搬到交易市场里。买家被分进两个组，却都在抢同一件货。按个人随机分组，这时还能测出全站多卖了多少吗？",
    post + "/marketplace-challenges-in-ab-testing",
    "双边市场怎么做实验",
  ],
  [
    "回到开头那张用户路径图，挑出一个最可能影响下一步决定的分歧。假如数据支持了你的猜测，什么代价仍会让你放弃上线？",
    post + "/why-ab-testing-is-ultimately-qualitative",
    "数据给出结果以后",
  ],
];
chapters.forEach(([text, to, label], i) =>
  pair(book + (i ? "/" + (i === 11 ? "conclusion" : i) : ""), text, to, label)
);
const decks: [string, string, string, string][] = [
  [
    "strategy-analysis",
    "把第 18 页那个看过广告的人交给不同的归因模型。模型各自给广告多少功劳，和撤掉广告少几个下载，差在哪儿？",
    post + "/marketing-attribution-models-tech-survey",
    "逐个看归因模型",
  ],
  [
    "zimeiti",
    "再看一次第 24 页说的手艺。五条视频里，哪一次剪辑让没看过前文的人听不懂了？",
    "/wall/p/ai-5",
    "从口播剪辑到超市门口的广告",
  ],
  [
    "end-of-fake-work",
    "如果分析师把报告交给了高管，后者却没有改变任何决定，三次“然后呢”会在哪一步停下来？",
    "/ideas#evidence",
    "从一场没有下文的汇报读起",
  ],
  [
    "what-ai-cant-give",
    "回到第 13、14 页。一个功能值得花时间重写，另一个干脆删掉。拿掉它们以后，读者分别会失去什么？",
    "/ideas#builder",
    "对读上线记录和故障复盘",
  ],
  [
    "waytoagi-silicon-valley-2026",
    "第 11 页提出要让结果可检验。用一个真实服务练一次，允许 Agent 自己选实现方法，你会事先留哪一组输入和输出？",
    deck + "/what-ai-cant-give#slide-13",
    "用 1,556 次检索检查改动",
  ],
  [
    "fake-work-fake-learning",
    "Take one assignment you finished with help. Wait a week and try a different problem on your own. Which part can you now do without looking up the answer?",
    deck + "/seattle-ai-startup-summit#slide-15",
    "Try a hands-on data exercise",
  ],
  [
    "fake-work-fake-learning/zh",
    "撤掉帮助以后还剩什么？把这个问题问得更早一些，孩子练了多年琴，奖牌和练琴的经历，哪一样能由家长直接给他？",
    "/ideas#learning",
    "对读教育访谈和课堂讲稿",
  ],
  [
    "aie-shanghai-2026",
    "如果要在一场工程师活动里讲透一个案例，试试让听众自己选一次。数据库额度耗尽，眼下有哪几种办法，哪种改动值得保留？",
    "/ideas#builder",
    "问问立正遇到的两次资源限制",
  ],
  [
    "tencent-game-strategy",
    "第 27 页讲到研究要留下做判断时的上下文。看看另一场汇报里，一位高管当时相信什么，为什么先讲模型很难说服他。",
    deck + "/strategy-analysis#slide-17",
    "一次游戏广告归因汇报",
  ],
  [
    "linkedin-engineering-ai",
    "Apply the test on slide 15 to code review. If an assistant produces more comments, how would you find out whether fewer mistakes reach users?",
    deck + "/amazon-stop-chatting#slide-7",
    "Compare two feedback loops",
  ],
  [
    "tencent-academy-engineering",
    "照第 15 页的方法重画一次流程。一周写完的报告缩短到一天，谁能提前六天作出决定？要是说不出人名，再看看这份报告。",
    deck + "/end-of-fake-work#slide-12",
    "沿着一份周报往下追问",
  ],
  [
    "amazon-stop-chatting",
    "Try the same dataset in a chat and in a working directory. After changing one input, which parts of the previous run can you inspect and repeat?",
    deck + "/seattle-ai-startup-summit#slide-15",
    "Start with the practice data",
  ],
  [
    "sisi-ai-value",
    "第 19 页拆开了这份讲稿是怎么做的。换一份材料试试，口播剪辑从删废话到给路过超市的人看，哪些判断一直得由作者来做？",
    "/wall/p/ai-5",
    "五条视频的制作记录",
  ],
  [
    "fake-work",
    "把开头那几件费时间的日常工作列出来，假设明天起每件都能便宜十倍。谁会因此少干活，谁要多读十倍的材料？",
    deck + "/end-of-fake-work#slide-20",
    "当组织继续奖励报告数量",
  ],
  [
    "ai-side-income-career-capital",
    "按第 13 页的办法回看四次产品记录。第一次拿到用户反馈以后，下一次发布，作者换了什么做法？",
    "/wall/p/relay-voice-3",
    "Relay Voice 的四次记录",
  ],
  [
    "ai-side-income-commercial-gates",
    "第 23 页里有人每接一单都要再花三个小时。换成卖软件，交付时间省下来了，下一位愿意付钱的用户怎么找到你？",
    "/ideas#business",
    "对读咨询和软件的第一笔钱",
  ],
  [
    "fde-enterprise-engineering",
    "第 7 页的工程师能在几天里替客户解题。第二家客户再来，哪些判断可以留在产品里，哪些沟通仍得重做？",
    deck + "/ai-side-income-commercial-gates#slide-23",
    "用两种咨询看重复交付的成本",
  ],
  [
    "opc-ai-leverage",
    "翻到第 20 页的 AgentKey。回到作者的公开记录，把同学们帮得上忙的环节，和陌生用户自己愿意做的事分开看。",
    "/wall/p/77-agentkey-product-hunt",
    "作者复盘 AgentKey 的发布",
  ],
  [
    "seattle-ai-startup-summit",
    "Repeat the live exercise with a new dataset. Before using the assistant, predict one result and write down what would convince you that you were wrong.",
    deck + "/fake-work-fake-learning#slide-6",
    "Why a prediction helps you learn",
  ],
  [
    "acemode-cursor",
    "把第 16 页每周都在做的事拆成两段。给会议写完纪要以后，行动项怎么进入参与者真正用的日历和文档？",
    deck + "/opc-ai-leverage#slide-11",
    "从会议记录到下一步行动",
  ],
];
for (const [slug, text, to, label] of decks)
  pair(deck + "/" + slug, text, to, label);
