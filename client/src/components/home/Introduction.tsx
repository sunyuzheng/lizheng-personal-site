import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { ext } from "@/lib/outbound";
import { Link } from "wouter";
import { HOME_COPY } from "./content";
import { Arrow } from "./parts";

export default function Introduction({ lang }: { lang: Lang }) {
  const { career, proof, scenes } = HOME_COPY[lang];
  const hall = scenes[2];
  const en = lang === "en";

  return (
    <section className="home-intro">
      <figure>
        <Link
          href={withLanguage("/about#invited", lang)}
          aria-label={proof.scenesMore}
        >
          <img
            src={hall.image}
            alt={hall.alt}
            loading="lazy"
            decoding="async"
          />
        </Link>
        <figcaption>
          <span>
            {en
              ? "AI Engineer Shanghai · November 2026"
              : "AI Engineer上海站 · 2026年11月"}
          </span>
          <a {...ext(hall.href)}>
            {en ? proof.cohost.link : proof.cohost.label}{" "}
            <span aria-hidden="true">↗</span>
          </a>
        </figcaption>
      </figure>
      <div>
        {en ? (
          <>
            <h2>{career.story[1]}</h2>
            <p>{career.story[0]}</p>
            <p>
              My path from Cornell to Amazon, Meta, Tencent, and Statsig kept
              moving me closer to the point where an idea has to work.
            </p>
          </>
        ) : (
          <>
            <h2>
              讲AI，能多给你
              <br />
              几个视角。
            </h2>
            <p>
              我在康奈尔读经济学博士，在Amazon做经济学家，在Meta做
              <span className="phrase">数据科学家</span>
              ，后来去了腾讯IEG和Statsig。
            </p>
            <p>现在，我和鸭哥一起做超线性学院。</p>
          </>
        )}
        <div className="bio-links">
          <Link href={withLanguage("/about", lang)}>
            {en ? career.more : "看完整经历"} <Arrow />
          </Link>
          <Link href={withLanguage("/decks", lang)}>
            {proof.orgsLink} <Arrow />
          </Link>
          <Link href={withLanguage("/about#endorsements", lang)}>
            {en ? proof.wordsMore : "读同行评价"} <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}
