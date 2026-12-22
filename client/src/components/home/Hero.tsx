import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import { membersFigure } from "@shared/community-facts";
import { useRef } from "react";
import CityWindow from "./CityWindow";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Arrow, SectionLink } from "./parts";

// React 18 forwards the lowercase form to the browser.
const PRIORITY = { fetchpriority: "high" } as Record<string, string>;

/**
 * The first screen says one thing: what Yuzheng believes about AI, and the city he is building
 * for it. Above, who is speaking (his name, his field and level in one line), then the sentence,
 * the largest thing on the page (2026-12-21; until then the 立正 mark was, at twice its height),
 * with the essay it comes from under it; below, the academy itself: the same skyline the map
 * draws, alive, a member's name at a time, with a caption saying what it is and how many people
 * are in it. The homepage has one skyline, and it is this one.
 */
export default function Hero({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const t = HOME_COPY[lang].hero;
  const city = HOME_COPY[lang].city;
  // A member's card opened in the city below never covers the sentence or the link under it.
  const thesis = useRef<HTMLDivElement>(null);
  return (
    <section className="hero" id={SECTION.hero} aria-labelledby="hero-name">
      <div className="hero-lead">
        {/* Who is speaking: his face beside his name, his roles and his guests, one unit. */}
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
              <span className="sr-only" lang="zh-CN">
                立正{" "}
              </span>
              <span>{en ? "Yuzheng Sun" : "孙煜征"}</span>
              <span className="hero-alias" lang={en ? "zh-CN" : "en"}>
                {en ? "孙煜征" : "Yuzheng Sun"}
              </span>
            </h1>
            <p className="hero-roles">
              <span>{t.founder}</span> <span>{t.former}</span>{" "}
              <span>{t.degree}</span>
            </p>
            {/* Under who he is, who he talks with (see `guests` in the copy); the line goes to their
                portraits further down. Nothing underlines it: it answers the pointer instead. */}
            <p className="hero-guests">
              <SectionLink to={SECTION.guests}>
                {t.guests.short && (
                  <span className="hero-guests-short">{t.guests.short}</span>
                )}
                <span className="hero-guests-first">{t.guests.first}</span>
                {en ? " " : null}
                {/* What moves down together where the line wraps; a narrow screen leaves out the
                count, and a narrower one the third kind of guest. */}
                <span className="hero-guests-more">
                  {t.guests.second}
                  <span className="hero-guests-third">{t.guests.third}</span>
                  {en ? " " : null}
                  <span className="hero-guests-count">{t.guests.count}</span>
                </span>
              </SectionLink>
            </p>
            {/* The way on to his own story closes his own unit. A phone on its side, with no
                line to spare, has it beside the button below. */}
            <SectionLink className="hero-more" to={SECTION.introduction}>
              {t.secondary} <Arrow />
            </SectionLink>
          </div>
        </div>
        {/* What he believes: under the whole unit, over the city it is about. */}
        <div className="hero-say">
          <div className="hero-claim" ref={thesis}>
            <p className="hero-thesis">
              {t.thesis.map((line, index) => (
                <span key={line}>
                  {index > 0 && en ? " " : null}
                  {line}
                </span>
              ))}
            </p>
            {/* The essay the sentence is the title of. A phone's first screen keeps to the
                sentence alone, and there the academy chapter has this link (City). */}
            <a className="hero-why" {...ext(LINKS.florence)}>
              {t.why} <Arrow />
            </a>
          </div>
          {/* The way into the academy is under the city, with the way to its map (立正,
              2026-12-20: 「挪到城市的下面…可以打开社区地图，然后可以免费加入」). Only a phone on
              its side, where the water carries no caption, keeps both links here. */}
          <div className="hero-actions">
            <a {...ext(LINKS.community)}>{t.primary}</a>
            <SectionLink to={SECTION.introduction}>
              {t.secondary} <Arrow />
            </SectionLink>
          </div>
        </div>
      </div>
      <div className="hero-city">
        {/* Today's skyline as a picture, there with the first paint; the living one is drawn
            over it once the members' data arrives, and this fades out under it. */}
        <picture className="hero-poster" aria-hidden="true">
          <source
            media="(max-width: 699px)"
            srcSet="/home/harbour-mobile.webp"
            width={780}
            height={810}
          />
          <img
            src="/home/harbour.webp"
            width={2880}
            height={1080}
            alt=""
            decoding="async"
            {...PRIORITY}
          />
        </picture>
        <CityWindow
          hero={count => {
            const [members, windows] = t.windows(count ?? membersFigure());
            return (
              <div className="hero-label">
                <p className="hero-what">
                  <b>{t.place}</b>
                  <span>{t.what}</span>
                </p>
                <p className="hero-count">
                  {members}
                  <span>{windows}</span>
                </p>
              </div>
            );
          }}
          join={
            <a className="hero-join" {...ext(LINKS.community)}>
              {t.primary}
            </a>
          }
          under={thesis}
          lang={lang}
          copy={city.field}
          view={city.window}
        />
      </div>
    </section>
  );
}
