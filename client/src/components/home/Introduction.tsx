import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { ext } from "@/lib/outbound";
import { Link } from "wouter";
import { LINKS } from "./content";
import { Arrow, Phrases } from "./parts";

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
        {en ? "Yuzheng Sun" : "孙煜征"}
        <span lang={en ? "zh-CN" : "en"}>{en ? "孙煜征" : "Yuzheng Sun"}</span>
      </h2>
      <div className="bio-story">
        {en ? (
          <>
            <p>
              I earned a PhD in economics at Cornell, worked as an economist at
              Amazon and a data scientist at Meta, then led a 30‑person data and
              AI team at Tencent. I joined Statsig in its early days.
            </p>
            <p>
              In AI Builders, Yage and I teach you how large language models
              work and help you build your first AI project.
            </p>
          </>
        ) : (
          <>
            <p>
              我是康奈尔经济学博士，做过
              <Phrases text="亚马逊经济学家、Meta数据科学家。我在腾讯带过|30人的|数据与AI团队，也是Statsig的早期成员。" />
            </p>
            <p>
              我和鸭哥一起教
              <Phrases text="AI Builders，从大模型的原理|讲到怎么动手做|自己的第一个AI项目。" />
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
