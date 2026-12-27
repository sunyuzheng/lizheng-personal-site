// Small, public routing table. Only these exact paths participate in editorial links.
// The topic renderer, public Ask pages, deck pages and guest archive share these IDs.
export const READING = "/topics";
export function readingDate(id?: Topic) {
  return !id || ["coding-agents", "data-science-interview", "startup-funding", "first-product"].includes(id)
    ? "2026-12-27" : "2026-12-21";
}
export interface ReadingLink { href: string; title: string }
export const topics = {
  "ai-side-income": ["AI副业", "做AI副业，第一笔钱能证明什么？"],
  "coding-agents": ["多Agent协作", "同时开十几个Agent，人该盯哪一步？"],
  "personal-website": ["个人主页", "个人主页放什么，陌生人才愿意相信你？"],
  "fake-work": ["假工作", "一件事做完了，怎么判断它是不是假工作？"],
  "learning-with-ai": ["AI与学习", "AI帮你做对了，怎么知道自己学会了？"],
  "first-product": ["第一个产品", "用AI做出原型以后，第一版该删什么？"],
  "data-science-interview": ["数据科学面试", "数据科学面试，怎么听出面试官想让你做哪个决定？"],
  "startup-funding": ["创业融资", "产品还没上线，第一轮融资拿什么说服投资人？"],
} as const;
export type Topic = keyof typeof topics;
export const topicIds = Object.keys(topics) as Topic[];
export function topicLink(id: Topic): ReadingLink {
  return { href: READING + "/" + id, title: topics[id][1] };
}
export const readingIndex = { href: READING, title: "按问题阅读" };
export function readingForAsk(path: string): ReadingLink[] {
  if (path === "/ask") return [readingIndex];
  return relatedTopics(path);
}

// Keep the public questions as links only. Wording here describes the decision,
// not an excerpt from the visitor, and not the AI's answer in the author's voice.
export const questions: Record<Topic, ReadingLink[]> = {
  "ai-side-income": [
    { href: "/ask/2026-11-16/ai-side-hustle", title: "程序员从哪里开始试副业？" },
    { href: "/ask/2026-11-29/side-hustle", title: "做副业，要不要沿用主业的经验？" },
  ],
  "coding-agents": [
    { href: "/ask/2026-10-09/choose-coding-agent", title: "选模型、选编程工具、选任务管理器，区别在哪？" },
    { href: "/ask/2026-11-15/orca-for-beginner", title: "刚开始学AI做设计，用得上Orca吗？" },
  ],
  "personal-website": [
    { href: "/ask/2026-12-19/build-personal-website", title: "第一次做个人网站，从哪一步开始？" },
    { href: "/ask/2026-10-17/personal-homepage", title: "在职做项目，还没想好创业方向，怎么介绍自己？" },
  ],
  "fake-work": [
    { href: "/ask/2026-11-03/fake-work", title: "杨天楠和立正聊到的表演型工作是怎么产生的？" },
    { href: "/ask/2026-10-07/fake-work", title: "游戏已经能玩了，还要继续打磨吗？" },
  ],
  "learning-with-ai": [
    { href: "/ask/2026-12-18/ai-learning", title: "AI时代要学什么，怎么学？" },
    { href: "/ask/2026-11-03/ai-beginner-goal", title: "初学AI，该给自己定什么目标？" },
  ],
  "first-product": [
    { href: "/ask/2026-11-22/agent-portfolio", title: "做Agent开发，解决过什么问题最能说明能力？" },
  ],
  "data-science-interview": [
    { href: "/ask/2026-10-12/interview-answer-structure", title: "没有做过标准答案里的那套流程，面试怎么答？" },
    { href: "/ask/2026-10-24/interview-questions", title: "面试结束，怎么向副总裁反问？" },
  ],
  "startup-funding": [
    { href: "/ask/2026-11-22/investor-ai-diligence", title: "投资人怎样核实创业者的技术说法？" },
    { href: "/ask/2026-10-16/alexandr-wang", title: "投资人如何看Alexandr Wang？" },
  ],
};
export const chapters = {
  sale: "/decks/ai-side-income-commercial-gates",
  work: "/decks/end-of-fake-work",
  learning: "/decks/fake-work-fake-learning/zh",
  tradeoff: "/decks/what-ai-cant-give",
} as const;

// Reviewed relationships, never inferred from a name or a word in a member post.
export const paths: Record<Topic, string[]> = {
  "ai-side-income": [
    chapters.sale, "/wall/p/20-ios-app-5-1-99", "/wall/p/1-100-ios-app-80-100",
    "/wall/p/putfinder", "/wall/p/putfinder-5k-marketing", "/wall/t/paid", "/wall/t/side",
    "/guests/xiao-lu", "/guests/newton",
  ],
  "data-science-interview": ["/guests/liu-ruoxi", "/guests/zou-xin", "/guests/davin-dong", "/guests/chen-lu", "/guests/xiong-li", "/guests/guang", "/guests/ethan-evans"],
  "startup-funding": ["/guests/zhou-nan", "/guests/davin-dong", "/guests/mengying-li", "/guests/wang-ran"],
  "coding-agents": ["/guests/jinjing-liang", "/guests/ryo-lu", "/guests/shi-yang", "/wall/p/matt-pocock-skill-orca", "/wall/t/agents"],
  "personal-website": [
    "/wall/p/https-lizheng-ai", "/wall/p/coding-ai", "/wall/p/personal-homepage-with-opus-5-5",
    "/wall/p/city-data-visualization", "/wall/p/community-city",
  ],
  "fake-work": [chapters.work, "/guests/yang-tiannan", "/guests/du-lei", "/wall/t/retros"],
  "learning-with-ai": [chapters.learning, "/wall/p/ai-5", "/wall/t/learning", "/wall/p/podcast-audio-rescue", "/guests/wusu"],
  "first-product": [
    chapters.tradeoff, chapters.learning, "/wall/p/ask-lizheng-not-just-a-wrapper",
    "/wall/p/superlinear-app-lingolumi-41", "/wall/p/lingolumi-1000", "/wall/t/retros", "/guests/jinjing-liang",
  ],
};
const bySource = new Map<string, ReadingLink[]>();
for (const id of topicIds) {
  for (const path of new Set([...paths[id], ...questions[id].map(q => q.href)])) {
    bySource.set(path, [...(bySource.get(path) ?? []), topicLink(id)]);
  }
}
export function relatedTopics(path: string): ReadingLink[] {
  return bySource.get(path) ?? [];
}
