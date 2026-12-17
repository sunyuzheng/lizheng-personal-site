import type { CityVisit } from "./city-visit";
import { Fragment, useState } from "react";
import type { Lang } from "@/contexts/LanguageContext";
import type { MemberLens } from "@shared/member-lenses";
import { scrollToSection } from "@/lib/scroll";
import Wall from "./Wall";
import CityWindow from "./CityWindow";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Phrases, RichText } from "./parts";
import { ext } from "@/lib/outbound";

/**
 * Superlinear Academy, introduced for someone who has never heard of it: what
 * it is and who is there, then the city, across the whole window: a skyline
 * at night, every member a window (the dot map where it cannot be drawn), with
 * the way to the full map (city.lizheng.ai) under its caption and the join
 * button beside it; then what the free community holds, each opening the space
 * itself.
 */
export default function City({
  lang,
  visit,
}: {
  lang: Lang;
  visit: CityVisit;
}) {
  const t = HOME_COPY[lang].city;
  const [lens, setLens] = useState<MemberLens>("everyone");
  const [hasMakers, setHasMakers] = useState(false);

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
            {t.why.length > 0 && (
              <p>
                <RichText value={t.why} phrases />
              </p>
            )}
          </div>
        </div>
      </div>
      {/* The city itself, outside the text column: it runs the full width of the window. */}
      <CityWindow
        visit={visit}
        lens={lens}
        onLens={setLens}
        onProjects={setHasMakers}
        lang={lang}
        copy={t.field}
        view={t.window}
        join={
          <a className="btn btn-ivory city-join" {...ext(LINKS.community)}>
            {t.field.join}
          </a>
        }
      />
      <Wall
        lang={lang}
        onFind={
          hasMakers
            ? () => {
                setLens("makers");
                scrollToSection("makers");
                document
                  .getElementById("makers")
                  ?.focus({ preventScroll: true });
              }
            : undefined
        }
      />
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
