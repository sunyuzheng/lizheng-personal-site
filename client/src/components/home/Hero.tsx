import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import { membersFigure } from "@shared/community-facts";
import { useRef } from "react";
import LizhengMark from "../site/LizhengMark";
import CityWindow from "./CityWindow";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Arrow, SectionLink } from "./parts";

// React 18 forwards the lowercase form to the browser.
const PRIORITY = { fetchpriority: "high" } as Record<string, string>;

/**
 * The first screen says one thing: what Yuzheng believes about AI, and the city he is building
 * for it. Above, who is speaking (his name, his field and level in one line) and the sentence;
 * below, the academy itself: the same skyline the map draws, alive, a member's name at a time,
 * with a caption saying what it is and how many people are in it. The homepage has one skyline,
 * and it is this one.
 */
export default function Hero({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const t = HOME_COPY[lang].hero;
  const city = HOME_COPY[lang].city;
  // A member's card opened in the city below never covers the sentence.
  const thesis = useRef<HTMLParagraphElement>(null);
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
              <span>{t.founder}</span> <span>{t.former}</span>{" "}
              <span>{t.degree}</span>
            </p>
            {/* Under who he is, who he talks with: see `guests` in the copy. */}
            <p className="hero-guests">
              <span>{t.guests.first}</span>
              {en ? " " : null}
              {/* What moves down together where the line wraps; a narrow screen leaves out the
                count, and a narrower one the third kind of guest. */}
              <span className="hero-guests-more">
                {t.guests.second}
                <span className="hero-guests-third">{t.guests.third}</span>
                {en ? " " : null}
                <span className="hero-guests-count">{t.guests.count}</span>
              </span>
            </p>
            {/* The way on to his own story closes his own unit on a wide screen; a phone, with
                no line to spare, keeps it beside the button below. */}
            <SectionLink className="hero-more" to={SECTION.introduction}>
              {t.secondary} <Arrow />
            </SectionLink>
          </div>
        </div>
        {/* What he believes and the way in: under the whole unit, over the city they are about. */}
        <div className="hero-say">
          <p className="hero-thesis" ref={thesis}>
            {t.thesis.map((line, index) => (
              <span key={line}>
                {index > 0 && en ? " " : null}
                {line}
              </span>
            ))}
          </p>
          {/* Under the sentence, the one thing it asks for. The second link is the phone's copy
              of the one in his unit. Neither has an arrow pointing down: the skyline is right
              under them, and the academy is not his career. */}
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
          hero={count => (
            <>
              <p className="hero-what">
                <b>{t.place}</b>
                <span>{t.what}</span>
              </p>
              <p className="hero-count">
                {t.windows(count ?? membersFigure())}
              </p>
            </>
          )}
          under={thesis}
          lang={lang}
          copy={city.field}
          view={city.window}
        />
      </div>
    </section>
  );
}
