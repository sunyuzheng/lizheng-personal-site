import { Fragment } from "react";
import type { Lang } from "@/contexts/LanguageContext";
import Wall from "./Wall";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Phrases, RichText } from "./parts";
import { ext } from "@/lib/outbound";

/**
 * What is inside Superlinear Academy. The city itself is the first screen (Hero): its skyline,
 * the sentence over it, the member count and the way to the full map. This chapter opens on why
 * such a place matters to the reader, then shows what its people have made (the project wall),
 * then the four ways into the free community, each opening the space itself.
 */
export default function City({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].city;

  return (
    <section className="sec city city-stage grain" id={SECTION.academy}>
      <div className="wrap">
        <div className="head">
          <div>
            <div className="eyebrow">
              {t.eyebrow}
              <span className="city-description">
                <RichText value={t.intro} />
              </span>
            </div>
            {/* Each line of the title is a line of its own; where an English line is too long
                for a phone, it breaks evenly inside itself. */}
            <h2>
              {t.title.map((line, index) => (
                <Fragment key={line}>
                  {index > 0 && lang === "en" ? " " : null}
                  <span className="l">{line}</span>
                </Fragment>
              ))}
            </h2>
          </div>
          <div className="city-lede">
            <p>
              <RichText value={t.why} phrases />
              {/* On a phone the first screen is the sentence alone; its essay is linked here. */}
              <a className="city-florence" {...ext(LINKS.florence)}>
                {HOME_COPY[lang].hero.why} <i aria-hidden="true">→</i>
              </a>
            </p>
          </div>
        </div>
      </div>
      <Wall lang={lang} />
      <div className="wrap">
        <ul className="city-inside" aria-label={t.insideLabel}>
          {t.inside.map(place => (
            <li key={place.title}>
              <a {...ext(place.href)}>
                <b>
                  {place.title} <i aria-hidden="true">→</i>
                </b>
                <span>
                  <Phrases text={place.body} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
