import { SocialIcon } from "@/components/site/social";
import type { Lang } from "@/contexts/LanguageContext";
import { extNew } from "@/lib/outbound";
import { PUBLIC_TALK_DECKS } from "@shared/deck-index";
import AskLizheng from "./AskLizheng";
import { HOME_COPY, SECTION } from "./content";
import { Arrow, Phrases, Whole } from "./parts";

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
      <h3>
        <Phrases text={question} />
      </h3>
      <p>{excerpt}</p>
      <a className="ask-reference" {...extNew(deck.page)}>
        <Whole text={(lang === "en" && deck.occasion?.en) || deck.title} />{" "}
        <Arrow />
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
