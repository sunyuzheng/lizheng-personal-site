import { relatedTopics } from "@shared/reading";
import { extNew } from "@/lib/outbound";
import { context, readings } from "@shared/guest-reading";

export function GuestReading({ slug }: { slug: string }) {
  const links = relatedTopics("/guests/" + slug);
  const passages = readings[slug];
  if (!links.length && !passages) return null;
  return <section className="lz-guest-section guest-reading">
    {passages && <>
      <h2>立正在对谈中说过什么</h2>
      {passages.map(p => <div key={p.file}>
        <p>{p.text}</p>
        <a {...extNew(context + "corpus/conversation-excerpts/" + p.file + "-yuzheng.md")}>
          {p.file.slice(0,4)}年 · {p.when} · 读立正本人的{p.count}段发言 ↗
        </a>
        {p.member && <small>原视频需会员，发言摘录公开</small>}
      </div>)}
      <a {...extNew(context + "index/values-conversations.md")}>看影响立正价值观的12场对谈 ↗</a>
    </>}
    {links.length > 0 && <>
      <h2>按问题阅读</h2>
      {links.map(link => <a key={link.href} href={link.href}>{link.title} →</a>)}
      {slug === "jinjing-liang" && <>
        <a href="/wall/p/matt-pocock-skill-orca">RoyceLee用Orca同时跑十几个任务，卡在了哪一步？ →</a>
        <p>立正是Orca的投资人。<a href="/about">查看投资关系 →</a></p>
      </>}
    </>}
  </section>;
}
