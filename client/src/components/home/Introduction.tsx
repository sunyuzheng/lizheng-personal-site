import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Link } from "wouter";
import { HOME_COPY } from "./content";
import { Lines, Phrases } from "./parts";

// The question and his answer are from the preface to 真本事 (pp. III–V).
// The photograph shows the work he does today, not where the question was asked.
export default function Introduction({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const links = [
    ["/about", en ? "My story" : "完整经历"],
    ["/decks", en ? "Slides" : "演讲资料"],
    ["/about#endorsements", en ? "Kind words" : "朋友的评价"],
  ] as const;

  return (
    <section className="home-intro" aria-labelledby="intro-title">
      <h2 id="intro-title">
        {en ? (
          "If money didn’t matter, what would you do?"
        ) : (
          <Lines lines={["如果不考虑钱，", "你最想做什么？"]} />
        )}
      </h2>
      <div className="bio-story">
        {en ? (
          <>
            <p>
              My résumé was easy to recite. Cornell PhD in economics, Amazon
              economist, Meta data scientist, vice director at Tencent. But the
              first time someone asked me that question, I drew a blank.
            </p>
            <p>
              After I left Statsig, building Superlinear Academy with Yage
              became my full-time job. When a friend asked me the same question,
              I knew my answer.
            </p>
            <p className="bio-answer">“Exactly what I’m doing now.”</p>
          </>
        ) : (
          <>
            <p>
              <Phrases text="康奈尔经济学博士、亚马逊经济学家、Meta数据科学家、腾讯副总监。" />
              我以前管自己叫「天选打工人」。可第一次有人这么问我，我竟然答不上来。
            </p>
            <p>
              后来我离开Statsig，和鸭哥一起全职做
              <span className="phrase">超线性学院。</span>
              <Phrases text="朋友又问起这个问题，这回我有了答案。" />
            </p>
            <p className="bio-answer">
              「我想做的，
              <span className="phrase">就是我现在正在做的事情。」</span>
            </p>
          </>
        )}
      </div>
      <figure>
        <div className="bio-photo">
          <img
            src="/home/doordash-seattle.jpg"
            alt={HOME_COPY[lang].scenes[0].alt}
            width={1702}
            height={1276}
            loading="lazy"
            decoding="async"
          />
        </div>
        <figcaption>
          <span>
            <b>DoorDash</b>
            {en ? " AI training" : "数据分析团队AI培训"}
          </span>
          <span>{en ? "Seattle" : "西雅图"}</span>
        </figcaption>
      </figure>
      <div className="bio-links">
        {links.map(([href, label]) => (
          <Link key={href} href={withLanguage(href, lang)}>
            {label}
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M3 17 17 3M4 3h13v13" />
            </svg>
          </Link>
        ))}
      </div>
    </section>
  );
}
