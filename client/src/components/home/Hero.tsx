import type { Lang } from "@/contexts/LanguageContext";
import LizhengMark from "../site/LizhengMark";
import { HOME_COPY, SECTION } from "./content";
import { Arrow, SectionLink } from "./parts";

// React 18 forwards the lowercase form to the browser.
const PRIORITY = { fetchpriority: "high" } as Record<string, string>;

export default function Hero({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const t = HOME_COPY[lang].hero;
  return (
    <section className="hero" id={SECTION.hero} aria-labelledby="hero-name">
      <div className="hero-person">
        <img
          className="hero-portrait"
          src="/home/portrait-thinking.webp"
          width={1254}
          height={1254}
          alt=""
          {...PRIORITY}
        />
        <div className="hero-copy">
          <h1 id="hero-name">
            <LizhengMark />
            <span className="sr-only" lang="zh-CN">
              立正{" "}
            </span>
            <span>{en ? "Yuzheng Sun" : "孙煜征"}</span>
            <span className="hero-alias" lang={en ? "zh-CN" : "en"}>
              {en ? "孙煜征" : "Yuzheng Sun"}
            </span>
          </h1>
          <p className="hero-roles">
            <span>{t.founder}</span> <span>{t.degree}</span>
          </p>
          <p className="hero-motto">{t.title}</p>
          <div className="hero-actions">
            <SectionLink to={SECTION.introduction}>
              {t.primary} <i aria-hidden="true">↓</i>
            </SectionLink>
            <SectionLink to={SECTION.talks}>
              {t.secondary} <Arrow />
            </SectionLink>
          </div>
        </div>
      </div>
      <div className="hero-city" aria-hidden="true">
        <picture>
          <source
            media="(max-width: 699px)"
            srcSet="/home/harbour-mobile.webp"
          />
          <img src="/home/harbour.webp" alt="" width={2880} height={1080} />
        </picture>
        <span className="arno-reflection" />
      </div>
      <SectionLink className="map-label" to={SECTION.academy}>
        {t.academy} <i aria-hidden="true">↓</i>
      </SectionLink>
    </section>
  );
}
