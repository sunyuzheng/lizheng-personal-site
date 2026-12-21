import type { WallPage, WallPagesFile } from "./project-wall.js";
import { relatedTopics, type ReadingLink } from "./reading.js";

// Only reviewed post IDs establish a product history. An author may have many
// products, and display names aren't identities. Never synthesize a member page.
const series = [
  [30159182,32394710], // Combine Voice Memos +
  [34787127,38029521], // Relay Voice
  [34676066,37702821], // PutFinder
  [35552281,37021864], // LingoLumi
  [21126466,26076188,36993423], // lizheng.ai
  [37325281,39287531], // Community map
];

export function wallReading(file: WallPagesFile, current: WallPage) {
  const group = series.find(ids => ids.includes(current.id));
  const more = file.pages.filter(page =>
    page.id !== current.id && /^[A-Za-z0-9_-]{1,140}$/.test(page.s) &&
    (!current.u || !page.u || page.u === current.u)
  );
  const follow = more.filter(p => group?.includes(p.id)).sort((a,b) => a.d.localeCompare(b.d));
  const others = current.u && /^[a-z0-9]{4,24}$/i.test(current.u)
    ? more.filter(page => page.u === current.u && !group?.includes(page.id)).slice(0,3)
    : [];
  return { follow, others };
}

// Corrections concern the member's report at publication. Never edit the quoted
// post. If a corrected heading replaces the original, retire the clarification.
export function scopeOf(page: WallPage) {
  if (page.id === 37702821 && page.n.includes("月入$5K"))
    return {
      title: "PutFinder收费一个多月，累计交易额超过5,000美元",
      note: "Jeffery在2026年10月23日的原帖中说明，5,000美元是从9月中旬开始收费以来的Stripe累计交易额。每月经常性收入（MRR）和利润要另算。",
    };
  if (page.id === 32197184 && page.n.includes("$1M ARR"))
    return {
      title: "从5位客户到一次诊所试点洽谈",
      note: "Feynman在2026年5月1日的原帖中披露，5位客户承诺的年经常性收入约为9.7万美元。更大的诊所试点还在洽谈，当时尚未达到100万美元ARR。",
    };
}

export function wallLinks(path: string): ReadingLink[] {
  const guides = relatedTopics(path);
  switch (path) {
    case "/wall/p/20-ios-app-5-1-99":
    case "/wall/p/1-100-ios-app-80-100":
      return [...guides, {href:"/decks/ai-side-income-commercial-gates#slide-18",title:"立正的讲稿 · 为什么要看第5天和第80天？"}];
    case "/wall/p/matt-pocock-skill-orca":
      return [...guides,{href:"/guests/jinjing-liang#video-LZlbXApG60E",title:"立正对谈Orca联合创始人梁津晶"}];
    case "/wall/p/podcast-audio-rescue":
      return [...guides,{href:"/guests/wusu",title:"立正与乌素的对谈"}];
    case "/wall/p/ask-lizheng-not-just-a-wrapper":
      return [...guides,{href:"/ask",title:"浏览问问立正的公开问答"}];
    default: return guides;
  }
}
