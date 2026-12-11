import LizhengMark from "@/components/site/LizhengMark";
import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Lines, RichText, SectionLink } from "./parts";

// React 18 does not know the camelCase prop; the attribute is lowercase in HTML.
const HIGH_PRIORITY = { fetchpriority: "high" } as Record<string, string>;

export default function Hero({
  lang,
  members,
}: {
  lang: Lang;
  members: number;
}) {
  const t = HOME_COPY[lang].hero;
  const en = lang === "en";
  return (
    <section className="hero" id={SECTION.hero}>
      <div className="hero-copy">
        {t.kicker && <p className="kicker">{t.kicker}</p>}
        <h1>
          <Lines lines={t.title} />
        </h1>
        <p className="lede">
          <RichText value={t.lede} />
          {en && " "}
          <span>{t.conversations}</span>
        </p>
        <div className="hero-actions">
          <a {...ext(LINKS.community)} data-hero-join="">
            {t.primary}
          </a>
          <SectionLink to={SECTION.talks}>
            {t.secondary} <span aria-hidden="true">→</span>
          </SectionLink>
        </div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <LizhengMark />
        <img
          src="/home/portrait-hero.webp"
          alt=""
          width={1500}
          height={1500}
          decoding="async"
          {...HIGH_PRIORITY}
        />
      </div>
      {/* The two strips were drawn from the 2026-12-10 public graph, using
          joined-month totals and the heat distribution within each month.
          The full map below supplies the current count without a second fetch. */}
      <a
        className="hero-city"
        {...ext(en ? LINKS.connectionsEn : LINKS.connections)}
      >
        <picture>
          <source
            media="(max-width: 690px)"
            srcSet="/home/skyline-mobile.webp"
          />
          <img src="/home/skyline.webp" alt="" width={2160} height={419} />
        </picture>
        <span className="waterline">
          <span>
            <b>{members.toLocaleString("en-US")}</b>
            {en ? " members, a window each" : "位成员，一人一扇窗"}
          </span>
          <span>
            {en ? HOME_COPY.en.city.window.enter : "走进这座城"}
            <span aria-hidden="true"> →</span>
          </span>
        </span>
      </a>
    </section>
  );
}
