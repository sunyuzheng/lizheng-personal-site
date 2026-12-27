import type { GuestEpisode, GuestProfile } from "./guest-data";
import { languageAlternates } from "./page-meta";

export const liang = "jinjing-liang";
export const august = "LZlbXApG60E";
export const december = "7Vp_IgXA4QU";
export const ycProfile = "https://www.ycombinator.com/companies/stably-ai-orca";
export const orcaTopic = {
  zh: {
    label: "Orca · 2026年8月访谈与12月现场演示",
    title: "为什么从400个AI减到了100个？",
    action: "看她怎么算",
    intro:
      "9月，同一个改动，梁津晶让三五个模型各做一遍，互相打分。12月再见面，她说写代码一个模型就够了。那剩下的AI都在忙什么？",
    description:
      "梁津晶（Jinjing Liang），Orca联合创始人、Stably AI CEO。从Google Chrome到Lovecast、AI测试和Orca，她为什么换了两次方向？对照两场访谈，看她怎样给AI分工、排优先级和验收代码。",
  },
  en: {
    label: "Orca · August interview and December demo, 2026",
    title: "Why did Jinjing Liang cut back from 400 AI agents to 100?",
    action: "See the breakdown",
    intro:
      "In September, three to five models would each try the same task and grade one another’s work. By December, Liang usually had one model write the code. She still called in several before she merged it.",
    description:
      "Jinjing Liang on building Orca at Stably AI, her path from Google Chrome through Lovecast and AI testing, and why she changed how her team uses coding agents.",
  },
};

export function orcaMeta(guest: GuestProfile, en: boolean) {
  const zh = guest.share_url.replace("/en/guests/", "/guests/");
  const english = zh.replace("/guests/", "/en/guests/");
  return {
    title: en
      ? "Jinjing Liang on Orca, Stably AI and coding agents | Yuzheng Sun"
      : "梁津晶 Jinjing Liang｜Orca创始人谈AI编程与创业｜课代表立正",
    description: orcaTopic[en ? "en" : "zh"].description,
    canonical: en ? english : zh,
    locale: en ? "en_US" : "zh_CN",
    alternates: languageAlternates(english, zh),
  };
}

// English reading titles. A time belongs to one cut only. A new or retimed
// chapter falls back to its published title instead of borrowing its neighbour's.
const titles: Record<string, string> = {
  [december]:
    "What does Jinjing Liang do while 100 agents work? Edited live demo",
  "orca-jinjing-live-20261218":
    "December replay with whiteboard, task lists and transcript",
  "cNn7L4-tmKs": "Inside Liang’s daily workflow at Orca · Full livestream",
  fCmNXNBwNnw: "Picking up a task you left three days ago",
  q9k0io7tnvQ: "Who actually needs 400 AI tasks?",
  AM0TkLDmrJI: "How Orca keeps tasks running through an update",
  Wh_h044u6Lc: "Handing off from Claude Code to Codex at the usage limit",
  "9DFEEljuDiE": "What do hundreds of AI tasks cost?",
  "6T8tfKAuma8": "Letting Claude Code direct Codex between kickoff and review",
  iWWtmsKmGgM: "How one person keeps track of 400 tasks",
  [august]: "Jinjing Liang on managing hundreds of AI tasks · August interview",
  orca: "When AI works on twenty things at once, when should a human step in?",
};
export const englishChapters: Record<string, Record<string, string>> = {
  [august]: {
    "00:00": "One person, hundreds of tasks",
    "01:03": "What does Orca add to Claude Code?",
    "03:00": "An agent development environment (ADE) vs. a harness",
    "08:00": "Where should you spend your attention?",
    "11:27": "What if OpenAI or Anthropic builds the same thing?",
    "16:59": "What makes a tool easy to use?",
    "21:17": "Tracking 400 tasks without monitoring each one",
    "27:18": "The monthly cost of running agents",
    "32:50": "From Google to Y Combinator and building multiple products",
    "37:29": "Where does growth come from when product takes 95% of your time?",
    "42:59": "Interviewing 100 users about problems they already pay to solve",
    "47:40": "Whose feedback should you act on?",
    "52:22": "Keeping calm as the big labs move faster",
    "57:50": "Three opportunities for AI founders",
  },
  [december]: {
    "00:00": "Working together for two weeks before hiring",
    "01:12": "Why Yuzheng invited two more interviewers",
    "04:05": "Whiteboard demo of the 400-agent count",
    "06:24": "Why December’s count dropped to 100",
    "07:54": "How many agents for design, coding and review?",
    "11:29": "Redesigning a button with human feedback",
    "13:36": "How is this different from ten Claude Code chats?",
    "16:45": "Why the team uses Slack more with Orca",
    "21:17": "How did such a complex tool catch on?",
    "22:49": "How much room is left in AI coding?",
    "26:46": "Who could get a hundredfold speedup?",
    "28:10": "A day on Liang’s five-person team",
    "29:45": "How a bot picked six top priorities for the team",
    "33:13": "What Liang still tests on her phone",
    "34:44": "A 1 a.m. bug fix before release",
    "38:34": "Why expose Git worktrees to users?",
    "44:23": "Why Liang might return to 400 agents",
    "46:55":
      "Inside the design bot’s SOUL.md and its rule against single proposals",
    "48:47": "Voice instructions and live design review",
    "51:09": "Hitting subscription and compute limits",
    "54:43": "Plugins, remote development and video annotation",
    "1:01:47":
      "Does reviewing 100 pull requests make you 100 times more effective?",
    "1:03:35": "If review is the bottleneck, why not build a review tool?",
    "1:07:15": "What if you have nothing to give Codex?",
    "1:10:17": "Why even an experienced user struggled with Orca",
    "1:12:34": "Why Yuzheng invested despite the learning curve",
    "1:15:29": "Do you still need to hire when you have 100 agents?",
    "1:19:30": "What to look for during a two-week work trial",
    "1:21:06": "How can an open-source project like Orca make money?",
    "1:24:10": "The two home runs an open-source company needs",
  },
};

