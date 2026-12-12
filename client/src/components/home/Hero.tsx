import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Arrow, SectionLink } from "./parts";

// React 18 does not know the camelCase prop.
const PRIORITY = { fetchpriority: "high" } as Record<string, string>;

// Three of the recorded connections in each print (scripts/home-harbour.mjs).
const threads = {
  wide: [
    "M1172 574C1225 419 1322 419 1391 789",
    "M577 746C698 195 928 195 1098 527",
    "M625 764C782 103 1104 103 1356 733",
  ],
  narrow: [
    "M498 443C546 245 632 245 694 580",
    "M343 569C393 299 484 299 548 513",
    "M604 444C668 252 766 252 828 503",
  ],
};

function Crossings({ size }: { size: keyof typeof threads }) {
  return (
    <svg
      className={size}
      aria-hidden="true"
      viewBox={size === "wide" ? "0 0 1600 1000" : "0 0 960 808"}
      preserveAspectRatio="none"
    >
      {threads[size].map(d => (
        <path key={d} d={d} pathLength="1000" />
      ))}
    </svg>
  );
}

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
          <img
            src="/home/portrait-thinking.webp"
            alt={en ? "Yuzheng Sun" : "孙煜征"}
            width={1254}
            height={1254}
            decoding="async"
          />
          <div className="lede">
            <p>{t.intro}</p>
            <SectionLink to={SECTION.wall}>
              {t.projects} <Arrow />
            </SectionLink>
          </div>
        </div>
        <div className="hero-actions">
          <a {...ext(LINKS.community)} data-hero-join="">
            {t.primary}
          </a>
          <SectionLink to={SECTION.talks}>
            {t.secondary} <Arrow />
          </SectionLink>
        </div>
      </div>
      <a
        className="hero-city"
        {...ext(en ? LINKS.connectionsEn : LINKS.connections)}
      >
        <picture>
          <source
            media="(max-width: 860px)"
            srcSet="/home/harbour-mobile.webp"
          />
          <img
            src="/home/harbour.webp"
            alt=""
            width={2560}
            height={1600}
            {...PRIORITY}
          />
        </picture>
        <Crossings size="wide" />
        <Crossings size="narrow" />
        <span className="map-label">
          <span className="map-beacon" aria-hidden="true" />
          <span>
            <strong>
              {en ? "Open the city map" : "打开社区地图"} <Arrow />
            </strong>
            <span>
              <b>{members.toLocaleString("en-US")}</b>
              {en ? " members, one window each" : "位成员，一人一扇窗"}
            </span>
          </span>
        </span>
      </a>
    </section>
  );
}
