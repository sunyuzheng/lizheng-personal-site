import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { ext } from "@/lib/outbound";
import { Link } from "wouter";
import { LINKS } from "./content";
import { Arrow } from "./parts";

export default function Introduction({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const highlights = en
    ? [
        ["Cornell", "Economics PhD"],
        ["Tencent", "Led a team of 30"],
        ["Early at Statsig", "Company later acquired by OpenAI"],
      ]
    : [
        ["康奈尔", "经济学博士"],
        ["前腾讯副总监", "带过30人团队"],
        ["Statsig早期成员", "公司后被OpenAI收购"],
      ];
  const links = [
    ["/about", en ? "My story" : "完整经历"],
    ["/decks", en ? "Slides" : "演讲资料"],
    ["/about#endorsements", en ? "Kind words" : "朋友的评价"],
  ] as const;

  return (
    <section className="home-intro" aria-labelledby="intro-title">
      <h2 id="intro-title">
        {en ? "Yuzheng Sun" : "孙煜征"}
        <span lang={en ? "zh-CN" : "en"}>{en ? "孙煜征" : "Yuzheng Sun"}</span>
      </h2>
      <dl className="bio-highlights">
        {highlights.map(([title, detail]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <div className="bio-story">
        {en ? (
          <>
            <p className="bio-teaching">
              In <a {...ext(LINKS.aiBuilders)}>AI Builders</a>, I teach product
              sense.
            </p>
            <p>
              I built{" "}
              <a
                {...ext(LINKS.askStory)}
                aria-label="How I built Ask Lizheng (in Chinese)"
              >
                Ask Lizheng
              </a>{" "}
              so people could ask me questions anytime. I replaced the sample
              questions with real Q&amp;As. More people read them than asked
              questions of their own.
            </p>
          </>
        ) : (
          <>
            <p className="bio-teaching">
              在<a {...ext(LINKS.aiBuilders)}>AI Builders</a>，
              <span>我带你练产品直觉。</span>
            </p>
            <p>
              <span className="bio-sentence">
                我做「
                <a
                  {...ext(LINKS.askStory)}
                  aria-label="读「问问立正」的产品复盘"
                >
                  问问立正
                </a>
                」是想让大家随时问我。
              </span>
              <span className="bio-sentence">
                后来我把示例换成了「别人在问什么」。
              </span>
              <span className="bio-sentence">
                结果，点开看的人比自己提问的还多。
              </span>
            </p>
          </>
        )}
      </div>
      <figure>
        <div className="bio-photo">
          <img
            src="/home/doordash-seattle.jpg"
            alt={
              en
                ? "Yuzheng Sun teaching the DoorDash Analytics team in Seattle"
                : "孙煜征在西雅图给DoorDash数据分析团队讲AI"
            }
            width={1702}
            height={1276}
            loading="lazy"
            decoding="async"
          />
        </div>
        <figcaption>
          <span>
            <b>DoorDash</b>
            <span className="bio-event">
              {en ? " AI workshop" : "数据分析团队AI培训"}
            </span>
            <span className="bio-venue">{en ? " · Seattle" : " · 西雅图"}</span>
          </span>
          <a {...ext(LINKS.openTrainings)}>
            {en ? "Free workshops" : "免费看内训录像"} <Arrow />
          </a>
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