function translateEpisode(e: GuestEpisode): GuestEpisode {
  const id = e.videoId ?? e.url.split("/").pop()!;
  const title = titles[id];
  if (!title) return e;
  return {
    ...e,
    title,
    notes: e.notes && {
      summary: [],
      chapters: e.notes.chapters.map(c => ({
        ...c,
        title: englishChapters[id]?.[c.time] ?? c.title,
      })),
    },
  };
}

export function englishLiang(guest: GuestProfile): GuestProfile {
  return {
    ...guest,
    share_url: orcaMeta(guest, true).canonical,
    primary_episode: translateEpisode(guest.primary_episode),
    episodes: guest.episodes.map(translateEpisode),
  };
}

// Years come from the August interview (32:50) and her Y Combinator profile.
export const liangPath = [
  ["2016", "从康奈尔大学毕业，先去做量化投资。", "Graduates from Cornell and starts out in quantitative investing."],
  ["Google", "做Chrome的测试和发版系统。", "Builds the testing and release systems behind Chrome."],
  ["2022", "带着婚礼直播平台Lovecast进了YC冬季班。", "Joins Y Combinator’s winter batch with Lovecast, a wedding livestreaming platform."],
  ["2025", "7月发布Stably，用AI做软件测试。", "Launches Stably in July to test software with AI."],
  ["2026", "从Stably里拆出Orca。8月访谈时，团队4个人，GitHub上有5万颗星。", "Spins Orca out of Stably. By the August interview, four people had built it to 50,000 GitHub stars."],
] as const;

