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
        ["AI Builders", "Co-instructor", "3,000+ paying students"],
        ["Statsig", "Early team member", "Company later acquired by OpenAI"],
        ["Tencent", "Vice Director, Data & AI", "Led a team of 30"],
        ["Meta", "Data Scientist"],
        ["Amazon", "Economist"],
      ]
    : [
        ["AI Builders", "课程联合主讲", "3,000+付费学员"],
        ["Statsig", "早期成员", "公司后被OpenAI收购"],
        ["腾讯", "数据与AI副总监", "带领30人团队"],
        ["Meta", "数据科学家"],
        ["Amazon", "经济学家"],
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
      <p className="bio-identity">
        <span>
          {en ? "Founder of Superlinear Academy" : "超线性学院创始人"}
        </span>
        <span>{en ? "PhD in Economics, Cornell" : "康奈尔经济学博士"}</span>
      </p>
      <dl className="bio-highlights">
        {highlights.map(([title, role, detail]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>
              {role}
              {detail && <span>{detail}</span>}
            </dd>
          </div>
        ))}
      </dl>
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
            {...({ fetchpriority: "low" } as Record<string, string>)}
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
