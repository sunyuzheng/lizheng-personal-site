/**
 * The project wall's topic pages (docs/project-wall.md, 「让项目被搜到」): what each is called and
 * which projects belong on it. Subjects are read from a project's title; forms (a phone app, a
 * browser extension) also from where it links; stages come from the topics members pick in the
 * community. A project can be on several pages, or on none: every project is on its year's page.
 *
 * The rules are plain patterns on purpose: they run in the daily build without calling a model,
 * and a wrong match only lists a project on one more page. Words that mean several things
 * (插件, 数据, 学习) are left out or narrowed.
 */
export interface WallHub {
  key: string;
  /** The page's name: 「英语与语言学习」. */
  name: string;
  /** What these projects are for or what they are, to complete 「成员用AI做的……」. */
  what: string;
  kind: "subject" | "form" | "stage";
  title?: RegExp;
  link?: RegExp;
  topic?: string;
}

export const WALL_HUBS: WallHub[] = [
  {
    key: "english",
    name: "英语与语言学习",
    what: "学英语、学外语的工具",
    kind: "subject",
    title:
      /英语|英文(?!版)|单词|背词|口语|外语|日语|学语言|语言学习|雅思|托福|ielts|toefl|多邻国|duolingo|原著/i,
  },
  {
    key: "jobs",
    name: "求职与职业",
    what: "找工作、做职业选择的工具",
    kind: "subject",
    title:
      /求职|简历|面试|找工作|招聘|投简历|offer|跳槽|裁员|职业|career|\bjobs?\b|promo/i,
  },
  {
    key: "kids",
    name: "孩子与家庭",
    what: "给孩子和家人做的东西",
    kind: "subject",
    title:
      /孩子|儿童|女儿|儿子|小朋友|亲子|家长|宝宝|老妈|妈妈|爸爸|父母|家人|外婆|奶奶|岁的|给娃|帮娃|陪娃/,
  },
  {
    key: "productivity",
    name: "效率与个人工具",
    what: "管时间、记东西、省力气的个人工具",
    kind: "subject",
    title:
      /效率|待办|to-?do|日程|日历|时间管理|专注|番茄|笔记|知识管理|提醒|习惯|自动化|工作流|workflow|剪贴板|输入法|语音输入|订阅管理/i,
  },
  {
    key: "content",
    name: "内容创作与自媒体",
    what: "做视频、写文章、做自媒体的工具",
    kind: "subject",
    title:
      /自媒体|小红书|公众号|播客|podcast|视频|剪辑|字幕|写作|youtube|b站|bilibili|封面|文案|newsletter|提词器/i,
  },
  {
    key: "money",
    name: "投资与理财",
    what: "看股票、管钱、买房租房的工具",
    kind: "subject",
    title:
      /股票|美股|投资|理财|基金|期权|量化|财务|记账|房产|买房|租房|收租|信用卡|polymarket|交易/i,
  },
  {
    key: "health",
    name: "健康与生活",
    what: "健身、饮食、睡眠和日常生活里的工具",
    kind: "subject",
    title:
      /健身|运动|健康|饮食|睡眠|冥想|心理|adhd|宠物|旅行|旅游|买菜|菜单|做饭|减肥|看病|手机上瘾|刷手机/i,
  },
  {
    key: "games",
    name: "游戏",
    what: "游戏",
    kind: "subject",
    title: /游戏|\bgame\b|steam|关卡|像素风/i,
  },
  {
    key: "agents",
    name: "Agent、Skill与开发工具",
    what: "Agent、Skill、MCP和给开发者用的工具",
    kind: "subject",
    title:
      /agent|智能体|skill|mcp|claude code|codex|cursor|harness|\bcli\b|sdk|提示词|prompt|上下文|\brag\b|token|开发工具|vibe ?coding|编程助手|长期记忆/i,
  },
  {
    key: "data",
    name: "数据与研究",
    what: "分析数据、做调研的工具",
    kind: "subject",
    title:
      /数据分析|dashboard|看板|爬虫|可视化|调研|论文|研究报告|数据库|数据科学/i,
  },
  {
    key: "learning",
    name: "学习与教育",
    what: "帮人学东西、教东西的工具",
    kind: "subject",
    title:
      /课程|教学|老师|学生|读书|阅读|考试|刷题|识字|备考|自学|学习工具|学习平台|学习计划|教育|象棋/i,
  },
  {
    key: "hardware",
    name: "硬件与实体",
    what: "带硬件的项目和做成实物的东西",
    kind: "subject",
    title:
      /硬件|3d ?打印|机器人|ai ?眼镜|电子纸|树莓派|esp32|arduino|传感器|pcb|表盘/i,
  },
  {
    key: "apps",
    name: "手机 App",
    what: "手机 App",
    kind: "form",
    title:
      /app ?store|上架|testflight|\bios\b|iphone|安卓|android|手机 ?app|小程序/i,
    link: /(^|\.)(apps\.apple\.com|testflight\.apple\.com|play\.google\.com)$/,
  },
  {
    key: "extensions",
    name: "浏览器插件",
    what: "浏览器插件",
    kind: "form",
    title:
      /chrome ?插件|浏览器插件|浏览器扩展|浏览器小插件|chrome ?extension|chrome 扩展/i,
    link: /(^|\.)chromewebstore\.google\.com$/,
  },
  {
    key: "open-source",
    name: "开源项目",
    what: "开源项目",
    kind: "stage",
    topic: "开源项目",
  },
  {
    key: "paid",
    name: "已有人付费",
    what: "已经有人付费的产品",
    kind: "stage",
    topic: "已有付费",
  },
  {
    key: "side",
    name: "副业在做",
    what: "当副业在做的项目",
    kind: "stage",
    topic: "副业在做",
  },
  {
    key: "retros",
    name: "项目复盘",
    what: "项目复盘",
    kind: "stage",
    topic: "项目复盘",
  },
];