// Times below use the two public YouTube edits, never the livestream clock. Quotations were checked
// against the captions; the English ones are translations.
export const liangNotes = [
  {
    id: "founder",
    video: august,
    at: 1970,
    quote: {
      at: 2058,
      zh: "你的增长都要来自于我不停的去外面吸收新用户，那是一个非常危险的境况。",
      en: "All your growth has to come from me constantly going out to find new users. That’s a very dangerous position to be in.",
    },
    zh: [
      "婚礼直播有了收入，为什么还要换方向？",
      "离开Google后，梁津晶和搭档做了婚礼直播平台Lovecast。就算每对新人都特别满意，下个月要做同样多的生意，还是得再找一批新人。",
      "做下一个产品Stably时，他们给企业做AI测试。后来，通用编程Agent自己就能做越来越多的测试。团队回头看了看，这两年做的东西里，别的Agent也用得上的是什么？",
      "测试跑到哪一步了，窗口关掉以后还能不能接着跑，几个任务同时改代码会不会互相影响。把管这些事的那部分单独拿出来，就有了Orca。",
    ],
    en: [
      "Why leave a business with paying customers?",
      "After Google, Liang and her co-founder built Lovecast. Couples paid to stream their weddings. Even a delighted customer was unlikely to need another wedding stream next month. To keep revenue flat the founders had to keep finding new couples.",
      "Their next product, Stably, ran software tests for companies. As general coding agents learned to run more of those tests, the founders looked back at two years of engineering. Which parts would every agent still need?",
      "A test run has to remember where it stopped. A session has to survive a closed window. Two tasks need to edit the same code without overwriting each other. The team pulled that machinery out of its testing product and built Orca around it.",
    ],
  },
  {
    id: "triage",
    video: december,
    at: 1785,
    quote: {
      at: 2308,
      zh: "如果有什么理由没办法相信它的话，就找到那个理由，然后解决掉，然后之后就开始相信这个AI。",
      en: "If there’s some reason you can’t trust it, find that reason and fix it. After that, start trusting the AI.",
    },
    zh: [
      "早上8点24分，谁挑出了今天最急的6件事？",
      "8月，梁津晶讲过一个每小时检查发版进度的Agent。12月，她给立正看了一张晨会前的截图。一个叫Team Triage的机器人把X上的反馈、GitHub上的问题和Slack里报的bug放在一起，挑出了6件下次发版前必须解决的事。",
      "立正追问，连优先级也是AI定的？它先排一版，津晶再跟它商量。最早，它会把一个几乎没人用的老功能排在前面，反倒漏掉了大批用户等着用的Antigravity支持。全组的人一次次告诉它哪里排错了。",
    ],
    en: [
      "Who picked the six urgent issues before stand-up?",
      "In August, Liang described an agent that checked release progress every hour. In December, she showed Sun a screenshot from 8:24 a.m. A bot called Team Triage had read feedback on X, GitHub issues and internal bug reports on Slack. It flagged six things to fix before the next release.",
      "Sun asked if AI even set the priorities. It takes the first pass, Liang said, and she negotiates the order. Early on, the bot put a little-used feature ahead of support for Antigravity when users were clamoring for it. The whole team kept correcting its calls.",
    ],
  },
  {
    id: "review",
    video: december,
    at: 2815,
    quote: {
      at: 2875,
      zh: "我觉得这是我个人绝对不能让步的一件事情。",
      en: "For me personally, this is something I absolutely won’t give way on.",
    },
    zh: [
      "AI把方案都做出来了，哪一步还得她自己来？",
      "直播时，梁津晶点开一个机器人，侧栏里还有134件事等着她。就拿一个不够显眼的「添加到聊天」按钮来说。AI问她要不要直接做G方案，她让它把G的改进版也拿来。",
      "她给设计机器人定了条规矩。先做成能打开的页面，把三四种方案并排放，里面得有一版是现在的样子。为什么要保留原样？有一项她当场看完就跳过了。把新旧两版摆在一起，她才好判断这次改动值不值得做。",
    ],
    en: [
      "What still needs Liang’s attention?",
      "One bot had 134 items waiting for her. Take a hard-to-spot “Add to chat” button. The agent wanted to go ahead with option G. Liang sent it back for a refinement of G.",
      "She opened the instructions for her design bot. Before touching the product, it had to make a working page with three or four options side by side. One had to be the current design. During the demo she skipped a proposed change outright. Keeping the original in view let her decide whether a change was worth making at all.",
    ],
  },
  {
    id: "testing",
    video: december,
    at: 3815,
    quote: {
      at: 3869,
      zh: "到了最后就发现，诶，其实下一个model它变得更好了，你甚至都不需要人review了。",
      en: "In the end we found that, well, the next model had simply gotten better. You didn’t even need a person to review it.",
    },
    zh: [
      "最费劲的是验收，Orca为什么不替人把这一步做完？",
      "鸭哥追着问，能同时审100份代码，就说明效率高了100倍吗？如果卡住人的地方是验收，为什么Orca花这么多精力管工作区？",
      "梁津晶又讲回了Stably。以前为了让AI把测试做得更好，团队反复改提示词、调模型。下一代模型一来，有些功夫就用不上了。可不同团队究竟拿什么验收，差别很大。所以Orca管的是叫哪个Agent来干哪一步。至于一份改动交上来，要跑哪些测试、谁看过才能发，各个团队自己定。",
    ],
    en: [
      "If review is the bottleneck, why build a tool for running more agents?",
      "Yage, an Orca user who joined the second conversation, pressed Liang on this. Being able to review 100 pull requests at once tells you little about whether someone can make 100 times as many good decisions. Why focus on workspaces instead of automating acceptance?",
      "Liang came back to Stably. Her team had spent months refining prompts and tuning models for testing. A new model could wipe out the value of some of that work. The criteria for accepting a change also vary across teams. She wanted Orca to coordinate the agents and let each team build its own review process.",
    ],
  },
] as const;
