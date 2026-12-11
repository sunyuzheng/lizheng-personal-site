import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Phrases, RichText, SectionLink } from "./parts";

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
        <h1>
          {t.title[0]}
          {en && " "}
          <span>{t.title[1]}</span>
        </h1>
        <div className="hero-author">
          <div className="hero-art">
            <img
              src="/home/portrait-thinking.webp"
              alt={en ? "Yuzheng Sun" : "孙煜征"}
              width={1254}
              height={1254}
              decoding="async"
              {...HIGH_PRIORITY}
            />
          </div>
          <div>
            <p className="lede">
              <RichText value={t.lede} phrases={!en} />
              {en ? (
                <> {t.conversations}</>
              ) : (
                <span className="hero-conversations">
                  <Phrases text={t.conversations} />
                </span>
              )}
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
        </div>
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