export const hubByKey = (key: string) =>
  WALL_HUBS.find(hub => hub.key === key) ?? null;

const hostOf = (link: string) => {
  try {
    return new URL(link).hostname.toLowerCase();
  } catch {
    return "";
  }
};

/** The topic pages a project belongs on. */
export function hubsOf(project: {
  title: string;
  topics: string[];
  links: string[];
}) {
  const hosts = project.links.map(hostOf);
  return WALL_HUBS.filter(
    hub =>
      (hub.title && hub.title.test(project.title)) ||
      (hub.link && hosts.some(host => hub.link!.test(host))) ||
      (hub.topic && project.topics.includes(hub.topic))
  ).map(hub => hub.key);
}

/** A link's name on a project's page: the store or site it leads to. */
export function linkLabel(link: string) {
  const host = hostOf(link).replace(/^www\./, "");
  const known: [RegExp, string][] = [
    [/(^|\.)github\.com$|(^|\.)github\.io$/, "GitHub"],
    [/^apps\.apple\.com$/, "App Store"],
    [/^testflight\.apple\.com$/, "TestFlight"],
    [/^play\.google\.com$/, "Google Play"],
    [/^chromewebstore\.google\.com$/, "Chrome 应用商店"],
    [/(^|\.)youtube\.com$|^youtu\.be$/, "YouTube"],
    [/(^|\.)bilibili\.com$|^b23\.tv$/, "B站"],
    [/(^|\.)producthunt\.com$/, "Product Hunt"],
    [/(^|\.)huggingface\.co$/, "Hugging Face"],
    [/^mp\.weixin\.qq\.com$/, "公众号文章"],
    [/(^|\.)xiaohongshu\.com$|^xhslink\.c(om|n)$/, "小红书"],
    [/^(x|twitter)\.com$/, "X"],
  ];
  return known.find(([pattern]) => pattern.test(host))?.[1] ?? host;
}
