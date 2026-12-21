import { topicLink } from "@shared/reading";
import { SocialIcon } from "@/components/site/social";
import type { Lang } from "@/contexts/LanguageContext";
import { extNew } from "@/lib/outbound";
import { PUBLIC_TALK_DECKS } from "@shared/deck-index";
import AskLizheng from "./AskLizheng";
import { HOME_COPY, SECTION } from "./content";
import { Arrow } from "./parts";

// The original bilingual example and a passage from the published deck.
// This is labelled as an example, separate from answers published by Ops.
function Example({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].ask;
  const deck = PUBLIC_TALK_DECKS.find(
    item => item.id === "end-of-fake-work-2026"
  );
  const question = t.examples.find(item => item.includes("fake work"));
  if (!deck?.page || !question) return null;

  const excerpt = deck.takeaway[lang]
    .match(/[^。.!?]+[。.!?]/g)
    ?.slice(0, 2)
    .join("");
  return (
    <div className="ask-example">
      <span className="eyebrow">{t.examplesLabel}</span>
      <h3>{question}</h3>
      <p>{excerpt}</p>
      <a className="ask-reference" {...extNew(deck.page)}>
        {lang === "en" ? deck.occasion?.en : deck.title} <Arrow />
      </a>
    </div>
  );
}

export default function Ask({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].ask;
  return (
    <section className="sec ask" id={SECTION.ask}>
      <div className="wrap">
        <AskLizheng lang={lang} example={<Example lang={lang} />}>
          {lang === "zh" && (
            <nav className="home-reading" aria-label="按问题阅读">
              <a href="/topics">按问题阅读 <Arrow /></a>
              <a href={topicLink("ai-side-income").href}>{topicLink("ai-side-income").title}</a>
              <a href={topicLink("coding-agents").href}>{topicLink("coding-agents").title}</a>
              <a href="/ideas#builder">网站停了 20 分钟，为什么删掉一个功能？ <Arrow /></a>
              <a href="/wall/p/ask-lizheng-not-just-a-wrapper">问问立正是怎么做出来的？ <Arrow /></a>
              <a href="/ask">全部问答 <Arrow /></a>
            </nav>
          )}
          <a className="open-context" {...extNew(t.openContext.href)}>
            <SocialIcon id="github" className="gh" />
            <div>
              <b>{t.openContext.title}</b>
              <p>{t.openContext.body}</p>
            </div>
            <span className="go lz-link">
              {t.openContext.cta} <Arrow />
            </span>
          </a>
        </AskLizheng>
      </div>
    </section>
  );
}
